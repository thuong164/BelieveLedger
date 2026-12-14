import pytest
from datetime import datetime, timezone, timedelta
from app.models import Transaction, TransactionCategory, DataSource
from app.modules.transactions.service import compute_retail_audit_metrics


def _make_tx(id_: int, amount: float, source: DataSource, dt: datetime, desc: str = "Order"):
    tx = Transaction(
        id=id_,
        owner_id=1,
        transaction_date=dt,
        amount=amount,
        description=desc,
        source=source,
        category=TransactionCategory.REVENUE,
    )
    return tx


def test_tsr_fnb_fixed_menu_distribution_normal():
    """Menu F&B giá cố định (25k - 45k): Không bị báo động giả, TSR status phải là NORMAL."""
    base_date = datetime(2026, 3, 1, 8, 0, tzinfo=timezone.utc)
    menu_prices = [25_000.0, 30_000.0, 35_000.0, 35_000.0, 40_000.0, 45_000.0, 30_000.0, 25_000.0]

    txs = []
    for i in range(40):
        price = menu_prices[i % len(menu_prices)]
        dt = base_date + timedelta(hours=i)
        txs.append(_make_tx(i + 1, price, DataSource.POS, dt, f"Bán cà phê #{i+1}"))

    res = compute_retail_audit_metrics(txs)
    tsr = res["tsr"]
    assert tsr["status"] == "NORMAL"
    assert tsr["outlier_count"] == 0
    assert tsr["outlier_rate"] == 0.0
    assert tsr["sample_size"] == 40
    assert res["retail_risk_score"] == 100.0
    assert "RETAIL_TICKET_ANOMALY" not in res["flags"]


def test_tsr_injected_outlier_spike_anomaly():
    """Tiêm 2 hóa đơn đột biến 250M và 500M vào quán cà phê bình dân -> Bắt buộc báo ANOMALY."""
    base_date = datetime(2026, 3, 1, 8, 0, tzinfo=timezone.utc)
    txs = []
    # 25 đơn hàng bình thường 30k - 50k
    for i in range(25):
        dt = base_date + timedelta(hours=i)
        txs.append(_make_tx(i + 1, 35_000.0, DataSource.POS, dt, f"Cà phê #{i+1}"))

    # Tiêm 2 đơn đột biến ngoại lai (Spikes)
    txs.append(_make_tx(26, 250_000_000.0, DataSource.POS, base_date, "Đơn đột biến 250 triệu"))
    txs.append(_make_tx(27, 500_000_000.0, DataSource.POS, base_date, "Đơn đột biến 500 triệu"))

    res = compute_retail_audit_metrics(txs)
    tsr = res["tsr"]
    assert tsr["status"] == "ANOMALY"
    assert tsr["outlier_count"] >= 2
    assert tsr["outlier_rate"] > 5.0
    assert "RETAIL_TICKET_ANOMALY" in res["flags"]
    assert res["retail_risk_score"] < 100.0


def test_order_to_settlement_gap_normal_vs_delayed():
    """Kiểm tra đo độ lệch thời gian (Order-to-Settlement Gap)."""
    base_date = datetime(2026, 3, 1, 10, 0, tzinfo=timezone.utc)

    # 1. Bình thường: POS ngày 1, Ngân hàng nhận tiền ngày 2 (T+1)
    pos_txs = [_make_tx(1, 15_000_000.0, DataSource.POS, base_date, "POS Ca sáng")]
    bank_txs_normal = [_make_tx(101, 14_850_000.0, DataSource.BANK_STATEMENT, base_date + timedelta(days=1), "Tien POS ve")]

    res_normal = compute_retail_audit_metrics(pos_txs, bank_txs=bank_txs_normal)
    assert res_normal["settlement_gap"]["avg_gap_days"] == 1.0
    assert res_normal["settlement_gap"]["status"] == "NORMAL"

    # 2. Bị trễ: POS ngày 1, Ngân hàng nhận tiền sau 6 ngày (T+6)
    bank_txs_delayed = [_make_tx(102, 14_850_000.0, DataSource.BANK_STATEMENT, base_date + timedelta(days=6), "Tien POS tre")]
    res_delayed = compute_retail_audit_metrics(pos_txs, bank_txs=bank_txs_delayed)
    assert res_delayed["settlement_gap"]["avg_gap_days"] == 6.0
    assert res_delayed["settlement_gap"]["status"] == "DELAYED"
    assert "SETTLEMENT_CYCLE_DELAY" in res_delayed["flags"]


def test_bank_transfer_split_channels():
    """Kiểm tra bóc tách tỷ lệ dòng tiền số (VietQR/Thẻ) vs Tiền mặt."""
    dt = datetime(2026, 3, 1, 12, 0, tzinfo=timezone.utc)

    # Kịch bản 1: Cửa hàng dùng nhiều QR/Chuyển khoản (80% số, 20% tiền mặt)
    txs_healthy = [
        _make_tx(1, 8_000_000.0, DataSource.BANK_STATEMENT, dt, "Khach chuyen khoan VietQR"),
        _make_tx(2, 2_000_000.0, DataSource.MANUAL, dt, "Thu tien mat"),
    ]
    bank_txs = [_make_tx(11, 8_000_000.0, DataSource.BANK_STATEMENT, dt, "Tien ve tk")]
    res_healthy = compute_retail_audit_metrics(txs_healthy, bank_txs=bank_txs)
    assert res_healthy["transfer_split"]["digital_transfer_pct"] == 80.0
    assert res_healthy["transfer_split"]["cash_pct"] == 20.0
    assert res_healthy["transfer_split"]["status"] == "HEALTHY"

    # Kịch bản 2: Cửa hàng phụ thuộc quá nhiều vào tiền mặt (90% tiền mặt)
    txs_cash = [
        _make_tx(3, 1_000_000.0, DataSource.BANK_STATEMENT, dt, "Chuyen khoan"),
        _make_tx(4, 9_000_000.0, DataSource.MANUAL, dt, "Tien mat"),
    ]
    res_cash = compute_retail_audit_metrics(txs_cash, bank_txs=bank_txs)
    assert res_cash["transfer_split"]["cash_pct"] == 90.0
    assert res_cash["transfer_split"]["status"] == "HIGH_CASH_RISK"
    assert "HIGH_CASH_SHARE_RISK" in res_cash["flags"]

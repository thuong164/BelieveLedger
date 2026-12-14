"""Domain Test Suite: Ingestion Pipeline, Batch Reconciliation (POS & E-Com) & Document Parsing."""

from datetime import datetime, timedelta, timezone
import pytest
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import DataSource, Document, DocumentStatus, Transaction, TransactionCategory, User
from app.modules.ingestion.service import parse_upload, process_document
from app.modules.transactions.service import batch_reconcile_pos_and_ecom


def _make_tx(id_: int, amount: float, source: DataSource, dt: datetime, desc: str = "Batch Tx"):
    return Transaction(
        id=id_,
        owner_id=1,
        transaction_date=dt,
        amount=amount,
        description=desc,
        source=source,
        category=TransactionCategory.REVENUE,
    )


def test_pos_daily_batch_reconciliation_t_plus_1():
    """Gom nhóm đơn POS theo ngày (Daily Batch) đối soát với tiền vào ngân hàng ngày T+1 (phí quẹt thẻ 1.2%)."""
    d1 = datetime(2026, 3, 1, 10, 0, tzinfo=timezone.utc)
    pos_txs = [
        _make_tx(1, 2_000_000.0, DataSource.POS, d1, "POS Đơn 1"),
        _make_tx(2, 3_000_000.0, DataSource.POS, d1, "POS Đơn 2"),
        _make_tx(3, 1_500_000.0, DataSource.POS, d1, "POS Đơn 3"),
        _make_tx(4, 2_500_000.0, DataSource.POS, d1, "POS Đơn 4"),
        _make_tx(5, 1_000_000.0, DataSource.POS, d1, "POS Đơn 5"),
    ]

    # Ngân hàng ngày 2 (T+1): Nhận khoản gom gộp 9.880.000 đ (đã trừ 1.2% phí cà thẻ máy POS)
    bank_txs = [
        _make_tx(101, 9_880_000.0, DataSource.BANK_STATEMENT, d1 + timedelta(days=1), "THANH TOAN LO POS NGAY 01/03")
    ]

    res = batch_reconcile_pos_and_ecom(bank_txs, pos_txs, [], window_days=3)
    assert res["daily_batches_count"] == 1
    assert res["matched_batches_count"] == 1
    assert res["batch_reconciled_volume"] == 10_000_000.0
    assert res["batch_reconciled_pct"] == 100.0

    matched = res["batches"][0]
    assert matched["status"] == "MATCHED"
    assert matched["type"] == "POS_DAILY_BATCH"
    assert matched["transaction_count"] == 5
    assert matched["settlement_gap_days"] == 1
    assert matched["estimated_fee_pct"] == 1.2


def test_ecommerce_cycle_batch_reconciliation():
    """Gom nhóm đơn TMĐT (Shopee/TikTok) theo chu kỳ 3 ngày khớp với tiền về sau khi trừ phí sàn 8%."""
    d0 = datetime(2026, 3, 3, 14, 0, tzinfo=timezone.utc)
    ecom_txs = [
        _make_tx(11, 5_000_000.0, DataSource.ECOMMERCE, d0, "Đơn Shopee #1"),
        _make_tx(12, 5_000_000.0, DataSource.ECOMMERCE, d0, "Đơn Shopee #2"),
        _make_tx(13, 6_000_000.0, DataSource.ECOMMERCE, d0, "Đơn Shopee #3"),
        _make_tx(14, 4_000_000.0, DataSource.ECOMMERCE, d0, "Đơn Shopee #4"),
    ]

    # Ngân hàng nhận thanh toán chu kỳ: 18.400.000 đ (đã trừ 8% phí sàn và hoa hồng)
    bank_txs = [
        _make_tx(201, 18_400_000.0, DataSource.BANK_STATEMENT, d0 + timedelta(days=3), "SHOPEE VIETNAM QUYET TOAN KY")
    ]

    res = batch_reconcile_pos_and_ecom(bank_txs, [], ecom_txs, window_days=3)
    assert res["matched_batches_count"] == 1
    assert res["batch_reconciled_volume"] == 20_000_000.0
    assert res["batch_reconciled_pct"] == 100.0

    matched = res["batches"][0]
    assert matched["status"] == "MATCHED"
    assert matched["type"] == "ECOMMERCE_CYCLE_BATCH"
    assert matched["transaction_count"] == 4
    assert matched["estimated_fee_pct"] == 8.0


@pytest.mark.asyncio
async def test_csv_upload_parser_and_processor(db_session: AsyncSession, hkd_user: User):
    """Nạp tệp sao kê ngân hàng CSV: parse các dòng, lưu Document và phân loại giao dịch."""
    csv_data = (
        "date,amount,description\n"
        "2026-03-01,15000000,Khach thanh toan tien hang\n"
        "2026-03-05,-3500000,Tien dien nuoc sinh hoat\n"
        "2026-03-10,550000000,Giao dich dot bien lon\n"
    ).encode("utf-8")

    rows = parse_upload(csv_data, "statement.csv")
    assert len(rows) == 3
    assert rows[0]["amount"] == 15_000_000
    assert rows[1]["amount"] == -3_500_000
    assert rows[2]["amount"] == 550_000_000

    doc = Document(
        owner_id=hkd_user.id,
        filename="statement.csv",
        source_type=DataSource.BANK_STATEMENT,
        minio_path="uploads/statement.csv",
        status=DocumentStatus.UPLOADED,
    )
    db_session.add(doc)
    await db_session.commit()
    await db_session.refresh(doc)

    txs = await process_document(db_session, doc, csv_data, hkd_user)
    assert len(txs) == 3
    assert doc.status == DocumentStatus.PROCESSED
    assert txs[2].is_anomaly is True


@pytest.mark.asyncio
async def test_upload_preview_endpoint(client: AsyncClient, hkd_token: str):
    """Kiểm tra endpoint xem trước cấu trúc file trước khi lưu chính thức POST /ingestion/preview."""
    csv_data = (
        "date,amount,description\n"
        "2026-03-01,15000000,Khach thanh toan\n"
        "2026-03-05,-3500000,Tien dien\n"
    )
    res = await client.post(
        "/api/v1/ingestion/preview/bank_statement",
        files={"file": ("preview.csv", csv_data.encode("utf-8"), "text/csv")},
        headers={"Authorization": f"Bearer {hkd_token}"},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["summary"]["total_rows"] == 2
    assert "rows" in body

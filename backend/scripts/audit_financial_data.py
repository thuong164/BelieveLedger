"""Script kiểm toán và thẩm định toàn diện dữ liệu tài chính trong backend/sample-data/."""

import csv
import math
import sys
from collections import Counter, defaultdict
from datetime import datetime, timezone
from pathlib import Path

if sys.stdout.encoding != "utf-8":
    sys.stdout.reconfigure(encoding="utf-8")

SAMPLE_DIR = Path(__file__).resolve().parents[1] / "sample-data"

BENFORD_EXPECTED = {d: math.log10(1 + 1 / d) for d in range(1, 10)}


def load_csv(filename: str) -> list[dict]:
    path = SAMPLE_DIR / filename
    if not path.exists():
        return []
    with path.open("r", encoding="utf-8-sig") as f:
        reader = csv.DictReader(f)
        return list(reader)


def check_benford(amounts: list[float]) -> dict:
    valid_digits = []
    for a in amounts:
        val = abs(a)
        if val > 0:
            s = f"{val:.4f}".lstrip("0").lstrip(".")
            for ch in s:
                if ch in "123456789":
                    valid_digits.append(int(ch))
                    break

    n = len(valid_digits)
    if n < 15:
        return {
            "sample_size": n,
            "conformity": "insufficient_data",
            "mad": 0.0,
            "is_anomaly": False,
            "distribution": {},
        }

    counts = {d: valid_digits.count(d) for d in range(1, 10)}
    observed_pct = {d: counts[d] / n for d in range(1, 10)}
    mad = sum(abs(observed_pct[d] - BENFORD_EXPECTED[d]) for d in range(1, 10)) / 9.0
    is_anomaly = bool(mad > 0.015 and n >= 25)
    conformity = "close" if mad <= 0.010 else ("acceptable" if mad <= 0.015 else "non_conformity")

    return {
        "sample_size": n,
        "conformity": conformity,
        "mad": round(mad, 5),
        "is_anomaly": is_anomaly,
        "observed_distribution": {d: round(observed_pct[d] * 100, 2) for d in range(1, 10)},
        "expected_distribution": {d: round(BENFORD_EXPECTED[d] * 100, 2) for d in range(1, 10)},
    }


def audit(prefix: str = "hkd1"):
    if prefix == "hkd2":
        files = {
            f"{prefix}_bank_statement.csv": ("date", "amount", "description"),
            f"{prefix}_purchase_agri.csv": ("transaction_date", "amount", "description"),
            f"{prefix}_invoice.csv": ("ngày", "số tiền", "nội dung"),
        }
    elif prefix == "hkd3":
        files = {
            f"{prefix}_bank_statement.csv": ("date", "amount", "description"),
            f"{prefix}_pos_kiotviet.csv": ("transaction_date", "amount", "description"),
            f"{prefix}_ecommerce_shopee.csv": ("date", "value", "memo"),
            f"{prefix}_invoice.csv": ("ngày", "số tiền", "nội dung"),
        }
    else:
        files = {
            f"{prefix}_bank_statement.csv": ("date", "amount", "description"),
            f"{prefix}_ecommerce_shopee.csv": ("date", "value", "memo"),
            f"{prefix}_invoice.csv": ("ngày", "số tiền", "nội dung"),
            f"{prefix}_pos_kiotviet.csv": ("transaction_date", "amount", "description"),
        }

    report = {}

    print("================================================================================")
    print(f"               BÁO CÁO THẨM ĐỊNH DỮ LIỆU TÀI CHÍNH ({prefix.upper()})             ")
    print("================================================================================")

    all_rev_amounts = []
    stream_totals = defaultdict(float)
    monthly_streams = defaultdict(lambda: defaultdict(float))
    all_dates_by_file = {}

    for fname, (date_col, amt_col, desc_col) in files.items():
        rows = load_csv(fname)
        print(f"\n>>> File: {fname} (Tổng số dòng: {len(rows)})")
        if not rows:
            print("    [!] File không tồn tại hoặc rỗng!")
            continue

        dates = []
        amounts = []
        rev_amounts = []
        exp_amounts = []
        descriptions = []

        for r in rows:
            d_str = r[date_col]
            dt = datetime.strptime(d_str, "%Y-%m-%d")
            dates.append(dt)
            amt = float(r[amt_col])
            amounts.append(amt)
            desc = r[desc_col]
            descriptions.append(desc)

            mo_key = dt.strftime("%Y-%m")
            if amt > 0:
                rev_amounts.append(amt)
                stream_totals[fname] += amt
                monthly_streams[mo_key][fname] += amt
            else:
                exp_amounts.append(amt)

        dates.sort()
        all_dates_by_file[fname] = dates
        print(f"    - Khoảng thời gian: {dates[0].strftime('%Y-%m-%d')} đến {dates[-1].strftime('%Y-%m-%d')}")
        print(f"    - Tổng thu (Inflow/Revenue): {sum(rev_amounts):,.0f} VNĐ ({len(rev_amounts)} giao dịch)")
        if exp_amounts:
            print(f"    - Tổng chi (Outflow/Expense): {sum(exp_amounts):,.0f} VNĐ ({len(exp_amounts)} giao dịch)")
            print(f"    - Dòng tiền ròng (Net Cash Flow): {sum(amounts):,.0f} VNĐ")

        # Benford analysis
        benford_res = check_benford(rev_amounts if rev_amounts else amounts)
        print(f"    - Benford Law: MAD = {benford_res['mad']} | Đánh giá: {benford_res['conformity']} | Bất thường: {benford_res['is_anomaly']}")
        print(f"      + Phân bố quan sát (%): {benford_res['observed_distribution']}")
        print(f"      + Phân bố Benford (%): {benford_res['expected_distribution']}")

        all_rev_amounts.extend(rev_amounts)

    # Combined Benford
    print("\n--------------------------------------------------------------------------------")
    print(f">>> KIỂM ĐỊNH BENFORD TOÀN BỘ DOANH THU HỢP NHẤT (N = {len(all_rev_amounts)}):")
    combined_benford = check_benford(all_rev_amounts)
    print(f"    - Combined MAD: {combined_benford['mad']} ({combined_benford['conformity']})")
    print(f"    - Chi tiết phân phối thực tế: {combined_benford['observed_distribution']}")
    print(f"    - Phân phối Benford chuẩn:   {combined_benford['expected_distribution']}")

    # Triangulation Analysis
    b_file = f"{prefix}_bank_statement.csv"

    print("\n--------------------------------------------------------------------------------")
    print(">>> PHÂN TÍCH ĐỐI SOÁT CHÉO (TRIANGULATION MATRIX):")
    print(f"    1. Dòng tiền vào Ngân hàng (Bank Inflow):   {stream_totals[b_file]:>18,.0f} VNĐ")

    if prefix == "hkd2":
        pur_file = f"{prefix}_purchase_agri.csv"
        inv_file = f"{prefix}_invoice.csv"
        print(f"    2. Chi phí Thu mua Nông sản Trạm cân:      {stream_totals[pur_file]:>18,.0f} VNĐ")
        print(f"    3. Hóa đơn GTGT Xuất bán Cà phê/Tiêu:      {stream_totals[inv_file]:>18,.0f} VNĐ")

        print("\n>>> CHI TIẾT THEO THÁNG:")
        print(f"{'Tháng':<8} | {'Bank Inflow':<15} | {'Thu Mua Nông Sản':<18} | {'GTGT Bán Ra':<15}")
        print("-" * 65)
        for mo in sorted(monthly_streams.keys()):
            b = monthly_streams[mo][b_file]
            pur = monthly_streams[mo][pur_file]
            inv = monthly_streams[mo][inv_file]
            print(f"{mo:<8} | {b:>15,.0f} | {pur:>18,.0f} | {inv:>15,.0f}")
    else:
        p_file = f"{prefix}_pos_kiotviet.csv"
        e_file = f"{prefix}_ecommerce_shopee.csv"
        i_file = f"{prefix}_invoice.csv"

        print(f"    2. Doanh thu POS KiotViet:                 {stream_totals[p_file]:>18,.0f} VNĐ")
        print(f"    3. Doanh thu E-Commerce Shopee:            {stream_totals[e_file]:>18,.0f} VNĐ")
        print(f"    4. Hóa đơn GTGT Bán hàng (Invoice Revenue): {stream_totals[i_file]:>18,.0f} VNĐ")

        total_sales_channels = stream_totals[p_file] + stream_totals[e_file] + stream_totals[i_file]
        print(f"    => Tổng doanh thu các kênh bán (POS+Shopee+Invoice): {total_sales_channels:>18,.0f} VNĐ")

        print("\n>>> CHI TIẾT THEO THÁNG:")
        print(f"{'Tháng':<8} | {'Bank Inflow':<15} | {'POS Sales':<12} | {'Shopee':<12} | {'GTGT Invoice':<12} | {'Tổng Kênh Bán':<15}")
        print("-" * 85)
        for mo in sorted(monthly_streams.keys()):
            b = monthly_streams[mo][b_file]
            p = monthly_streams[mo][p_file]
            e = monthly_streams[mo][e_file]
            i = monthly_streams[mo][i_file]
            tot = p + e + i
            print(f"{mo:<8} | {b:>15,.0f} | {p:>12,.0f} | {e:>12,.0f} | {i:>12,.0f} | {tot:>15,.0f}")

    print("\n================================================================================")


if __name__ == "__main__":
    import argparse
    parser = argparse.ArgumentParser(description="Kiểm toán dữ liệu tài chính đa nguồn cho HKD.")
    parser.add_argument("--prefix", default="hkd1", choices=["hkd1", "hkd2", "hkd3"], help="Tiền tố hộ kinh doanh")
    args = parser.parse_args()
    audit(args.prefix)

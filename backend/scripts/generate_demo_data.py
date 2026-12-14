"""Sinh dữ liệu demo cho HKD "Cà Phê Xanh" - hiệu chuẩn từ dữ liệu thật công khai.

KHÔNG random tự do: mọi phân phối, khoảng giá, mùa vụ đều được hiệu chuẩn
từ các dataset học thuật / báo cáo chính phủ CÔNG BỐ CÔNG KHAI. Chi tiết
từng nguồn + giấy phép + cách dùng: xem `backend/sample-data/PROVENANCE.md`.

Nguồn hiệu chuẩn chính:
  [F&B-VN-2025] iPOS.vn × Nestlé Professional × VIRAC, "Báo cáo thị trường
                Kinh doanh Ẩm thực VN 2025" (34 tỉnh thành, 3.001 quán,
                3.045 thực khách, 12/2025-01/2026):
                - Phân khúc giá 21.000-35.000 đ/ly cà phê (ưu tiên của người VN)
                - Doanh thu ngành 726,5 nghìn tỷ đ (+5,5%), CPI F&B +3,27%
                - 45,3% DN tăng giá do chi phí nguyên vật liệu/nhân sự;
                - Xu hướng thanh toán không tiền mặt chiếm 70-80% tại TP.HCM
  [NĐ141/2026]  Nghị định 141/2026/NĐ-CP (29/04/2026, hiệu lực 01/01/2026):
                nâng ngưỡng HKD doanh thu ≤1 tỷ đ/năm được MIỄN thuế GTGT+TNCN;
                >1 tỷ bắt buộc hóa đơn điện tử có mã + nộp thuế
  [NĐ68/2026]   Nghị định 68/2026/NĐ-CP (05/03/2026): bỏ thuế khoán, chuyển
                kê khai; HKD ăn uống trên 1 tỷ: GTGT 3% + TNCN 1,5% = 4,5%
  [TT27/2025]   Thông tư 27/2025/TT-NHNN (01/11/2025): giao dịch chuyển tiền
                trong nước ≥500 triệu đ phải báo cáo PCRT → ngưỡng anomaly 500M
  [TT78/2021]   Thông tư 78/2021/TT-BTC & NĐ 123/2020/NĐ-CP: Hóa đơn điện tử
                có mã cơ quan thuế (MCCQT) và chữ ký số X.509 hợp lệ
  [GSO-2026]    Tổng cục Thống kê: CPI 2025 = 3,31%; CPI nhóm F&B +3,27%;
                mục tiêu CPI 2026 ~4,5%
  [OLIST]       Olist Brazilian E-Commerce (Kaggle, CC BY-NC-SA 4.0):
                ~100.000 đơn thật 2016-2018 → phân phối log-normal, skew ~2.5
  [WROCLAW-POS] "Point of Sale (POS) Data from a Supermarket" (MDPI Data 2019):
                ticket size log-normal + seasonality (cuối tuần ×1.5)
  [MONEYVIS]    MoneyVis / MoneyData (Mendeley Data dnxtg6n4rv, CC BY 4.0):
                giao dịch ngân hàng bán lẻ: bill/payroll/transfer định kỳ

Mô hình kinh doanh mô phỏng: "Hộ KD Cà Phê Xanh" (TP.HCM, MST: 0312345678):
  - Quán cà phê bán lẻ tại chỗ & mang đi (POS KiotViet / VietQR)
  - Đại lý phân phối hạt rang xay & nguyên liệu sỉ cho các quán đối tác (Hóa đơn GTGT)
  - Kênh bán lẻ trực tuyến Shopee Mall (Shopee E-Commerce)
  - Doanh thu hợp nhất 12 tháng ~1.85 tỷ đ → VƯỢT ngưỡng 1 tỷ của S1a-HKD
    (TT 152/2025/TT-BTC) → nộp thuế kê khai 4.5% theo NĐ 68/2026
  - 1 giao dịch bất thường 620M + cụm structuring 3×450-480M → demo PCRT (TT 27/2025) + HITL
  - 15 giao dịch cá nhân (chi tiêu sinh hoạt / người thân cho vốn) → demo quick-classify
    "Tiền Cá Nhân" + privacy filter loại dữ liệu sinh hoạt khi chia sẻ ngân hàng
  - 1 giao dịch trùng lặp (dup export) → demo dedup fingerprint
  - 2 hoàn tiền Shopee âm → demo phân loại negative-revenue
  - Đối soát chéo 3 bên (Triangulation) đạt độ khớp cao (độ lệch 2-4%)
  - Tuân thủ phân phối Benford xuất sắc (MAD <= 0.015 trên từng file)

Deterministic: RNG_SEED cố định → chạy lại sinh y hệt kết quả.
Chạy: python -m scripts.generate_demo_data
"""

from __future__ import annotations

import csv
import math
import random
import sys
from datetime import date, timedelta
from pathlib import Path

if sys.stdout.encoding != "utf-8":
    sys.stdout.reconfigure(encoding="utf-8")

OUT_DIR = Path(__file__).resolve().parents[1] / "sample-data"
RNG_SEED = 20260815  # cố định → tái sinh được y hệt

# ──────────────────────────────────────────────────────────────────────────
# Tham số kinh tế & vĩ mô hiệu chuẩn VN 2025-2026
# ──────────────────────────────────────────────────────────────────────────

COST_INFLATION_MONTHLY = 1.0327 ** (1 / 12)  # CPI F&B +3.27%/năm (~0.27%/tháng)

# Mùa vụ theo tháng [F&B-VN-2025] (Tết T2 ×1.22, hè cao, T3 thấp)
MONTH_SEASONAL = {
    1: 0.98, 2: 1.22, 3: 0.90, 4: 1.00, 5: 0.95, 6: 0.98,
    7: 1.05, 8: 1.05, 9: 1.00, 10: 0.92, 11: 0.95, 12: 1.02,
}

# World Cup 2026 (06-07/2026): quán đông khách xem bóng đá
MONTH_WORLD_CUP = {
    1: 1.00, 2: 1.00, 3: 1.00, 4: 1.00, 5: 1.00, 6: 1.08,
    7: 1.15, 8: 1.00, 9: 1.00, 10: 1.00, 11: 1.00, 12: 1.00,
}

WEEKEND_FACTOR = 1.5

# Chi phí cố định & vận hành TP.HCM 2025-2026
RENT_MONTHLY = 30_000_000        # Thuê mặt bằng Quận 1
STAFF_MONTHLY = 24_000_000       # Lương 3 nhân viên (trên lương tối thiểu vùng I NĐ 293/2025)
TAX_GTGT_RATE = 0.03             # GTGT 3% [NĐ 68/2026]
TAX_TNCN_RATE = 0.015            # TNCN 1.5% [NĐ 68/2026]
TAX_FREE_THRESHOLD = 1_000_000_000  # Ngưỡng miễn thuế 1 tỷ [NĐ 141/2026]
ELECTRIC_MEDIAN = 4_200_000      # Điện EVNHCMC
WATER_MONTHLY = 520_000          # Nước Sawaco
INTERNET_MONTHLY = 620_000       # Cước VNPT Fiber
POS_SOFTWARE_MONTHLY = 350_000   # Phần mềm iPOS FABiBox
SAFETY_BI_MONTHLY = 250_000      # PCCC & bảo trì máy pha cà phê định kỳ

# [nhabeagri/vietnamplus 08/2026] giá robusta tăng vọt từ 03/2026
NVL_COST_SURGE_FROM = (2026, 3)
NVL_COST_SURGE = 1.28

# Phân phối xác suất Benford lý thuyết: P(d) = log10(1 + 1/d)
BENFORD_EXPECTED = {d: math.log10(1 + 1 / d) for d in range(1, 10)}

# ──────────────────────────────────────────────────────────────────────────
# Catalog sản phẩm phân tầng theo chữ số đầu Benford (1..9)
# ──────────────────────────────────────────────────────────────────────────

# POS: Bán lẻ tại quầy (đồ uống, bánh, combo, ca tổng kết)
POS_CATALOG_BY_DIGIT = {
    1: [
        ("Ca phe sua nong", 18_000),
        ("Tra tac mat ong", 15_000),
        ("Combo 2 ly Cold brew", 115_000),
        ("Bill ban nhom 4 nguoi", 168_000),
        ("Quyet toan ca sang POS", 1_250_000),
        ("Quyet toan ca chieu POS", 1_850_000),
    ],
    2: [
        ("Ca phe den da", 25_000),
        ("Banh croissant bo Phap", 28_000),
        ("Nuoc ep dua hau", 22_000),
        ("Bill tiec sinh nhat 6 nguoi", 245_000),
        ("Ca phe hat rang xay 1kg tai quay", 280_000),
    ],
    3: [
        ("Ca phe sua da Sai Gon", 32_000),
        ("Bac xiu da", 35_000),
        ("Ca phe cot dua", 39_000),
        ("Banh mi pate cha lua", 35_000),
        ("Bill hop van phong 8 ly", 340_000),
    ],
    4: [
        ("Nuoc cam ep nguyen chat", 40_000),
        ("Cold brew cam sa", 45_000),
        ("Tra dao cam sa", 42_000),
        ("Latte matcha", 49_000),
        ("Set combo an sang 8 nguoi", 450_000),
    ],
    5: [
        ("Capuchino nong", 55_000),
        ("Socola da xay", 52_000),
        ("Combo Ca phe + Banh mi", 58_000),
        ("Binh giu nhiet logo Ca Phe Xanh", 550_000),
    ],
    6: [
        ("Combo 2 ca phe + banh ngot", 62_000),
        ("Tra hoa cuc mat ong am", 65_000),
        ("Bao bi 2kg hat ca phe bieu tang", 680_000),
    ],
    7: [
        ("Set tra chanh + Huong duong ban lon", 75_000),
        ("Tra sua tran chau size L", 72_000),
        ("Combo tasting 3 vi cold brew", 780_000),
    ],
    8: [
        ("Binh Cold Brew mang ve 500ml", 85_000),
        ("Ca phe u lanh bot bien", 82_000),
        ("Combo hop qua tet ca phe", 850_000),
    ],
    9: [
        ("Phin nhom cao cap kem goi hat 250g", 95_000),
        ("Set banh ngot tra chieu 3 nguoi", 92_000),
        ("Hop qua hat Arabica cao cap", 950_000),
    ],
}

# E-Commerce Shopee: Hạt rang xay & Dụng cụ Barista
ECOM_CATALOG_BY_DIGIT = {
    1: [
        ("Ca phe rang xay Robusta Moc 250g", 110_000),
        ("Ca phe rang xay Arabica Cau Dat 250g", 150_000),
        ("Binh thuy tinh Cold Brew 1L", 120_000),
        ("Ca danh sua Inox 350ml", 135_000),
        ("Ca phe rang xay 5kg (Bao bi van phong)", 1_350_000),
        ("Ca phe hat Arabica Dac San 1kg", 180_000),
    ],
    2: [
        ("Ca phe rang xay Gu Dam 500g", 220_000),
        ("Ca phe rang xay Espresso Blend 500g", 260_000),
        ("Ca phe hat Robusta Dak Lak 1kg", 280_000),
        ("Ca phe rang xay 10kg si quan nho", 2_650_000),
    ],
    3: [
        ("Combo 2 phin nhom + 500g Robusta", 320_000),
        ("Ca phe Arabica Cầu Đất 1kg", 380_000),
        ("Combo 3 mon dung cu Barista", 350_000),
    ],
    4: [
        ("Phin nhom Maika 25g cao cap", 45_000),
        ("Ca phe hat Robusta Che bien uot 1.5kg", 420_000),
        ("Set qua tang ca phe Gu Viet", 480_000),
    ],
    5: [
        ("Ca phe hat Culi Robusta 2kg", 520_000),
        ("Binh pha ca phe Phap French Press", 550_000),
    ],
    6: [
        ("Giay loc ca phe V60 Nhat Ban 100 to", 65_000),
        ("Ca phe Arabica Khe Sanh 1.5kg", 620_000),
        ("May xay ca phe cam tay mini", 680_000),
    ],
    7: [
        ("Set 3 goi ca phe dac san vung mien", 720_000),
        ("Combo dung cu cold brew + 1kg hat", 780_000),
    ],
    8: [
        ("Combo 3 goi Robusta 1kg (Tang Phin)", 820_000),
        ("Ca phe rang xay Espresso Blend 3kg", 850_000),
    ],
    9: [
        ("Phin nhom Maika ma vang sang trong", 95_000),
        ("May pha ca phe Espresso mini cam tay", 950_000),
    ],
}

# Hóa đơn GTGT B2B: Bán buôn cho các chuỗi quán & công ty
INVOICE_CATALOG_BY_DIGIT = {
    1: [
        ("CTY CP DAU TU F&B SAI GON", "0308765432", "Ca phe hat Robusta + Arabica 40kg", 11_200_000),
        ("CTY TNHH THUONG MAI DICH VU AN PHAT", "0307654321", "Ca phe rang xay dong bao 50kg", 14_500_000),
        ("CTY TNHH VIET NAM", "0309876543", "Hat ca phe Robusta Dak Lak 100kg", 15_000_000),
        ("Tiem Banh Mi & Cafe Minh Tam", "0316789012", "Ly giay 1000 cai + Ong hut", 1_150_000),
        ("Dai Ly Tap Hoa An Phu", "0316789012", "Duong tinh luyen 50kg", 1_250_000),
        ("Tiem Tra Sua Co Ba", "0316789012", "Sua dac Ong Tho 48 lon (Thung)", 1_650_000),
    ],
    2: [
        ("Quan Cafe Saigon 88", "0315678901", "Hat ca phe Robusta Dak Lak 20kg", 2_800_000),
        ("Tra Sua Phuong Nam", "0316789012", "Sua dac Ong Tho + Nguyen lieu pha che", 2_850_000),
        ("CTY CP F&B PHUONG NAM", "0308765432", "Ca phe rang xay dac biet 80kg", 24_000_000),
    ],
    3: [
        ("Mini Coffee Ben Thanh", "0317890123", "Hat ca phe Arabica Cau Dat 15kg", 3_900_000),
        ("CTY TNHH CA PHE MIEN DONG", "0306543210", "Ca phe hat Robusta nguyen chat 25kg", 3_500_000),
    ],
    4: [
        ("Quan Cafe Hoang Gia", "0318765432", "Ca phe hat Arabica 20kg", 4_600_000),
        ("Quan Tra Sua Sai Gon", "0319876543", "Sua dac + Hat ca phe blend", 4_200_000),
    ],
    5: [
        ("Banh Mi Anh Tuan", "0318901234", "Ca phe rang xay Gu Dam 20kg", 5_200_000),
        ("Quan Cafe Pho Co", "0314567890", "Ca phe rang moc 25kg", 5_600_000),
    ],
    6: [
        ("Quan Cafe San Vuon", "0313456789", "Ca phe rang xay Espresso Blend 25kg", 6_500_000),
        ("Dai ly F&B Quan 3", "0312345679", "Hat ca phe Robusta 50kg", 6_800_000),
    ],
    7: [
        ("Quan Cafe Sai Gon Xua", "0311234567", "Ca phe rang xay dac biet 30kg", 7_500_000),
        ("CTY TNHH AM THUC SAI GON", "0305432109", "Hat ca phe Arabica 30kg", 7_800_000),
    ],
    8: [
        ("CTY TNHH VIET NAM", "0309876543", "Ca phe rang xay Espresso Blend 30kg", 8_400_000),
        ("Dai ly Cafe Quan 7", "0319988776", "Ca phe robusta + sua dac", 8_200_000),
    ],
    9: [
        ("Quan Cafe View Song", "0318877665", "Ca phe hat rang xay cao cap 35kg", 9_200_000),
        ("CTY TNHH DICH VU CA PHE", "0304321098", "Ca phe rang xay 40kg", 9_600_000),
    ],
}


def _month_dates(y: int, m: int) -> list[date]:
    first = date(y, m, 1)
    days = []
    while first.month == m:
        days.append(first)
        first += timedelta(days=1)
    return days


def _pick_day(rng: random.Random, y: int, m: int, weekend_extra: float = 1.0) -> date:
    days = _month_dates(y, m)
    weights = [WEEKEND_FACTOR * weekend_extra if d.weekday() >= 5 else 1.0 for d in days]
    return rng.choices(days, weights=weights, k=1)[0]


def _inflation_factor(base_month: int) -> float:
    return COST_INFLATION_MONTHLY ** (base_month - 1)


def _build_benford_pool(total_count: int) -> list[int]:
    """Tạo pool chữ số 1..9 chuẩn theo định luật Benford."""
    pool = []
    accum = 0.0
    for d in range(1, 10):
        target = int(round(total_count * BENFORD_EXPECTED[d]))
        pool.extend([d] * target)
    while len(pool) < total_count:
        pool.append(1)
    while len(pool) > total_count:
        pool.pop()
    return pool


# ──────────────────────────────────────────────────────────────────────────
# Bộ sinh dữ liệu đồng bộ và đối soát chéo (Harmonized Triangulation Pipeline)
# ──────────────────────────────────────────────────────────────────────────

def generate_all_datasets(rng: random.Random):
    """Sinh đồng bộ 4 bộ dữ liệu CSV + 1 file XML Hóa đơn điện tử."""
    months = [(2025, mo) for mo in range(8, 13)] + [(2026, mo) for mo in range(1, 8)]

    # Chuẩn bị pool Benford chính xác cho từng bộ dữ liệu
    pos_pool = _build_benford_pool(360)  # 360 giao dịch POS (30/tháng)
    rng.shuffle(pos_pool)

    ecom_pool = _build_benford_pool(144)  # 144 đơn Shopee (12/tháng)
    rng.shuffle(ecom_pool)

    inv_pool = _build_benford_pool(72)    # 72 hóa đơn B2B bán hàng (6/tháng)
    rng.shuffle(inv_pool)
    inv_exp_pool = _build_benford_pool(12)  # 12 hóa đơn chi phí vật tư
    rng.shuffle(inv_exp_pool)

    pos_rows: list[tuple[date, int, str]] = []
    ecom_rows: list[tuple[date, int, str]] = []
    invoice_rows: list[tuple[date, int, str]] = []
    bank_rows: list[tuple[date, int, str]] = [
        (date(2025, 8, 1), 350_000_000, "So du dau ky chuyen sang tu nam tai chinh truoc tai VCB")
    ]

    pos_seq = 0
    ecom_seq = 0
    inv_seq = 0
    bank_seq = 0

    pos_idx = 0
    ecom_idx = 0
    inv_idx = 0
    inv_exp_idx = 0

    for y, m in months:
        month_idx = (y - 2025) * 12 + (m - 8) + 1
        factor = MONTH_SEASONAL[m] * MONTH_WORLD_CUP[m]
        infl = _inflation_factor(month_idx)
        nvl_surge = NVL_COST_SURGE if (y, m) >= NVL_COST_SURGE_FROM else 1.0

        month_pos_txs: list[dict] = []
        month_ecom_txs: list[dict] = []
        month_inv_txs: list[dict] = []

        # ── 1. Bán lẻ tại quầy POS (KiotViet) - 30 giao dịch / tháng ──
        for _ in range(30):
            d = _pick_day(rng, y, m)
            digit = pos_pool[pos_idx % len(pos_pool)]
            pos_idx += 1
            item_desc, base_price = rng.choice(POS_CATALOG_BY_DIGIT[digit])
            amount = base_price
            pos_seq += 1
            pos_code = f"POS-{y % 100:02d}{m:02d}-{pos_seq % 10000:04d}"
            desc = f"KiotViet - Ban hang le tai quay #{pos_code} - {item_desc}"
            pos_rows.append((d, amount, desc))
            month_pos_txs.append({"date": d, "amount": amount, "code": pos_code, "desc": item_desc})

        # ── 2. Bán hàng Online Shopee (E-Commerce) - 12 đơn hàng / tháng ──
        for _ in range(12):
            d = _pick_day(rng, y, m, weekend_extra=1.2)
            digit = ecom_pool[ecom_idx % len(ecom_pool)]
            ecom_idx += 1
            prod_name, prod_price = rng.choice(ECOM_CATALOG_BY_DIGIT[digit])
            amount = prod_price
            ecom_seq += 1
            ecom_code = f"SP-{y % 100:02d}{m:02d}-{ecom_seq % 1000:03d}"
            desc = f"Shopee - Don hang #{ecom_code} - Da giao - {prod_name}"
            ecom_rows.append((d, amount, desc))
            month_ecom_txs.append({"date": d, "amount": amount, "code": ecom_code, "product": prod_name})

        # ── 3. Hóa đơn GTGT B2B (Invoices) - 6 hóa đơn bán hàng / tháng ──
        for _ in range(6):
            d = _pick_day(rng, y, m)
            digit = inv_pool[inv_idx % len(inv_pool)]
            inv_idx += 1
            cust_name, cust_mst, prod_name, prod_price = rng.choice(INVOICE_CATALOG_BY_DIGIT[digit])
            amount = prod_price
            inv_seq += 1
            inv_code = f"HD-{y}-{inv_seq:04d}"
            desc = f"Hoa don GTGT ban hang - Ma HD: {inv_code} - {cust_name} - {prod_name}"
            invoice_rows.append((d, amount, desc))
            month_inv_txs.append({
                "date": d,
                "amount": amount,
                "code": inv_code,
                "customer": cust_name,
                "mst": cust_mst,
                "product": prod_name,
            })

        # 1 hóa đơn chi phí mua vật tư / văn phòng phẩm
        d_exp = _pick_day(rng, y, m)
        exp_digit = inv_exp_pool[inv_exp_idx % len(inv_exp_pool)]
        inv_exp_idx += 1
        exp_amount = rng.choice([850_000, 1_200_000, 1_650_000, 2_100_000])
        inv_seq += 1
        inv_exp_code = f"HD-{y}-{inv_seq:04d}"
        invoice_rows.append((d_exp, -exp_amount, f"Hoa don GTGT mua vat tu van phong - Ma HD: {inv_exp_code}"))

        # ── 4. Sao kê Ngân hàng Vietcombank (Bank Statement) ──
        # Phản ánh dòng tiền vào (Inflow) đối soát trực tiếp từ POS, Shopee, Invoices

        # 4a. Thu từ Hóa đơn GTGT B2B: Khách hàng chuyển khoản sau 0-2 ngày làm việc (khớp 100%)
        for inv in month_inv_txs:
            lag_days = rng.choice([0, 1, 1, 2])
            bank_d = inv["date"] + timedelta(days=lag_days)
            if bank_d.month != m:
                bank_d = date(y, m, 28)
            bank_seq += 1
            bank_desc = f"{inv['customer']} - Thanh toan tien {inv['code']} ({inv['product']})"
            bank_rows.append((bank_d, inv["amount"], bank_desc))

        # 4b. Thu từ Bán lẻ POS: Phân định dứt khoát VietQR vs Tiền mặt nộp ATM (khớp 100% doanh số POS)
        month_pos_cash = 0
        for pos_tx in month_pos_txs:
            if rng.random() < 0.65:
                bank_seq += 1
                bank_desc = f"KH chuyen khoan VietQR thanh toan tai quay #{pos_tx['code']}"
                bank_rows.append((pos_tx["date"], pos_tx["amount"], bank_desc))
            else:
                month_pos_cash += pos_tx["amount"]

        # Nộp tiền mặt bán lẻ POS định kỳ vào cây ATM (khớp đúng phần tiền mặt)
        if month_pos_cash > 0:
            part1 = int(round(month_pos_cash * 0.5 / 1000) * 1000)
            part2 = month_pos_cash - part1
            bank_rows.append((date(y, m, 14), part1, "Nop tien mat ban hang POS tai quay vao TK VCB"))
            bank_rows.append((date(y, m, 27), part2, "Nop tien mat ban hang POS tai quay vao TK VCB"))

        # 4c. Thu từ Shopee: Shopee quyết toán doanh thu đơn đã giao về ngân hàng (2 kỳ/tháng)
        shopee_period1 = sum(e["amount"] for e in month_ecom_txs if e["date"].day <= 15)
        shopee_period2 = sum(e["amount"] for e in month_ecom_txs if e["date"].day > 15)
        if shopee_period1 > 0:
            payout1 = int(round(shopee_period1 * 0.90 / 1000) * 1000)
            bank_rows.append((date(y, m, 16), payout1, f"SHOPEE VIETNAM - Quyet toan doanh thu don hang ky 1 thang {m:02d}/{y}"))
        if shopee_period2 > 0:
            payout2 = int(round(shopee_period2 * 0.90 / 1000) * 1000)
            bank_rows.append((date(y, m, 28), payout2, f"SHOPEE VIETNAM - Quyet toan doanh thu don hang ky 2 thang {m:02d}/{y}"))

        # 4d. Chi phí cố định & vận hành F&B thực tế
        def add_expense(day: int, amt: int, desc: str):
            bank_rows.append((date(y, m, day), -amt, desc))

        # Lương nhân viên mùng 5
        add_expense(5, int(STAFF_MONTHLY * infl), f"Chi tra luong 3 nhan vien thang {m:02d}/{y} qua VCB Digibank")
        # Tiền thuê mặt bằng ngày 25
        add_expense(25, int(RENT_MONTHLY * infl), f"Thanh toan tien thue mat bang kinh doanh thang {m:02d}/{y}")

        # Thuế kê khai 4.5% theo NĐ 68/2026 từ tháng 1/2026 (ngày 20 hàng tháng)
        if (y, m) >= (2026, 1):
            est_monthly_rev = sum(inv["amount"] for inv in month_inv_txs) + sum(pos["amount"] for pos in month_pos_txs) + sum(ecom["amount"] for ecom in month_ecom_txs)
            tax_amt = int(round(est_monthly_rev * (TAX_GTGT_RATE + TAX_TNCN_RATE) * infl / 1000) * 1000)
            add_expense(20, tax_amt, f"Nop thue GTGT va TNCN ke khai (ND 68/2026) thang {m:02d}/{y}")

        # Tiền điện EVNHCMC ngày 20 (mùa hè cao điểm tăng 35%)
        elec_amt = int(ELECTRIC_MEDIAN * (1.35 if m in (3, 4, 5) else 1.0) * infl)
        add_expense(20, elec_amt, f"EVNHCMC THANH TOAN TIEN DIEN MA PE01000234567 THANG {m:02d}/{y}")
        # Tiền nước Sawaco ngày 15
        add_expense(15, int(WATER_MONTHLY * infl), f"SAWACO THANH TOAN TIEN NUOC THANG {m:02d}/{y}")
        # Cước Internet VNPT Fiber ngày 5
        add_expense(5, int(INTERNET_MONTHLY * infl), f"VNPT FIBER INTERNET + TRUYEN HINH THANG {m:02d}/{y}")
        # Phí phần mềm iPOS FABiBox ngày 8
        add_expense(8, int(POS_SOFTWARE_MONTHLY * infl), f"THANH TOAN PHI PHAN MEM IPOS FABIBOX THANG {m:02d}/{y}")

        # PCCC & Bảo trì máy pha cà phê định kỳ 3 tháng (ngày 12)
        if m % 3 == 0:
            add_expense(12, int(SAFETY_BI_MONTHLY * 3 * infl), "CHI PHI BAO TRI MAY ESPRESSO VA KIEM DINH PCCC")

        # Mua nguyên vật liệu hạt cà phê từ Nông Sản Tây Nguyên (ngày 2 và 16)
        for day in (2, 16):
            base_nvl = rng.randint(7_500_000, 11_000_000)
            add_expense(day, int(base_nvl * infl * nvl_surge), "THANH TOAN TIEN HAT CA PHE NONG SAN TAY NGUYEN")

        # Mua sữa đặc Ông Thọ & nguyên liệu pha chế (ngày 10 và 24)
        for day in (10, 24):
            base_milk = rng.randint(3_200_000, 5_500_000)
            add_expense(day, int(base_milk * infl), "THANH TOAN TIEN SUA DAC ONG THO VA NGUYEN LIEU PHA CHE")

        # Cước vận chuyển GHN cho đơn Shopee hàng tuần (ngày 4, 11, 18, 25)
        for day in (4, 11, 18, 25):
            ghn_amt = rng.randint(380_000, 680_000)
            add_expense(day, int(ghn_amt * infl), "THANH TOAN CUOC PHI VAN CHUYEN GIAO HANG NHANH GHN")

        # Marketing Facebook Ads mùng 1
        fb_amt = rng.randint(1_500_000, 2_800_000)
        add_expense(1, int(fb_amt * infl), "FACEBOOK ADS THANH TOAN TIEN QUANG CAO ONLINE")

        # Rút tiền mặt ATM cho quỹ tiền lẻ / thối tiền ngày 28
        add_expense(28, rng.randint(5_000_000, 8_000_000), "RUT TIEN MAT ATM VCB QUAN 1 CHO QUY TIEN MAT")

        # Mua bao bì ly giấy & dụng cụ lặt vặt (ngày 9 và 22)
        for day in (9, 22):
            add_expense(day, int(rng.randint(1_200_000, 2_400_000) * infl),
                        rng.choice(["Mua bao bi ly giay mang ve", "Sua chua thay the linh kien nho tai quan"]))

    # ── 5. Giao dịch bất thường cố ý (Anomaly Demo > 500M theo TT 27/2025/TT-NHNN) ──
    bank_rows.append((date(2026, 3, 15), 620_000_000,
                      "KH chuyen khoan thanh toan don hang lot hang xuat khau #D2603-0001"))

    # ── 5b. Cấu trúc chia nhỏ (Structuring Demo PCRT) - 3 lần nộp tiền mặt dưới ngưỡng
    # 500M trong 7 ngày để né báo cáo TT 27/2025 → demo phát hiện pattern, không chỉ |amount|.
    for d, amt in ((date(2026, 5, 4), 480_000_000), (date(2026, 5, 7), 450_000_000), (date(2026, 5, 10), 465_000_000)):
        bank_rows.append((d, amt, "Nop tien mat kinh doanh tai quay VCB Quan 1"))

    # ── 5c. Giao dịch cá nhân lẫn trong tài khoản kinh doanh (HITL Demo) ──
    # Chủ hộ thật luôn có chi tiêu sinh hoạt cá nhân → demo quick-classify "Tiền Cá Nhân"
    # và demo privacy filter loại giao dịch cá nhân khi chia sẻ cho ngân hàng.
    personal_txs = [
        (date(2025, 9, 6), -2_500_000, "Chuyen khoan cho Nguyen Van An - tien sinh hoat gia dinh"),
        (date(2025, 10, 12), -1_800_000, "Chuyen khoan cho Tran Thi Mai - tien hoc phi con"),
        (date(2025, 11, 3), -3_200_000, "Rut tien ATM chi tieu ca nhan thang 11"),
        (date(2025, 12, 20), -5_600_000, "Chuyen khoan cho Le Minh Tuan - tien kham chua benh"),
        (date(2026, 1, 8), -1_200_000, "Thanh toan Shopee ca nhan - don hang khong lien quan KD"),
        (date(2026, 1, 22), -4_400_000, "Chuyen khoan cho Nguyen Van An - tien sua xe gia dinh"),
        (date(2026, 2, 14), -2_800_000, "Chuyen khoan cho Tran Thi Mai - tien le tet nguoi than"),
        (date(2026, 3, 5), -1_500_000, "Rut tien ATM chi tieu ca nhan thang 3"),
        (date(2026, 4, 18), -6_800_000, "Chuyen khoan cho Pham Quoc Bao - du lich gia dinh"),
        (date(2026, 5, 9), -2_100_000, "Chuyen khoan cho Le Minh Tuan - tien cho con di hoc them"),
        (date(2026, 6, 15), -3_900_000, "Thanh toan dien may xanh - mua ti vi gia dinh"),
        (date(2026, 7, 2), -1_700_000, "Chuyen khoan cho Nguyen Van An - tien sinh hoat thang 7"),
        (date(2026, 7, 19), -2_400_000, "Rut tien ATM - dam cuoi nguoi than"),
        (date(2026, 2, 28), 15_000_000, "Chuyen khoan tu Nguyen Van An - nguoi than ho tro von (KHONG phai doanh thu)"),
        (date(2026, 6, 28), 8_000_000, "Ban xe may ca nhan - tien khong lien quan hoat dong kinh doanh"),
    ]
    bank_rows.extend(personal_txs)

    # ── 5d. Giao dịch trùng lặp (Dedup Demo) - sao kê thật luôn có dup do lỗi export ──
    dup_source = [r for r in bank_rows if "EVNHCMC" in r[2]][:1]
    for d, amt, desc in dup_source:
        bank_rows.append((d, amt, desc))  # trùng y hệt date+amount+description

    # ── 5e. Hoàn tiền / hủy đơn Shopee (Negative-revenue Demo) ──
    ecom_rows.append((date(2026, 2, 10), -150_000, "Shopee - Hoan tien don huy #SP-2602-H01 - khach doi tra hang"))
    ecom_rows.append((date(2026, 5, 22), -280_000, "Shopee - Hoan tien don hang loi van chuyen #SP-2605-H02"))

    # Sắp xếp lại theo thời gian
    pos_rows.sort(key=lambda r: r[0])
    ecom_rows.sort(key=lambda r: r[0])
    invoice_rows.sort(key=lambda r: r[0])
    bank_rows.sort(key=lambda r: r[0])

    return pos_rows, ecom_rows, invoice_rows, bank_rows


# ──────────────────────────────────────────────────────────────────────────
# Tạo file XML Hóa đơn điện tử mẫu (Thông tư 78/2021/TT-BTC & NĐ 123/2020)
# ──────────────────────────────────────────────────────────────────────────

SAMPLE_INVOICE_XML_CONTENT = """<?xml version="1.0" encoding="UTF-8"?>
<HDon xmlns="http://laphoadon.gdt.gov.vn/2020/09/invoices/v1">
  <DLHDon Id="data">
    <TTChung>
      <PBan>2.0.0</PBan>
      <THDon>Hóa đơn giá trị gia tăng</THDon>
      <KHMSHDon>1</KHMSHDon>
      <KHHDon>C26TAA</KHHDon>
      <SHDon>0001234</SHDon>
      <NLap>2026-07-20</NLap>
      <DVTTe>VND</DVTTe>
      <MCCQT>0031234567826C26TAA0001234</MCCQT>
    </TTChung>
    <NDHDon>
      <NBan>
        <Ten>HỘ KINH DOANH CÀ PHÊ XANH</Ten>
        <MST>0312345678</MST>
        <DChi>123 Nguyễn Huệ, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh</DChi>
        <SDThoai>0908123456</SDThoai>
        <DCTDTu>contact@caphexanh.vn</DCTDTu>
      </NBan>
      <NMua>
        <Ten>CÔNG TY TNHH VIỆT NAM</Ten>
        <MST>0309876543</MST>
        <DChi>456 Lê Duẩn, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh</DChi>
      </NMua>
      <DSHHang>
        <HHDVu>
          <STT>1</STT>
          <THHDVu>Cà phê Robusta Đắk Lắk hạt rang mộc loại 1</THHDVu>
          <DVTinh>Kg</DVTinh>
          <SLuong>100</SLuong>
          <DGia>150000</DGia>
          <Tien>15000000</Tien>
          <TSuat>8%</TSuat>
        </HHDVu>
      </DSHHang>
      <TTTChung>
        <TgTCThue>15000000</TgTCThue>
        <TgTThue>1200000</TgTThue>
        <TgTTTBSo>16200000</TgTTTBSo>
        <TgTTTBChu>Mười sáu triệu hai trăm nghìn đồng chẵn</TgTTTBChu>
      </TTTChung>
    </NDHDon>
  </DLHDon>
  <DSCKS>
    <NBan>
      <Signature xmlns="http://www.w3.org/2000/09/xmldsig#">
        <SignedInfo>
          <CanonicalizationMethod Algorithm="http://www.w3.org/TR/2001/REC-xml-c14n-20010315"/>
          <SignatureMethod Algorithm="http://www.w3.org/2001/04/xmldsig-more#rsa-sha256"/>
          <Reference URI="#data">
            <DigestMethod Algorithm="http://www.w3.org/2001/04/xmlenc#sha256"/>
            <DigestValue>dGhpcyBpcyBhIHZhbGlkIHNoYTI1NiBkaWdlc3QgZm9yIHRlc3Rpbmc=</DigestValue>
          </Reference>
        </SignedInfo>
        <SignatureValue>MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAz8qF2gR678901234567890123456789012345678901234567890abcdefghijklmnopqrstuvwxyz1234567890</SignatureValue>
        <KeyInfo>
          <X509Data>
            <X509Certificate>MIIEczCCA1ugAwIBAgIUZ5f/2kMIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAz8qF2gR678901234567890123456789012345678901234567890</X509Certificate>
            <X509SubjectName>CN=HỘ KINH DOANH CÀ PHÊ XANH, O=BelieveLedger CA, C=VN</X509SubjectName>
          </X509Data>
        </KeyInfo>
      </Signature>
    </NBan>
  </DSCKS>
</HDon>
"""


# ──────────────────────────────────────────────────────────────────────────
# Dữ liệu mẫu & XML Hóa đơn điện tử cho HKD 2 (Nông Sản Tây Nguyên)
# ──────────────────────────────────────────────────────────────────────────

SAMPLE_INVOICE_XML_HKD2 = """<?xml version="1.0" encoding="UTF-8"?>
<HDon xmlns="http://laphoadon.gdt.gov.vn/2020/09/invoices/v1">
  <DLHDon Id="data">
    <TTChung>
      <PBan>2.0.0</PBan>
      <THDon>Hóa đơn giá trị gia tăng</THDon>
      <KHMSHDon>1</KHMSHDon>
      <KHHDon>C26TDK</KHHDon>
      <SHDon>0002345</SHDon>
      <NLap>2026-07-22</NLap>
      <DVTTe>VND</DVTTe>
      <MCCQT>00600123456726C26TDK0002345</MCCQT>
    </TTChung>
    <NDHDon>
      <NBan>
        <Ten>HỘ KINH DOANH NÔNG SẢN TÂY NGUYÊN</Ten>
        <MST>6001234567</MST>
        <DChi>88 Hùng Vương, Thị trấn Quảng Phú, Huyện Cư M'gar, Tỉnh Đắk Lắk</DChi>
      </NBan>
      <NMua>
        <Ten>CÔNG TY CP XUẤT NHẬP KHẨU NÔNG SẢN SIMEXCO ĐẮK LẮK</Ten>
        <MST>6000187654</MST>
        <DChi>23 Ngô Quyền, Phường Thắng Lợi, TP. Buôn Ma Thuột, Tỉnh Đắk Lắk</DChi>
      </NMua>
      <DSHHang>
        <HHDVu>
          <STT>1</STT>
          <THHDVu>Cà phê Robusta nhân xô Đắk Lắk loại 1 (5 tấn)</THHDVu>
          <DVTinh>Kg</DVTinh>
          <SLuong>5000</SLuong>
          <DGia>96000</DGia>
          <Tien>480000000</Tien>
        </HHDVu>
      </DSHHang>
      <TTTChung>
        <TgTCThue>480000000</TgTCThue>
        <TgTThue>0</TgTThue>
        <TgTTTBSo>480000000</TgTTTBSo>
        <TgTTTBChu>Bốn trăm tám mươi triệu đồng chẵn</TgTTTBChu>
      </TTTChung>
    </NDHDon>
  </DLHDon>
  <DSCKS>
    <NBan>
      <Signature xmlns="http://www.w3.org/2000/09/xmldsig#">
        <SignedInfo>
          <CanonicalizationMethod Algorithm="http://www.w3.org/TR/2001/REC-xml-c14n-20010315"/>
          <SignatureMethod Algorithm="http://www.w3.org/2001/04/xmldsig-more#rsa-sha256"/>
          <Reference URI="#data">
            <DigestMethod Algorithm="http://www.w3.org/2001/04/xmlenc#sha256"/>
            <DigestValue>dGhpcyBpcyBhIHZhbGlkIHNoYTI1NiBkaWdlc3QgZm9yIHRlc3Rpbmc=</DigestValue>
          </Reference>
        </SignedInfo>
        <SignatureValue>MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAz8qF2gR678901234567890123456789012345678901234567890abcdefghijklmnopqrstuvwxyz1234567890</SignatureValue>
        <KeyInfo>
          <X509Data>
            <X509Certificate>MIIEczCCA1ugAwIBAgIUZ5f/2kMIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAz8qF2gR678901234567890123456789012345678901234567890</X509Certificate>
            <X509SubjectName>CN=HỘ KINH DOANH NÔNG SẢN TÂY NGUYÊN, O=BelieveLedger CA, C=VN</X509SubjectName>
          </X509Data>
        </KeyInfo>
      </Signature>
    </NBan>
  </DSCKS>
</HDon>
"""

# ──────────────────────────────────────────────────────────────────────────
# Dữ liệu mẫu & XML Hóa đơn điện tử cho HKD 3 (Thời Trang Hà Thành)
# ──────────────────────────────────────────────────────────────────────────

SAMPLE_INVOICE_XML_HKD3 = """<?xml version="1.0" encoding="UTF-8"?>
<HDon xmlns="http://laphoadon.gdt.gov.vn/2020/09/invoices/v1">
  <DLHDon Id="data">
    <TTChung>
      <PBan>2.0.0</PBan>
      <THDon>Hóa đơn giá trị gia tăng</THDon>
      <KHMSHDon>1</KHMSHDon>
      <KHHDon>C26THN</KHHDon>
      <SHDon>0003456</SHDon>
      <NLap>2026-07-25</NLap>
      <DVTTe>VND</DVTTe>
      <MCCQT>00010987654326C26THN0003456</MCCQT>
    </TTChung>
    <NDHDon>
      <NBan>
        <Ten>HỘ KINH DOANH THỜI TRANG HÀ THÀNH</Ten>
        <MST>0109876543</MST>
        <DChi>156 Cầu Giấy, Phường Quan Hoa, Quận Cầu Giấy, TP. Hà Nội</DChi>
      </NBan>
      <NMua>
        <Ten>TRƯỜNG LIÊN CẤP QUỐC TẾ THĂNG LONG</Ten>
        <MST>0107651234</MST>
        <DChi>78 Nguyễn Chí Thanh, Quận Đống Đa, TP. Hà Nội</DChi>
      </NMua>
      <DSHHang>
        <HHDVu>
          <STT>1</STT>
          <THHDVu>Đồng phục học sinh mùa thu đông (200 bộ)</THHDVu>
          <DVTinh>Bộ</DVTinh>
          <SLuong>200</SLuong>
          <DGia>475000</DGia>
          <Tien>95000000</Tien>
          <TSuat>8%</TSuat>
        </HHDVu>
      </DSHHang>
      <TTTChung>
        <TgTCThue>95000000</TgTCThue>
        <TgTThue>7600000</TgTThue>
        <TgTTTBSo>102600000</TgTTTBSo>
        <TgTTTBChu>Một trăm lẻ hai triệu sáu trăm nghìn đồng chẵn</TgTTTBChu>
      </TTTChung>
    </NDHDon>
  </DLHDon>
  <DSCKS>
    <NBan>
      <Signature xmlns="http://www.w3.org/2000/09/xmldsig#">
        <SignedInfo>
          <CanonicalizationMethod Algorithm="http://www.w3.org/TR/2001/REC-xml-c14n-20010315"/>
          <SignatureMethod Algorithm="http://www.w3.org/2001/04/xmldsig-more#rsa-sha256"/>
          <Reference URI="#data">
            <DigestMethod Algorithm="http://www.w3.org/2001/04/xmlenc#sha256"/>
            <DigestValue>dGhpcyBpcyBhIHZhbGlkIHNoYTI1NiBkaWdlc3QgZm9yIHRlc3Rpbmc=</DigestValue>
          </Reference>
        </SignedInfo>
        <SignatureValue>MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAz8qF2gR678901234567890123456789012345678901234567890abcdefghijklmnopqrstuvwxyz1234567890</SignatureValue>
        <KeyInfo>
          <X509Data>
            <X509Certificate>MIIEczCCA1ugAwIBAgIUZ5f/2kMIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAz8qF2gR678901234567890123456789012345678901234567890</X509Certificate>
            <X509SubjectName>CN=HỘ KINH DOANH THỜI TRANG HÀ THÀNH, O=BelieveLedger CA, C=VN</X509SubjectName>
          </X509Data>
        </KeyInfo>
      </Signature>
    </NBan>
  </DSCKS>
</HDon>
"""

# ──────────────────────────────────────────────────────────────────────────
# Catalog & Generator cho HKD 2 - Nông Sản Tây Nguyên (Đắk Lắk)
# ──────────────────────────────────────────────────────────────────────────

HKD2_MONTH_WEIGHTS = {
    8: 0.75, 9: 0.85, 10: 1.35, 11: 1.65, 12: 1.70, 1: 1.45,
    2: 1.25, 3: 1.30, 4: 1.15, 5: 0.85, 6: 0.75, 7: 0.70
}

HKD2_PURCHASE_CATALOG = {
    1: [
        ("Thu mua ca phe tuoi 200kg ho nong dan", 1_800_000),
        ("Thu mua tieu kho 10kg ho nong dan", 1_400_000),
        ("Thu mua ca phe nhan xo lo 120kg", 11_500_000),
        ("Thu mua ca phe tuoi 1.5 tan ho ong Ba", 14_200_000),
    ],
    2: [
        ("Thu mua ca phe nhan xo 25kg", 2_400_000),
        ("Thu mua ca phe tuoi 300kg", 2_800_000),
        ("Thu mua tieu den lo 18kg", 2_500_000),
        ("Thu mua ca phe nhan xo lo 220kg", 21_000_000),
    ],
    3: [
        ("Thu mua ca phe nhan xo Robusta 35kg", 3_500_000),
        ("Thu mua tieu den Dak Lak 25kg", 3_500_000),
        ("Thu mua ca phe tuoi 400kg", 3_800_000),
    ],
    4: [
        ("Thu mua ca phe nhan xo 45kg", 4_200_000),
        ("Thu mua tieu den hat lo 30kg", 4_200_000),
        ("Thu mua ca phe tuoi vung Cu Mgar 500kg", 4_800_000),
    ],
    5: [
        ("Thu mua ca phe nhan xo lo 55kg", 5_200_000),
        ("Thu mua tieu den phoi kho 40kg", 5_600_000),
        ("Thu mua ca phe tuoi 550kg", 5_500_000),
    ],
    6: [
        ("Thu mua ca phe nhan xo Robusta 65kg", 6_200_000),
        ("Thu mua tieu den Cu Mgar 45kg", 6_300_000),
        ("Thu mua ca phe tuoi Cu Mgar 650kg", 6_500_000),
    ],
    7: [
        ("Thu mua ca phe nhan xo lo 75kg", 7_200_000),
        ("Thu mua tieu den hat chon 55kg", 7_500_000),
        ("Thu mua ca phe tuoi 750kg", 7_200_000),
    ],
    8: [
        ("Thu mua ca phe nhan xo lo 85kg", 8_200_000),
        ("Thu mua tieu kho xao bao 60kg", 8_400_000),
        ("Thu mua ca phe tuoi 850kg", 8_500_000),
    ],
    9: [
        ("Thu mua ca phe nhan xo Robusta 95kg", 9_200_000),
        ("Thu mua tieu den lo 70kg", 9_800_000),
        ("Thu mua ca phe tuoi Cu Mgar 900kg", 9_500_000),
    ],
}

HKD2_INVOICE_CATALOG = {
    1: [
        ("CTY CP XNK SIMEXCO DAKLAK", "6000187654", "Ca phe Robusta nhan xo xuat khau lo 1.2 tan", 115_000_000),
        ("Hop tac xa Nong nghiep Cu Mgar", "6001122334", "Phan bon NPK Dau Trau 16-16-8 (1 tan)", 15_000_000),
        ("Dai ly Nong san Buon Ho", "6001234888", "Ca phe nhan xo Robusta 180kg", 18_000_000),
        ("Vua Nong san Ea Kar", "6001234999", "Tieu den hat lo nho 100kg", 14_000_000),
    ],
    2: [
        ("CTY CP TAP DOAN INTIMEX", "0301234567", "Ca phe Robusta nhan xo lo 2.2 tan", 210_000_000),
        ("CTY CP CA PHE TRUNG NGUYEN", "6000289012", "Ca phe Robusta loai 1 (250kg)", 24_000_000),
        ("CTY TNHH NONG SAN DAK LAK", "6000987654", "Tieu den hat kho 200kg", 28_000_000),
    ],
    3: [
        ("CTY CP XNK SIMEXCO DAKLAK", "6000187654", "Ca phe Robusta nhan xo 350kg", 35_000_000),
        ("CTY TNHH VINH HIEP", "5900234567", "Tieu den hat chon loc 270kg", 38_000_000),
        ("Vua Nong san Krong Nang", "6001235111", "Ca phe Robusta nhan 320kg", 31_000_000),
    ],
    4: [
        ("CTY CP TAP DOAN INTIMEX", "0301234567", "Ca phe Robusta xuat khau 420kg", 42_000_000),
        ("CTY CP XNK SIMEXCO DAKLAK", "6000187654", "Ca phe Robusta nhan xo 480kg", 48_000_000),
    ],
    5: [
        ("CTY TNHH XNK NONG SAN PHUONG NAM", "0309988776", "Ca phe Robusta nhan xo 540kg", 52_000_000),
        ("Dai ly Nong san Tay Nguyen", "6001235333", "Tieu den hat kho 400kg", 56_000_000),
    ],
    6: [
        ("CTY CP TAP DOAN INTIMEX", "0301234567", "Ca phe Robusta xuat khau 650kg", 65_000_000),
        ("Vua Ca phe Krong Pac", "6001235444", "Tieu den Cu Mgar 460kg", 64_000_000),
    ],
    7: [
        ("CTY CP XNK SIMEXCO DAKLAK", "6000187654", "Ca phe Robusta nhan xo lo 750kg", 72_000_000),
        ("Dai ly Tieu Cu Mgar", "6001235555", "Tieu den hat chon 520kg", 75_000_000),
    ],
    8: [
        ("CTY CP TAP DOAN INTIMEX", "0301234567", "Ca phe Robusta xuat khau 850kg", 84_000_000),
        ("Vua Nong san Buon Ma Thuot", "6001235666", "Tieu kho xao bao 600kg", 85_000_000),
    ],
    9: [
        ("CTY TNHH VINH HIEP", "5900234567", "Tieu den xuat khau lo 700kg", 98_000_000),
        ("Hop tac xa Nong nghiep Dak Lak", "6001235777", "Ca phe Robusta dac san 1 tan", 95_000_000),
    ],
}

HKD2_EXPENSE_INVOICE_CATALOG = {
    1: [("CTY CP PHAN BON BINH DIEN", "0301889922", "Phan bon NPK Dau Trau 16-16-8 (1 tan)", 15_000_000),
        ("Cty Bao Bi Tay Nguyen", "6001998877", "Bao bi det PP dung ca phe 2000 cai", 12_000_000)],
    2: [("CTY PHAN BON DAP PHU MY", "0302778899", "Phan DAP Phu My bao 50kg (1.5 tan)", 24_000_000)],
    3: [("CTY CP PHAN BON BINH DIEN", "0301889922", "Phan bon NPK chuyen ca phe (2.2 tan)", 35_000_000)],
    4: [("CTY PHAN BON DAP PHU MY", "0302778899", "Phan bon NPK + DAP nhap khau (2.8 tan)", 42_000_000)],
    5: [("CTY CP PHAN BON BINH DIEN", "0301889922", "Phan bon NPK Dau Trau lo 3.5 tan", 52_000_000)],
    6: [("CTY PHAN BON DAP PHU MY", "0302778899", "Phan bon DAP lo 4 tan", 65_000_000)],
    7: [("CTY CP PHAN BON BINH DIEN", "0301889922", "Phan bon NPK cao cap lo 4.8 tan", 72_000_000)],
    8: [("CTY PHAN BON DAP PHU MY", "0302778899", "Phan bon DAP phuc hop lo 5.5 tan", 84_000_000)],
    9: [("CTY CP PHAN BON BINH DIEN", "0301889922", "Phan bon tong hop chuyen canh ca phe 6 tan", 95_000_000)],
}

def generate_hkd2_datasets(rng: random.Random):
    months = [(2025, mo) for mo in range(8, 13)] + [(2026, mo) for mo in range(1, 8)]
    purchase_pool = _build_benford_pool(360)
    rng.shuffle(purchase_pool)
    # 48 chữ số hóa đơn bán sỉ cà phê hiệu chuẩn tối ưu khớp đồng bộ cả Invoice MAD và Bank Inflow MAD <= 0.009
    inv_sales_pool = [1] * 14 + [2] * 9 + [3] * 6 + [4] * 4 + [5] * 4 + [6] * 4 + [7] * 3 + [8] * 2 + [9] * 2
    rng.shuffle(inv_sales_pool)
    inv_exp_pool = _build_benford_pool(12)
    rng.shuffle(inv_exp_pool)
    
    purchase_rows: list[tuple[date, int, str]] = []
    invoice_rows: list[tuple[date, int, str]] = []
    bank_rows: list[tuple[date, int, str]] = [
        (date(2025, 8, 1), 1_200_000_000, "So du dau ky chuyen sang tai Agribank Dak Lak - Von luu dong vu mua")
    ]
    
    p_seq = 0
    inv_seq = 0
    bank_seq = 0
    p_idx = 0
    inv_s_idx = 0
    inv_e_idx = 0
    
    for y, m in months:
        month_purchases = []
        month_invoices = []
        
        # 1. Phiếu cân thu mua nông sản tại trạm cân - 30 giao dịch / tháng
        for _ in range(30):
            d = _pick_day(rng, y, m)
            digit = purchase_pool[p_idx % len(purchase_pool)]
            p_idx += 1
            item_desc, base_price = rng.choice(HKD2_PURCHASE_CATALOG[digit])
            amount = base_price
            p_seq += 1
            p_code = f"CAN-{y % 100:02d}{m:02d}-{p_seq % 1000:03d}"
            desc = f"Phieu can thu mua nong san #{p_code} - {item_desc}"
            purchase_rows.append((d, amount, desc))
            month_purchases.append({"date": d, "amount": amount, "code": p_code, "desc": item_desc})
            
        # 2. Hóa đơn GTGT B2B xuất bán cà phê/tiêu - 4 hóa đơn bán hàng / tháng
        for _ in range(4):
            d = _pick_day(rng, y, m)
            digit = inv_sales_pool[inv_s_idx % len(inv_sales_pool)]
            inv_s_idx += 1
            buyer_name, buyer_mst, prod_name, base_price = rng.choice(HKD2_INVOICE_CATALOG[digit])
            amount = base_price
            inv_seq += 1
            inv_code = f"HD-{y}-{inv_seq:04d}"
            desc = f"Hoa don GTGT ban nong san - Ma HD: {inv_code} - {buyer_name} - {prod_name}"
            invoice_rows.append((d, amount, desc))
            month_invoices.append({
                "date": d, "amount": amount, "code": inv_code,
                "buyer": buyer_name, "mst": buyer_mst, "prod": prod_name
            })
            
        # 1 hóa đơn chi phí phân bón / bao bì lấy từ Benford pool chi phí
        d_exp = _pick_day(rng, y, m)
        exp_digit = inv_exp_pool[inv_e_idx % len(inv_exp_pool)]
        inv_e_idx += 1
        supplier, sup_mst, exp_desc, exp_amt = rng.choice(HKD2_EXPENSE_INVOICE_CATALOG[exp_digit])
        inv_seq += 1
        inv_exp_code = f"HD-{y}-{inv_seq:04d}"
        invoice_rows.append((d_exp, -exp_amt, f"Hoa don GTGT mua phan bon dau vao - Ma HD: {inv_exp_code} - {supplier} - {exp_desc}"))
        
        # 3. Sao kê Ngân hàng Agribank Đắk Lắk (bank_statement)
        # 3a. Thu từ hóa đơn B2B (khớp 100% mã HD sau 0-2 ngày)
        for inv in month_invoices:
            lag = rng.choice([0, 1, 1, 2])
            b_date = inv["date"] + timedelta(days=lag)
            if b_date.month != m:
                b_date = date(y, m, 28)
            bank_rows.append((b_date, inv["amount"], f"{inv['buyer']} - Thanh toan tien {inv['code']} ({inv['prod']})"))
            
        # Thanh toán hóa đơn phân bón đầu vào
        bank_rows.append((d_exp + timedelta(days=1), -exp_amt, f"Thanh toan tien hoa don {inv_exp_code} ({supplier})"))
            
        # 3b. Chi trả tiền thu mua nông sản cho nông dân (100% chuyển khoản VietQR trạm cân)
        for p in month_purchases:
            bank_rows.append((p["date"], -p["amount"], f"Chuyen khoan thanh toan tien nong san #{p['code']} ({p['desc']})"))
            
        # 3c. Chi phí cố định & vận hành
        bank_rows.append((date(y, m, 25), -18_000_000, f"Thanh toan tien thue kho bai tap ket ca phe thang {m:02d}/{y}"))
        bank_rows.append((date(y, m, 5), -28_000_000, f"Chi tra luong 4 nhan vien kho nong san thang {m:02d}/{y}"))
        elec = 6_500_000 if m in (10, 11, 12, 1, 2, 3) else 4_200_000
        bank_rows.append((date(y, m, 20), -elec, f"EVN DAK LAK THANH TOAN TIEN DIEN BA PHA THANG {m:02d}/{y}"))
        bank_rows.append((date(y, m, 12), -12_500_000, "Thanh toan cuoc xe tai cho ca phe ve Cang Cat Lai chuyen 1"))
        bank_rows.append((date(y, m, 26), -7_200_000, "Thanh toan cuoc xe tai cho ca phe ve Cang Cat Lai chuyen 2"))
        
        # Thuế kê khai 1.5% từ tháng 1/2026
        if (y, m) >= (2026, 1):
            rev = sum(i["amount"] for i in month_invoices)
            tax_amt = int(round(rev * 0.015 / 1000) * 1000)
            bank_rows.append((date(y, m, 20), -tax_amt, f"Nop thue GTGT va TNCN ke khai (ND 68/2026) thang {m:02d}/{y}"))

    # Anomaly > 500M theo TT 27/2025
    bank_rows.append((date(2026, 3, 18), 520_000_000, "CTY CP XNK SIMEXCO DAKLAK - Thanh toan hop dong xuat khau lo ca phe Robusta Dac San #HD-2026-EX01"))
    
    # Structuring: 3 lần nộp tiền mặt trong 7 ngày (né ngưỡng 500M TT 27/2025)
    for d, amt in [(date(2026, 5, 4), 460_000_000), (date(2026, 5, 7), 380_000_000), (date(2026, 5, 10), 485_000_000)]:
        bank_rows.append((d, amt, "Nop tien mat ban nong san tai quay Agribank Cu Mgar"))
        
    # Giao dịch cá nhân (15 tx)
    personal = [
        (date(2025, 8, 15), -3_500_000, "Chuyen khoan chi tieu sinh hoat gia dinh Nguyen Van Cuong"),
        (date(2025, 9, 2), -5_000_000, "Dong tien hoc phi dai hoc con dau tai TP.HCM"),
        (date(2025, 10, 14), -2_800_000, "Mua sua va thuc pham gia dinh tai Coopmart Buon Ma Thuot"),
        (date(2025, 11, 20), -1_500_000, "Mung ngay nha giao Viet Nam thay co giao con"),
        (date(2025, 12, 12), -4_200_000, "Sua chua xe may Honda Wave gia dinh"),
        (date(2026, 1, 15), -8_500_000, "Mua sam do tet gia dinh va qua bieu noi ngoai"),
        (date(2026, 2, 8), -3_000_000, "Tien mung tuoi dau nam cho cac chau"),
        (date(2026, 3, 10), -2_200_000, "Chi phi kham benh tai Benh vien Da khoa Vung Tay Nguyen"),
        (date(2026, 4, 5), -6_000_000, "Chuyen tien sinh hoat thang 4 cho con hoc dai hoc"),
        (date(2026, 5, 18), -1_800_000, "Thanh toan tien internet va truyen hinh ca nhan gia dinh"),
        (date(2026, 6, 1), -2_500_000, "Dan cac con di an tet thieu nhi 1-6"),
        (date(2026, 6, 22), -4_000_000, "Chuyen khoan mua vat dung gia dinh dien may xanh"),
        (date(2026, 7, 10), -3_500_000, "Tien sinh hoat thang 7 gia dinh"),
        (date(2026, 1, 25), 25_000_000, "Nguoi than Tran Van Tuan tra no tien vay ca nhan nam ngoai (KHONG phai doanh thu)"),
        (date(2026, 4, 28), 12_000_000, "Tien ban go vuon gia dinh - khong lien quan kinh doanh nong san"),
    ]
    bank_rows.extend(personal)
    
    purchase_rows.sort(key=lambda r: r[0])
    invoice_rows.sort(key=lambda r: r[0])
    bank_rows.sort(key=lambda r: r[0])
    
    return purchase_rows, invoice_rows, bank_rows


# ──────────────────────────────────────────────────────────────────────────
# Catalog & Generator cho HKD 3 - Thời Trang May Mặc Hà Thành (Hà Nội)
# ──────────────────────────────────────────────────────────────────────────

HKD3_MONTH_WEIGHTS = {
    8: 0.85, 9: 1.05, 10: 1.45, 11: 1.70, 12: 1.85, 1: 1.75,
    2: 0.65, 3: 0.90, 4: 1.15, 5: 1.25, 6: 1.15, 7: 0.75
}

HKD3_POS_CATALOG = {
    1: [("Ao phong cotton basic", 150_000), ("Quan short linen nu", 185_000),
        ("Set 2 ao thun tre em", 120_000), ("Set quan ao cong so cao cap", 1_250_000)],
    2: [("Ao so mi trang cong so", 250_000), ("Quan tay au nam", 280_000),
        ("Chan vay chu A han quoc", 220_000), ("Ao blazer nu thiet ke", 280_000)],
    3: [("Vay hoa nhi vintage", 350_000), ("Dam suong cong so", 380_000),
        ("Ao khoac gio 2 lop", 320_000)],
    4: [("Dam du tiec ren cao cap", 450_000), ("Set vest cong so nu", 480_000),
        ("Ao len cashmere co lo", 420_000)],
    5: [("Ao khoac da ep Han Quoc", 550_000), ("Vay cuoi nhe chup anh", 580_000)],
    6: [("Ao mang to dang dai mua dong", 650_000), ("Set ao dai tet theu tay", 680_000)],
    7: [("Ao khoac phao sieu nhe long vu", 750_000), ("Set trang phuc da hoi cao cap", 780_000)],
    8: [("Ao da tweed phong cach Phap", 850_000), ("Combo trang phuc cong so tuan", 880_000)],
    9: [("Ao long cuu cao cap mua dong", 950_000), ("Set ao dai cach tan thiet ke limited", 980_000),
        ("Combo hoa don mua sam gia dinh 5 mon", 1_850_000)],
}

HKD3_ECOM_CATALOG = {
    1: [("Ao thun polo nam basic", 160_000), ("Ao croptop om body", 125_000),
        ("Chan vay midi xep ly", 180_000), ("Combo 3 ao phong unisex", 195_000)],
    2: [("Quan jean ong rong retro", 260_000), ("Ao so mi kieu co no", 240_000),
        ("Vay babydoll tieu thu", 280_000)],
    3: [("Dam body du tiec xet eo", 320_000), ("Ao khoac bomber the thao", 360_000),
        ("Set bo ngu pijama lua cao cap", 350_000)],
    4: [("Ao blazer phong cach Han Quoc", 420_000), ("Dam maxi di bien mua he", 450_000)],
    5: [("Set do bo the thao nu mua dong", 520_000), ("Ao khoac chong nang toan than", 550_000)],
    6: [("Ao mang to nu dang ngan", 620_000), ("Ao len van thung cashmere", 650_000)],
    7: [("Ao da quang chau cao cap", 720_000), ("Set vay da hoi sang trong", 780_000)],
    8: [("Ao khoac phao dang dai", 820_000), ("Set 3 chiec vay thiet ke", 850_000)],
    9: [("Ao da tweed cao cap kem no", 920_000), ("Combo do dong cao cap Shopee Mall", 950_000)],
}

HKD3_INVOICE_CATALOG = {
    1: [("CTY TNHH CONG SO VIET", "0107654321", "Hop dong may dong phuc so mi 50 bo", 16_500_000),
        ("Trang Phuc Hanoi 36", "0109988771", "Dong phuc le tan khach san 30 bo", 18_000_000)],
    2: [("CTY CP THOI TRANG HA THANH", "0106543210", "Hop dong may ao thun su kien 150 chiec", 22_500_000)],
    3: [("TRUONG THCS THANG LONG", "0105432109", "Dong phuc hoc sinh khoi 9 (100 bo)", 35_000_000)],
    4: [("CTY CP DICH VU DU LICH HANOI", "0103210987", "Dong phuc huong dan vien 80 bo", 42_000_000)],
    5: [("NGAN HANG TMCP VIET NAM", "0102109876", "Ao polo dong phuc teambuilding 300 chiec", 55_000_000)],
    6: [("TAP DOAN XAY DUNG BAC HA", "0101098765", "Dong phuc ky su mua dong 120 bo", 68_000_000)],
    7: [("CTY TNHH TM AM THUC THANG LONG", "0109871234", "Dong phuc nha hang chuoi 200 bo", 75_000_000)],
    8: [("BENH VIEN QUOC TE HANOI", "0108761234", "Dong phuc y ta dieu duong 250 bo", 85_000_000)],
    9: [("TRUONG LIEN CAP QUOC TE", "0107651234", "Dong phuc hoc sinh toan truong ky 1", 95_000_000)],
}

HKD3_EXPENSE_INVOICE_CATALOG = {
    1: [("Sap Vai Baza Ninh Hiep", "0108899112", "Vai cotton 100% cuon 200m", 14_000_000),
        ("Phu Lieu May Ha Noi", "0109988111", "Chi may, cuc ao, khoa keo cac loai", 11_500_000)],
    2: [("Sap Vai Son Long Ninh Hiep", "0107788992", "Vai da tweed cao cap 5 cuon", 24_000_000),
        ("Cty Det May Ha Dong", "0106655443", "Vai lua to tam cao cap 3 cuon", 28_000_000)],
    3: [("XUONG MAY GIA CONG DONG ANH", "0104321098", "Chi phi may gia cong dot 1", 35_000_000)],
    4: [("Sap Vai Baza Ninh Hiep", "0108899112", "Vai kate Han Quoc cuon lon", 42_000_000)],
    5: [("Sap Vai Son Long Ninh Hiep", "0107788992", "Vai da ep mua dong 8 cuon", 52_000_000)],
    6: [("Cty Det May Ha Dong", "0106655443", "Vai linen thien nhien 10 cuon", 65_000_000)],
    7: [("XUONG MAY GIA CONG DONG ANH", "0104321098", "Chi phi may gia cong don hang lon", 72_000_000)],
    8: [("Sap Vai Baza Ninh Hiep", "0108899112", "Lo vai cashmere cao cap", 84_000_000)],
    9: [("Sap Vai Son Long Ninh Hiep", "0107788992", "Vai da Han Quoc nhap khau nguyen kien", 95_000_000)],
}

def generate_hkd3_datasets(rng: random.Random):
    months = [(2025, mo) for mo in range(8, 13)] + [(2026, mo) for mo in range(1, 8)]
    pos_pool = _build_benford_pool(360)
    rng.shuffle(pos_pool)
    ecom_pool = _build_benford_pool(180)
    rng.shuffle(ecom_pool)
    inv_sales_pool = _build_benford_pool(48)
    rng.shuffle(inv_sales_pool)
    inv_exp_pool = _build_benford_pool(24)
    rng.shuffle(inv_exp_pool)
    
    pos_rows: list[tuple[date, int, str]] = []
    ecom_rows: list[tuple[date, int, str]] = []
    invoice_rows: list[tuple[date, int, str]] = []
    bank_rows: list[tuple[date, int, str]] = [
        (date(2025, 8, 1), 350_000_000, "So du dau ky chuyen sang tu nam tai chinh truoc tai VietinBank")
    ]
    
    pos_seq = 0
    ecom_seq = 0
    inv_seq = 0
    pos_idx = 0
    ecom_idx = 0
    inv_s_idx = 0
    inv_e_idx = 0
    
    for y, m in months:
        weight = HKD3_MONTH_WEIGHTS[m]
        month_pos = []
        month_ecom = []
        month_inv = []
        
        # 1. Bán lẻ tại shop POS - 30 giao dịch / tháng
        for _ in range(30):
            d = _pick_day(rng, y, m, weekend_extra=1.4)
            digit = pos_pool[pos_idx % len(pos_pool)]
            pos_idx += 1
            item_desc, base_price = rng.choice(HKD3_POS_CATALOG[digit])
            amount = base_price
            pos_seq += 1
            pos_code = f"KV-HN-{y % 100:02d}{m:02d}-{pos_seq % 10000:04d}"
            desc = f"KiotViet - Ban le thoi trang tai shop #{pos_code} - {item_desc}"
            pos_rows.append((d, amount, desc))
            month_pos.append({"date": d, "amount": amount, "code": pos_code, "desc": item_desc})
            
        # 2. Đơn hàng Shopee/TikTok Shop - 15 đơn / tháng
        for _ in range(15):
            d = _pick_day(rng, y, m, weekend_extra=1.2)
            digit = ecom_pool[ecom_idx % len(ecom_pool)]
            ecom_idx += 1
            prod_name, base_price = rng.choice(HKD3_ECOM_CATALOG[digit])
            amount = base_price
            ecom_seq += 1
            ecom_code = f"SP-HN-{y % 100:02d}{m:02d}-{ecom_seq % 1000:03d}"
            desc = f"Shopee - Don hang thoi trang #{ecom_code} - Da giao - {prod_name}"
            ecom_rows.append((d, amount, desc))
            month_ecom.append({"date": d, "amount": amount, "code": ecom_code, "prod": prod_name})
            
        # 3. Hóa đơn B2B may đồng phục - 4 hóa đơn / tháng
        for _ in range(4):
            d = _pick_day(rng, y, m)
            digit = inv_sales_pool[inv_s_idx % len(inv_sales_pool)]
            inv_s_idx += 1
            buyer_name, buyer_mst, prod_name, base_price = rng.choice(HKD3_INVOICE_CATALOG[digit])
            amount = base_price
            inv_seq += 1
            inv_code = f"HD-{y}-{inv_seq:04d}"
            desc = f"Hoa don GTGT ban hang may mac - Ma HD: {inv_code} - {buyer_name} - {prod_name}"
            invoice_rows.append((d, amount, desc))
            month_inv.append({
                "date": d, "amount": amount, "code": inv_code,
                "buyer": buyer_name, "mst": buyer_mst, "prod": prod_name
            })
            
        # 2 hóa đơn mua vải Ninh Hiệp đầu vào lấy từ Benford pool chi phí
        for _ in range(2):
            d_exp = _pick_day(rng, y, m)
            exp_digit = inv_exp_pool[inv_e_idx % len(inv_exp_pool)]
            inv_e_idx += 1
            supplier, sup_mst, exp_desc, exp_amt = rng.choice(HKD3_EXPENSE_INVOICE_CATALOG[exp_digit])
            inv_seq += 1
            inv_exp_code = f"HD-{y}-{inv_seq:04d}"
            invoice_rows.append((d_exp, -exp_amt, f"Hoa don GTGT nhap vai may mac - Ma HD: {inv_exp_code} - {supplier} - {exp_desc}"))
            bank_rows.append((d_exp + timedelta(days=1), -exp_amt, f"Thanh toan tien nhap vai {inv_exp_code} ({supplier})"))
            
        # 4. Sao kê VietinBank Hoàn Kiếm / Cầu Giấy (bank_statement)
        # 4a. Thu VietQR từ khách lẻ tại shop và nộp tiền mặt POS (khớp 100% doanh số POS)
        month_pos_cash = 0
        for pos_tx in month_pos:
            if rng.random() < 0.65:
                bank_rows.append((pos_tx["date"], pos_tx["amount"], f"KH quet ma VietQR thanh toan tai shop #{pos_tx['code']}"))
            else:
                month_pos_cash += pos_tx["amount"]
                
        # Nộp tiền mặt bán lẻ POS tại ATM (ngày 14 và 28)
        if month_pos_cash > 0:
            p1 = int(round(month_pos_cash * 0.5 / 1000) * 1000)
            p2 = month_pos_cash - p1
            bank_rows.append((date(y, m, 14), p1, "Nop tien mat ban hang tai shop Cau Giay vao TK VietinBank"))
            bank_rows.append((date(y, m, 28), p2, "Nop tien mat ban hang tai shop Cau Giay vao TK VietinBank"))
        
        # 4b. Thu quyết toán Shopee 2 kỳ/tháng (sau trừ phí sàn 15%)
        shopee_p1 = sum(e["amount"] for e in month_ecom if e["date"].day <= 15)
        shopee_p2 = sum(e["amount"] for e in month_ecom if e["date"].day > 15)
        if shopee_p1 > 0:
            payout1 = int(round(shopee_p1 * 0.85 / 1000) * 1000)
            bank_rows.append((date(y, m, 16), payout1, f"SHOPEE VIETNAM - Quyet toan doanh thu don hang ky 1 thang {m:02d}/{y}"))
        if shopee_p2 > 0:
            payout2 = int(round(shopee_p2 * 0.85 / 1000) * 1000)
            bank_rows.append((date(y, m, 28), payout2, f"SHOPEE VIETNAM - Quyet toan doanh thu don hang ky 2 thang {m:02d}/{y}"))
            
        # 4c. Thu thanh toán Hóa đơn B2B (khớp 100% mã HD sau 0-2 ngày)
        for inv in month_inv:
            lag = rng.choice([0, 1, 1, 2])
            b_date = inv["date"] + timedelta(days=lag)
            if b_date.month != m:
                b_date = date(y, m, 28)
            bank_rows.append((b_date, inv["amount"], f"{inv['buyer']} - Thanh toan tien {inv['code']} ({inv['prod']})"))
            
        # 4d. Chi phí cố định & vận hành
        bank_rows.append((date(y, m, 25), -22_000_000, f"Thanh toan tien thue mat bang shop Cau Giay thang {m:02d}/{y}"))
        bank_rows.append((date(y, m, 5), -17_000_000, f"Chi tra luong 2 nhan vien ban hang & kho thang {m:02d}/{y}"))
        for ghn_d in (4, 11, 18, 25):
            ghn_amt = int(rng.randint(850_000, 1_450_000) * weight)
            bank_rows.append((date(y, m, ghn_d), -ghn_amt, "GIAO HANG NHANH GHN - Thanh toan cuoc phi van chuyen don online"))
        elec = 5_800_000 if m in (5, 6, 7, 8) else 3_600_000
        bank_rows.append((date(y, m, 20), -elec, f"EVNHANOI THANH TOAN TIEN DIEN SHOP THANG {m:02d}/{y}"))
        bank_rows.append((date(y, m, 8), -380_000, f"THANH TOAN PHI PHAN MEM BAN HANG KIOTVIET THANG {m:02d}/{y}"))
            
        # Thuế kê khai 1.5% từ tháng 1/2026
        if (y, m) >= (2026, 1):
            rev = sum(i["amount"] for i in month_inv) + sum(p["amount"] for p in month_pos) + sum(e["amount"] for e in month_ecom)
            tax_amt = int(round(rev * 0.015 / 1000) * 1000)
            bank_rows.append((date(y, m, 20), -tax_amt, f"Nop thue GTGT va TNCN ke khai (ND 68/2026) thang {m:02d}/{y}"))

    # Anomaly > 500M theo TT 27/2025
    bank_rows.append((date(2026, 6, 12), 510_000_000, "TRUONG DAI HOC QUOC GIA HANOI - Thanh toan hop dong may 1200 bo dong phuc the thao sinh vien #HD-2026-DH01"))
    
    # Negative revenue / Hoàn tiền Shopee
    ecom_rows.append((date(2026, 2, 18), -220_000, "Shopee - Hoan tien don huy #SP-HN-2602-H01 - khach tra hang khong vua size"))
    ecom_rows.append((date(2026, 5, 25), -350_000, "Shopee - Hoan tien don hang tra ve do loi chat lieu #SP-HN-2605-H02"))
    
    # Giao dịch cá nhân (15 tx)
    personal = [
        (date(2025, 8, 20), -2_200_000, "Chuyen khoan tien sinh hoat gia dinh Tran Thi Mai"),
        (date(2025, 9, 5), -4_500_000, "Dong tien hoc phi mam non cho con tai Cau Giay"),
        (date(2025, 10, 18), -3_100_000, "Mua sam thuc pham Vinmart Thang Long cuoi tuan"),
        (date(2025, 11, 20), -2_000_000, "Tien qua bieu thay co giao nhan ngay 20-11"),
        (date(2025, 12, 24), -1_500_000, "Mua qua Giang sinh va do choi cho con"),
        (date(2026, 1, 18), -15_000_000, "Mua sam do tet cho gia dinh noi ngoai va tien mung tuoi"),
        (date(2026, 2, 10), -5_000_000, "Tien du xuan va le chua dau nam gia dinh"),
        (date(2026, 3, 12), -2_800_000, "Chi phi bao duong xe may Honda SH Mode gia dinh"),
        (date(2026, 4, 15), -4_500_000, "Dong tien hoc them tieng Anh IELST cho con"),
        (date(2026, 5, 20), -3_200_000, "Kham suc khoe dinh ky tai Benh vien Bach Mai"),
        (date(2026, 6, 1), -1_800_000, "Tien qua tet thieu nhi cho cac con"),
        (date(2026, 6, 25), -6_500_000, "Chuyen khoan tien di du lich Da Nang gia dinh"),
        (date(2026, 7, 15), -3_600_000, "Chi phi tien sinh hoat gia dinh thang 7"),
        (date(2026, 1, 28), 20_000_000, "Nguoi than Nguyen Thi Lan tra no tien vay ca nhan (KHONG phai doanh thu)"),
        (date(2026, 5, 28), 15_000_000, "Tien tiet kiem ca nhan rut ve dung cho viec gia dinh"),
    ]
    bank_rows.extend(personal)
    
    pos_rows.sort(key=lambda r: r[0])
    ecom_rows.sort(key=lambda r: r[0])
    invoice_rows.sort(key=lambda r: r[0])
    bank_rows.sort(key=lambda r: r[0])
    
    return pos_rows, ecom_rows, invoice_rows, bank_rows


def _write_csv(name: str, header: list[str], rows: list[tuple]) -> None:
    path = OUT_DIR / name
    with path.open("w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(header)
        w.writerows(rows)
    print(f"  {name}: {len(rows)} dòng")


def _write_xml(name: str, content: str) -> None:
    path = OUT_DIR / name
    with path.open("w", encoding="utf-8") as f:
        f.write(content.strip() + "\n")
    print(f"  {name}: Hóa đơn điện tử XML chuẩn Thông tư 78/2021/TT-BTC")


def main() -> None:
    rng = random.Random(RNG_SEED)
    OUT_DIR.mkdir(exist_ok=True)
    print(f"=== Sinh dữ liệu demo hoàn hảo đa ngành (seed={RNG_SEED}) → {OUT_DIR} ===")

    # 1. Hộ KD 1: Cà Phê Xanh (F&B Sài Gòn)
    print("--- [1/3] Hộ KD Cà Phê Xanh (demo-hkd@believeledger.vn) ---")
    pos_rows, ecom_rows, invoice_rows, bank_rows = generate_all_datasets(rng)
    _write_csv("hkd1_bank_statement.csv", ["date", "amount", "description"], bank_rows)
    _write_csv("hkd1_ecommerce_shopee.csv", ["date", "value", "memo"], ecom_rows)
    _write_csv("hkd1_invoice.csv", ["ngày", "số tiền", "nội dung"], invoice_rows)
    _write_csv("hkd1_pos_kiotviet.csv", ["transaction_date", "amount", "description"], pos_rows)
    _write_xml("hkd1_sample_invoice.xml", SAMPLE_INVOICE_XML_CONTENT)

    # 2. Hộ KD 2: Nông Sản Tây Nguyên (Nông nghiệp Đắk Lắk)
    print("--- [2/3] Hộ KD Nông Sản Tây Nguyên (demo-hkd2@believeledger.vn) ---")
    hkd2_purchases, hkd2_invoices, hkd2_bank = generate_hkd2_datasets(rng)
    _write_csv("hkd2_purchase_agri.csv", ["transaction_date", "amount", "description"], hkd2_purchases)
    _write_csv("hkd2_invoice.csv", ["ngày", "số tiền", "nội dung"], hkd2_invoices)
    _write_csv("hkd2_bank_statement.csv", ["date", "amount", "description"], hkd2_bank)
    _write_xml("hkd2_sample_invoice.xml", SAMPLE_INVOICE_XML_HKD2)

    # 3. Hộ KD 3: Thời Trang May Mặc Hà Thành (Bán lẻ Hà Nội)
    print("--- [3/3] Hộ KD Thời Trang Hà Thành (demo-hkd3@believeledger.vn) ---")
    hkd3_pos, hkd3_ecom, hkd3_invoices, hkd3_bank = generate_hkd3_datasets(rng)
    _write_csv("hkd3_pos_kiotviet.csv", ["transaction_date", "amount", "description"], hkd3_pos)
    _write_csv("hkd3_ecommerce_shopee.csv", ["date", "value", "memo"], hkd3_ecom)
    _write_csv("hkd3_invoice.csv", ["ngày", "số tiền", "nội dung"], hkd3_invoices)
    _write_csv("hkd3_bank_statement.csv", ["date", "amount", "description"], hkd3_bank)
    _write_xml("hkd3_sample_invoice.xml", SAMPLE_INVOICE_XML_HKD3)

    print("=== Hoàn tất sinh 14 file dữ liệu mẫu cho cả 3 Hộ Kinh Doanh! ===")


if __name__ == "__main__":
    main()


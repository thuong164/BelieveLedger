INDUSTRY_TAX_RATES: dict[str, dict] = {
    "phan_phoi_cung_cap_hang_hoa": {
        "label": "Phân phối, cung cấp hàng hóa",
        "gtgt": 1.0,
        "tncn": 0.5,
    },
    "dich_vu_xay_dung": {
        "label": "Dịch vụ, xây dựng không bao thầu nguyên vật liệu, lưu trú",
        "gtgt": 5.0,
        "tncn": 2.0,
    },
    "san_xuat_van_tai_xay_dung": {
        "label": "Sản xuất, vận tải, dịch vụ có gắn với hàng hóa, ăn uống F&B",
        "gtgt": 3.0,
        "tncn": 1.5,
    },
    "hoat_dong_kinh_doanh_khac": {
        "label": "Hoạt động kinh doanh khác",
        "gtgt": 2.0,
        "tncn": 1.0,
    },
}

INDUSTRY_GROUP_ALIASES: dict[str, str] = {
    "distribution": "phan_phoi_cung_cap_hang_hoa",
    "services_lodging": "dich_vu_xay_dung",
    "services": "dich_vu_xay_dung",
    "services_fb": "san_xuat_van_tai_xay_dung",  # F&B chịu thuế 4.5% theo Thông tư 40/2021/TT-BTC
    "manufacturing_transport_fb": "san_xuat_van_tai_xay_dung",
    "manufacturing_transport": "san_xuat_van_tai_xay_dung",
    "fb": "san_xuat_van_tai_xay_dung",
    "other": "hoat_dong_kinh_doanh_khac",
}

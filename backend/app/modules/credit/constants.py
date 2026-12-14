# Mức sinh hoạt gia đình tối thiểu theo 4 vùng kinh tế (Nghị định 293/2025/NĐ-CP thay thế NĐ 74/2024/NĐ-CP)
MINIMUM_LIVING_ALLOWANCE_BY_REGION: dict[int, float] = {
    1: 5_500_000.0,  # Vùng I (TP.HCM, Hà Nội, Hải Phòng, Cần Thơ...)
    2: 4_800_000.0,  # Vùng II (Đà Nẵng, Nha Trang, Cần Thơ ngoại thành,...)
    3: 4_200_000.0,  # Vùng III (thành phố trực thuộc tỉnh, các huyện...)
    4: 3_800_000.0,  # Vùng IV (các vùng còn lại)
}
DEFAULT_LIVING_ALLOWANCE: float = 5_500_000.0  # Mặc định Vùng I

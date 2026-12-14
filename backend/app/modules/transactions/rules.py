"""Rule-based transaction categories - no ML dependencies (safe for seed startup)."""

CATEGORIES = ["revenue", "expense", "loan", "tax", "transfer"]

RULE_KEYWORDS: list[tuple[list[str], str]] = [
    (
        [
            "lương", "luong", "salary", "thu nhập", "thu nhap", "doanh thu",
            "ban hang", "bán hàng", "thanh toan don", "thanh toán đơn",
            "tien ve", "tiền về", "khach ck", "khách ck", "doanh so", "doanh số",
            "ban le", "bán lẻ", "dat coc", "tiền cọc",
            "hoa don gtgt ban", "hoa don ban hang",
        ],
        "revenue",
    ),
    (
        [
            "tiền điện", "tien dien", "tiền nước", "tien nuoc", "mua hàng", "mua hang",
            "chi phí", "chi phi", "nhập hàng", "nhap hang", "vat tu", "vật tư",
            "thuê nhà", "thue nha", "mặt bằng", "mat bang", "xăng", "xang", "internet",
            "nguyen lieu", "nguyên liệu", "hoa don gtgt mua", "hoa don mua hang", "hoa don mua",
            "van phong pham", "văn phòng phẩm",
        ],
        "expense",
    ),
    (
        [
            "thuế", "thue", "tax", "nộp thuế", "nop thue", "thue gtgt", "thue tncn", "thue tndn", "môn bài", "mon bai",
            "kho bạc", "kho bac", "hải quan", "hai quan", "lệ phí", "le phi", "tiền thuế", "tien thue",
        ],
        "tax",
    ),
    (
        [
            "vay", "loan", "trả nợ", "tra no", "lãi suất", "lai suat", "lai vay",
            "tín dụng", "tin dung", "giải ngân", "giai ngan", "gốc vay", "goc vay",
            "tat toan", "tất toán",
        ],
        "loan",
    ),
    (
        [
            "chuyển khoản", "chuyen khoan", "transfer", "ck nội bộ", "ck noi bo",
            "rút tiền", "rut tien", "nạp tiền", "nap tien", "momo", "zalopay", "atm",
        ],
        "transfer",
    ),
]

from datetime import timedelta, timezone

VN_TZ = timezone(timedelta(hours=7), name="ICT")

TOTAL_RECOGNIZED_SOURCE_CHANNELS = 4

REASON_CODES_CATALOG: dict[str, dict] = {
    # Positive Reasons (PR)
    "PR-01": {"pillar": "liquidity", "title": "Dòng tiền thuần dương bền vững trong kỳ quan sát", "severity": 8, "type": "positive"},
    "PR-02": {"pillar": "revenue_stability", "title": "Doanh thu ổn định cao qua các tháng (CV < 0.25)", "severity": 7, "type": "positive"},
    "PR-03": {"pillar": "efficiency", "title": "Biên chi phí an toàn (< 75% doanh thu)", "severity": 5, "type": "positive"},
    "PR-04": {"pillar": "data_quality", "title": "Nguồn dữ liệu đối soát Bank API / Hóa đơn điện tử >= 70%", "severity": 10, "type": "positive"},
    "PR-05": {"pillar": "financial_discipline", "title": "Kỷ luật tài chính tốt, không có giao dịch bất thường", "severity": 5, "type": "positive"},
    "PR-06": {"pillar": "liquidity", "title": "Dòng tiền tự do FCFDS dương vững chắc sau khi khấu trừ chi phí sinh hoạt tối thiểu", "severity": 9, "type": "positive"},

    # Adverse Reasons (AR)
    "AR-01": {"pillar": "liquidity", "title": "Dòng tiền thuần thâm hụt kéo dài > 2 tháng", "advice": "Cần cắt giảm chi phí biến đổi và đẩy nhanh thu hồi công nợ", "severity": 12, "type": "adverse"},
    "AR-02": {"pillar": "revenue_stability", "title": "Doanh thu biến động mạnh giữa các tháng (CV > 0.40 hoặc điểm ổn định < 50)", "advice": "Cần xây dựng quỹ dự phòng tiền mặt tối thiểu bằng 2 tháng chi phí", "severity": 10, "type": "adverse"},
    "AR-03": {"pillar": "efficiency", "title": "Chi phí vận hành chiếm tỷ trọng quá lớn (> 85% doanh thu)", "advice": "Rà soát lại giá vốn hàng bán và đàm phán lại với nhà cung cấp", "severity": 8, "type": "adverse"},
    "AR-04": {"pillar": "liquidity", "title": "Đệm tiền mặt vận hành mỏng (< 1.0 tháng chi phí)", "advice": "Hạn chế rút vốn cá nhân, duy trì số dư tiền mặt khả dụng", "severity": 10, "type": "adverse"},
    "AR-05": {"pillar": "data_quality", "title": "Toàn bộ dữ liệu từ nguồn sao kê tự tải (Tier 3)", "advice": "Kết nối Open API Ngân hàng hoặc Hóa đơn điện tử để nâng bậc tin cậy", "severity": 15, "type": "adverse"},
    "AR-06": {"pillar": "financial_discipline", "title": "Phát hiện giao dịch bất thường vượt ngưỡng biến động", "advice": "Rà soát lại các giao dịch lớn đột biến hoặc tách dòng tiền cá nhân", "severity": 8, "type": "adverse"},
    "AR-07": {"pillar": "liquidity", "title": "Chốt an toàn kích hoạt: Dòng tiền ròng thâm hụt hoặc không đủ chi trả sinh hoạt gia đình", "advice": "Cơ cấu lại chi phí kinh doanh hoặc gia tăng doanh thu trước khi tiếp cận vốn tín dụng", "severity": 15, "type": "adverse"},

    # Legacy aliases (R1..R5) for backward compatibility
    "R1": {"pillar": "revenue_stability", "title": "Doanh thu ổn định qua các kỳ", "severity": 7, "type": "positive"},
    "R2": {"pillar": "liquidity", "title": "Khả năng thanh khoản tốt, dòng tiền ròng dương", "severity": 8, "type": "positive"},
    "R3": {"pillar": "efficiency", "title": "Tỷ suất chi phí kiểm soát trong giới hạn an toàn", "severity": 5, "type": "positive"},
    "R4": {"pillar": "financial_discipline", "title": "Kỷ luật tài chính tốt, không phát hiện giao dịch bất thường", "severity": 5, "type": "positive"},
    "R5": {"pillar": "data_quality", "title": "Dữ liệu đa nguồn đã được xác thực", "severity": 10, "type": "positive"},
}


def _build_reason_details(codes: list[str]) -> list[dict]:
    details = []
    for c in codes:
        meta = REASON_CODES_CATALOG.get(c, {"pillar": "general", "title": c, "severity": 5, "type": "positive"})
        details.append({
            "code": c,
            "title": meta.get("title", c),
            "advice": meta.get("advice"),
            "severity": meta.get("severity", 5),
            "type": meta.get("type", "positive"),
        })
    details.sort(key=lambda x: x["severity"], reverse=True)
    return details

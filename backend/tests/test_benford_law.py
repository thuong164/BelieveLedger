import pytest
from app.modules.transactions.service import check_benford_law


def test_benford_law_normal_distribution():
    # Construct a dataset closely conforming to Benford's Law (N = 100)
    # Digits 1..9 frequencies: 30, 18, 12, 10, 8, 7, 6, 5, 4
    amounts = (
        [100_000 + i * 1234 for i in range(30)]
        + [200_000 + i * 2345 for i in range(18)]
        + [300_000 + i * 3456 for i in range(12)]
        + [400_000 + i * 4567 for i in range(10)]
        + [500_000 + i * 5678 for i in range(8)]
        + [600_000 + i * 6789 for i in range(7)]
        + [700_000 + i * 7890 for i in range(6)]
        + [800_000 + i * 8901 for i in range(5)]
        + [900_000 + i * 9012 for i in range(4)]
    )

    result = check_benford_law(amounts)
    assert result["sample_size"] == 100
    assert result["mad"] <= 0.025
    assert result["is_anomaly"] is False
    assert result["conformity"] in ("close", "acceptable")
    assert result["flag"] is None


def test_benford_law_fabricated_synthetic_series():
    # Fabricated / Collusion scenario: uniform synthetic amounts all starting with 8 or 9
    amounts = [888_000.0] * 20 + [999_000.0] * 20 + [777_000.0] * 15

    result = check_benford_law(amounts)
    assert result["sample_size"] == 55
    assert result["mad"] > 0.025
    assert result["is_anomaly"] is True
    assert result["conformity"] == "non_conformity"
    assert result["flag"] == "BENFORD_NON_CONFORMITY_ANOMALY"


def test_benford_law_insufficient_sample():
    # Sample < 15 transactions
    amounts = [100_000.0, 250_000.0, 500_000.0]
    result = check_benford_law(amounts)
    assert result["sample_size"] == 3
    assert result["conformity"] == "insufficient_data"
    assert result["is_anomaly"] is False

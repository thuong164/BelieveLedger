"""Domain Test Suite: CORS Security Hardening and Origin Whitelisting."""

import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_cors_allowed_production_origin(client: AsyncClient):
    """Origin production chính thức nhận được Access-Control-Allow-Origin và credentials."""
    headers = {
        "Origin": "https://believeledger-demo.vercel.app",
        "Access-Control-Request-Method": "POST",
        "Access-Control-Request-Headers": "Authorization,Content-Type",
    }
    res = await client.options("/api/v1/health", headers=headers)
    assert res.status_code == 200
    assert res.headers.get("access-control-allow-origin") == "https://believeledger-demo.vercel.app"
    assert res.headers.get("access-control-allow-credentials") == "true"


@pytest.mark.asyncio
async def test_cors_allowed_localhost_regex(client: AsyncClient):
    """Origin localhost/127.0.0.1 trên các port dev động được match bởi allow_origin_regex."""
    for origin in ["http://localhost:5173", "http://localhost:3000", "http://127.0.0.1:8080"]:
        headers = {
            "Origin": origin,
            "Access-Control-Request-Method": "GET",
        }
        res = await client.options("/api/v1/health", headers=headers)
        assert res.status_code == 200
        assert res.headers.get("access-control-allow-origin") == origin


@pytest.mark.asyncio
async def test_cors_rejects_subdomain_squatting(client: AsyncClient):
    """Chặn đứng kẻ tấn công tạo Vercel subdomain giả mạo (subdomain squatting)."""
    malicious_origins = [
        "https://believeledger-attacker.vercel.app",
        "https://frontend-three-snowy-51-phishing.vercel.app",
        "https://believeledger.evil.com",
        "https://not-believeledger.vercel.app",
        "https://evil-attacker.com",
    ]
    for origin in malicious_origins:
        headers = {
            "Origin": origin,
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "Authorization,Content-Type",
        }
        res = await client.options("/api/v1/health", headers=headers)
        # Khi origin không được phép, FastAPI CORSMiddleware không trả về Access-Control-Allow-Origin
        assert "access-control-allow-origin" not in res.headers, f"Lỗ hổng: {origin} được cấp CORS allow origin!"


@pytest.mark.asyncio
async def test_cors_get_request_headers(client: AsyncClient):
    """Kiểm tra request GET thực tế phản hồi đúng header CORS cho origin hợp lệ."""
    # Origin hợp lệ
    res_valid = await client.get("/api/v1/health", headers={"Origin": "https://frontend-three-snowy-51.vercel.app"})
    assert res_valid.status_code == 200
    assert res_valid.headers.get("access-control-allow-origin") == "https://frontend-three-snowy-51.vercel.app"

    # Origin giả mạo
    res_invalid = await client.get("/api/v1/health", headers={"Origin": "https://believeledger-phishing.vercel.app"})
    assert res_invalid.status_code == 200
    assert "access-control-allow-origin" not in res_invalid.headers


def test_cors_origin_list_delimiters():
    """cors_origin_list hỗ trợ parse dấu phẩy, dấu chấm phẩy, khoảng trắng hoặc xuống dòng."""
    from app.core.config import Settings

    # Test space delimited (dùng cho Cloud Run env vars tránh xung đột delimiter)
    s_space = Settings(cors_origins="https://a.vercel.app https://b.vercel.app   https://c.vercel.app")
    assert s_space.cors_origin_list == ["https://a.vercel.app", "https://b.vercel.app", "https://c.vercel.app"]

    # Test comma delimited
    s_comma = Settings(cors_origins="https://a.vercel.app, https://b.vercel.app,https://c.vercel.app")
    assert s_comma.cors_origin_list == ["https://a.vercel.app", "https://b.vercel.app", "https://c.vercel.app"]

    # Test mixed delimiters
    s_mixed = Settings(cors_origins="https://a.vercel.app; https://b.vercel.app, https://c.vercel.app\nhttps://d.vercel.app")
    assert s_mixed.cors_origin_list == ["https://a.vercel.app", "https://b.vercel.app", "https://c.vercel.app", "https://d.vercel.app"]


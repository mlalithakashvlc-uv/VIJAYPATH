import pytest
from httpx import AsyncClient, ASGITransport
from backend.app.main import app
from backend.app.config import settings

@pytest.mark.asyncio
async def test_admin_login_success():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        res = await ac.post("/api/auth/login", json={"username": "admin"})
        assert res.status_code == 200
        data = res.json()
        assert "access_token" in data
        assert data["role"] == "admin"
        assert data["username"] == "admin"

@pytest.mark.asyncio
async def test_invalid_login_rejected():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        res = await ac.post("/api/auth/login", json={"username": "NONEXISTENT_ID"})
        assert res.status_code == 401

@pytest.mark.asyncio
async def test_all_four_aspirants_can_login_independently():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        expected = [
            ("IAS001", "JYOSHNA"),
            ("IAS002", "AKASH"),
            ("IAS003", "ISHAA"),
            ("IAS004", "SAMYUKTHA"),
        ]
        for roll_id, full_name in expected:
            res = await ac.post("/api/auth/login", json={"username": roll_id})
            assert res.status_code == 200, f"Aspirant {roll_id} failed to log in"
            data = res.json()
            assert data["role"] == "participant"
            assert data["username"] == roll_id
            assert data["full_name"] == full_name

@pytest.mark.asyncio
async def test_aspirant_cannot_access_admin_endpoints():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        res = await ac.post("/api/auth/login", json={"username": "IAS001"})
        token = res.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        admin_res = await ac.get("/api/auth/participants", headers=headers)
        assert admin_res.status_code == 403

        rename_forbidden = await ac.put(
            "/api/auth/participants/IAS002",
            json={"full_name": "Unauthorized Name"},
            headers=headers,
        )
        assert rename_forbidden.status_code == 403


@pytest.mark.asyncio
async def test_rename_aspirant_by_admin_and_self():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        admin_login = await ac.post("/api/auth/login", json={"username": "admin"})
        admin_headers = {"Authorization": f"Bearer {admin_login.json()['access_token']}"}

        orig_res = await ac.get("/api/auth/participants", headers=admin_headers)
        assert orig_res.status_code == 200
        orig_name = next(p["full_name"] for p in orig_res.json() if p["username"] == "IAS001")

        try:
            upd_res = await ac.put(
                "/api/auth/participants/IAS001",
                json={"full_name": "JYOSHNA R."},
                headers=admin_headers,
            )
            assert upd_res.status_code == 200
            assert upd_res.json()["full_name"] == "JYOSHNA R."

            dir_res = await ac.get("/api/auth/participant-directory")
            assert dir_res.status_code == 200
            a1_entry = next(x for x in dir_res.json() if x["username"] == "IAS001")
            assert a1_entry["full_name"] == "JYOSHNA R."

            a1_login = await ac.post("/api/auth/login", json={"username": "IAS001"})
            a1_headers = {"Authorization": f"Bearer {a1_login.json()['access_token']}"}
            self_res = await ac.put(
                "/api/auth/me",
                json={"full_name": "JYOSHNA IAS"},
                headers=a1_headers,
            )
            assert self_res.status_code == 200
            assert self_res.json()["full_name"] == "JYOSHNA IAS"
        finally:
            await ac.put(
                "/api/auth/participants/IAS001",
                json={"full_name": orig_name},
                headers=admin_headers,
            )


@pytest.mark.asyncio
async def test_admin_can_update_aspirant_id_and_name():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        admin_login = await ac.post("/api/auth/login", json={"username": "admin"})
        admin_headers = {"Authorization": f"Bearer {admin_login.json()['access_token']}"}

        orig_res = await ac.get("/api/auth/participants", headers=admin_headers)
        assert orig_res.status_code == 200
        orig_name = next(p["full_name"] for p in orig_res.json() if p["username"] == "IAS004")

        try:
            # Duplicate ID conflict check
            conflict_res = await ac.put(
                "/api/auth/participants/IAS004",
                json={"username": "IAS002"},
                headers=admin_headers,
            )
            assert conflict_res.status_code == 409

            upd_res = await ac.put(
                "/api/auth/participants/IAS004",
                json={"username": "UPSC_004", "full_name": "SAMYUKTHA REDDY"},
                headers=admin_headers,
            )
            assert upd_res.status_code == 200
            body = upd_res.json()
            assert body["username"] == "UPSC_004"
            assert body["full_name"] == "SAMYUKTHA REDDY"

            old_login = await ac.post("/api/auth/login", json={"username": "IAS004"})
            assert old_login.status_code == 401

            new_login = await ac.post("/api/auth/login", json={"username": "UPSC_004"})
            assert new_login.status_code == 200
            assert new_login.json()["username"] == "UPSC_004"
            assert new_login.json()["full_name"] == "SAMYUKTHA REDDY"
        finally:
            await ac.put(
                "/api/auth/participants/UPSC_004",
                json={"username": "IAS004", "full_name": orig_name},
                headers=admin_headers,
            )

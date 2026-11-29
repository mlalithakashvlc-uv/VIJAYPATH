import pytest
import pytest_asyncio
from httpx import AsyncClient, ASGITransport
from backend.app.main import app
from backend.app.config import settings

@pytest.mark.asyncio
async def test_admin_login_success():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        res = await ac.post("/api/auth/login", json={
            "username": "admin",
            "password": "AdminPass@2026"
        })
        assert res.status_code == 200
        data = res.json()
        assert "access_token" in data
        assert data["role"] == "admin"
        assert data["username"] == "admin"

@pytest.mark.asyncio
async def test_invalid_login_rejected():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        res = await ac.post("/api/auth/login", json={
            "username": "admin",
            "password": "WrongPassword123"
        })
        assert res.status_code == 401

@pytest.mark.asyncio
async def test_all_four_participants_can_login_independently():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        for p in settings.PARTICIPANTS:
            res = await ac.post("/api/auth/login", json={
                "username": p["id"],
                "password": p["default_pw"]
            })
            assert res.status_code == 200, f"Participant {p['id']} failed to log in"
            data = res.json()
            assert data["role"] == "participant"
            assert data["username"] == p["id"]

@pytest.mark.asyncio
async def test_participant_cannot_access_admin_endpoints():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        # Login as P001
        res = await ac.post("/api/auth/login", json={
            "username": "P001",
            "password": "Pass@P001"
        })
        token = res.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        # Attempt to access admin participants list
        admin_res = await ac.get("/api/auth/participants", headers=headers)
        assert admin_res.status_code == 403

        # Attempt to rename another participant as non-admin
        rename_forbidden = await ac.put(
            "/api/auth/participants/P002",
            json={"full_name": "Unauthorized Name"},
            headers=headers,
        )
        assert rename_forbidden.status_code == 403


@pytest.mark.asyncio
async def test_rename_participant_by_admin_and_self():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        admin_login = await ac.post("/api/auth/login", json={
            "username": "admin",
            "password": "AdminPass@2026"
        })
        admin_headers = {"Authorization": f"Bearer {admin_login.json()['access_token']}"}

        # Fetch original name so we restore it at end
        orig_res = await ac.get("/api/auth/participants", headers=admin_headers)
        assert orig_res.status_code == 200
        orig_name = next(p["full_name"] for p in orig_res.json() if p["username"] == "P001")

        try:
            # Admin renames P001
            upd_res = await ac.put(
                "/api/auth/participants/P001",
                json={"full_name": "Aarav Sharma"},
                headers=admin_headers,
            )
            assert upd_res.status_code == 200
            assert upd_res.json()["full_name"] == "Aarav Sharma"

            # Public directory reflects updated name
            dir_res = await ac.get("/api/auth/participant-directory")
            assert dir_res.status_code == 200
            p1_entry = next(x for x in dir_res.json() if x["username"] == "P001")
            assert p1_entry["full_name"] == "Aarav Sharma"

            # Participant self-updates own name
            p1_login = await ac.post("/api/auth/login", json={
                "username": "P001",
                "password": "Pass@P001"
            })
            p1_headers = {"Authorization": f"Bearer {p1_login.json()['access_token']}"}
            self_res = await ac.put(
                "/api/auth/me",
                json={"full_name": "Aarav S. IAS"},
                headers=p1_headers,
            )
            assert self_res.status_code == 200
            assert self_res.json()["full_name"] == "Aarav S. IAS"
        finally:
            await ac.put(
                "/api/auth/participants/P001",
                json={"full_name": orig_name},
                headers=admin_headers,
            )


@pytest.mark.asyncio
async def test_admin_can_update_participant_id_name_and_password():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        admin_login = await ac.post("/api/auth/login", json={
            "username": "admin",
            "password": "AdminPass@2026"
        })
        admin_headers = {"Authorization": f"Bearer {admin_login.json()['access_token']}"}

        orig_res = await ac.get("/api/auth/participants", headers=admin_headers)
        assert orig_res.status_code == 200
        orig_name = next(p["full_name"] for p in orig_res.json() if p["username"] == "P004")

        try:
            # Duplicate ID conflict check (cannot rename P004 to P002)
            conflict_res = await ac.put(
                "/api/auth/participants/P004",
                json={"username": "P002"},
                headers=admin_headers,
            )
            assert conflict_res.status_code == 409

            # Update ID, Name, and Password together
            upd_res = await ac.put(
                "/api/auth/participants/P004",
                json={
                    "username": "IAS_004",
                    "full_name": "Meera Iyer",
                    "new_password": "CustomPass@2026",
                },
                headers=admin_headers,
            )
            assert upd_res.status_code == 200
            body = upd_res.json()
            assert body["username"] == "IAS_004"
            assert body["full_name"] == "Meera Iyer"

            # Old ID/password should fail login
            old_login = await ac.post("/api/auth/login", json={
                "username": "P004",
                "password": "Pass@P004"
            })
            assert old_login.status_code == 401

            # New ID and new password should succeed
            new_login = await ac.post("/api/auth/login", json={
                "username": "IAS_004",
                "password": "CustomPass@2026"
            })
            assert new_login.status_code == 200
            assert new_login.json()["username"] == "IAS_004"
            assert new_login.json()["full_name"] == "Meera Iyer"
        finally:
            await ac.put(
                "/api/auth/participants/IAS_004",
                json={
                    "username": "P004",
                    "full_name": orig_name,
                    "new_password": "Pass@P004",
                },
                headers=admin_headers,
            )


@pytest.mark.asyncio
async def test_forgot_password_otp_verification_flow():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        try:
            # Role mismatch must be rejected
            role_err = await ac.post("/api/auth/forgot-password/request-otp", json={
                "username": "P002",
                "role": "admin",
            })
            assert role_err.status_code == 403

            # Step 1: Request OTP for P002
            req_res = await ac.post("/api/auth/forgot-password/request-otp", json={
                "username": "P002",
                "role": "participant",
            })
            assert req_res.status_code == 200
            otp_code = req_res.json()["preview_otp"]
            assert len(otp_code) == 6

            # Cannot reset before verifying OTP
            premature = await ac.post("/api/auth/forgot-password/reset", json={
                "username": "P002",
                "otp": otp_code,
                "new_password": "NewOtpPass@2026",
            })
            assert premature.status_code == 400

            # Wrong OTP rejected
            wrong_otp = "000000" if otp_code != "000000" else "999999"
            bad_verify = await ac.post("/api/auth/forgot-password/verify-otp", json={
                "username": "P002",
                "otp": wrong_otp,
            })
            assert bad_verify.status_code == 400

            # Step 2: Verify valid OTP
            verify_res = await ac.post("/api/auth/forgot-password/verify-otp", json={
                "username": "P002",
                "otp": otp_code,
            })
            assert verify_res.status_code == 200
            assert verify_res.json()["verified"] is True

            # Step 3: Change password via verified OTP
            reset_res = await ac.post("/api/auth/forgot-password/reset", json={
                "username": "P002",
                "otp": otp_code,
                "new_password": "NewOtpPass@2026",
            })
            assert reset_res.status_code == 200

            # Old password fails, new password succeeds
            old_login = await ac.post("/api/auth/login", json={
                "username": "P002",
                "password": "Pass@P002",
            })
            assert old_login.status_code == 401

            new_login = await ac.post("/api/auth/login", json={
                "username": "P002",
                "password": "NewOtpPass@2026",
            })
            assert new_login.status_code == 200

            # Reusing consumed OTP fails
            reuse_res = await ac.post("/api/auth/forgot-password/reset", json={
                "username": "P002",
                "otp": otp_code,
                "new_password": "AnotherPass@2026",
            })
            assert reuse_res.status_code == 400
        finally:
            # Restore P002 default password cleanly
            admin_login = await ac.post("/api/auth/login", json={
                "username": "admin",
                "password": "AdminPass@2026",
            })
            admin_headers = {"Authorization": f"Bearer {admin_login.json()['access_token']}"}
            await ac.put(
                "/api/auth/participants/P002",
                json={"new_password": "Pass@P002"},
                headers=admin_headers,
            )

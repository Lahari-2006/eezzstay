import pytest
import pytest_asyncio
from httpx import AsyncClient, ASGITransport
from app.main import app
from app.config import settings
from app.database import get_db, init_db
from app.services.seed_data import seed_database

@pytest_asyncio.fixture(autouse=True)
async def setup_test_db():
    settings.DEMO_MODE = True
    settings.MONGODB_URI = "mongodb://127.0.0.1:1"
    await init_db()
    await seed_database()

@pytest.mark.asyncio
async def test_demo_mode_gating_disabled():
    """
    Ensure that when settings.DEMO_MODE is False (the default),
    calling /api/auth/demo-login returns 403 Forbidden.
    """
    settings.DEMO_MODE = False
    
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        response = await ac.post("/api/auth/demo-login", json={"role": "admin"})
        assert response.status_code == 403
        data = response.json()
        assert "strictly disabled" in data["detail"]

@pytest.mark.asyncio
async def test_demo_status_endpoint():
    """
    Ensure /api/auth/demo-status reports current DEMO_MODE accurately.
    """
    settings.DEMO_MODE = False
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        response = await ac.get("/api/auth/demo-status")
        assert response.status_code == 200
        assert response.json()["demo_mode_enabled"] is False

@pytest.mark.asyncio
async def test_demo_mode_enabled_login():
    """
    Ensure that when DEMO_MODE is True, demo login works and issues a valid token.
    """
    settings.DEMO_MODE = True
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        response = await ac.post("/api/auth/demo-login", json={"role": "student"})
        assert response.status_code == 200
        data = response.json()
        assert "access_token" in data
        assert data["user"]["email"] == "student@ezeestayy.com"
        assert data["user"]["role"] == "student"

    # Reset back to False for security test isolation
    settings.DEMO_MODE = False

@pytest.mark.asyncio
async def test_real_login_bcrypt_student_and_admin():
    """
    Ensure real credentials login with bcrypt verification functions correctly
    for both student and admin roles.
    """
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        # Test student login
        res_student = await ac.post("/api/auth/login", json={
            "email": "student@ezeestayy.com",
            "password": "password123"
        })
        assert res_student.status_code == 200
        data_student = res_student.json()
        assert "access_token" in data_student
        assert data_student["user"]["role"] == "student"

        # Test partner login
        res_partner = await ac.post("/api/auth/login", json={
            "email": "partner@ezeestayy.com",
            "password": "password123"
        })
        assert res_partner.status_code == 200
        data_partner = res_partner.json()
        assert data_partner["user"]["role"] == "hostel_owner"

        # Test admin login
        res_admin = await ac.post("/api/auth/login", json={
            "email": "admin@ezeestayy.com",
            "password": "password123"
        })
        assert res_admin.status_code == 200
        data_admin = res_admin.json()
        assert data_admin["user"]["role"] == "admin"

        # Test wrong password fails with 401
        res_wrong = await ac.post("/api/auth/login", json={
            "email": "admin@ezeestayy.com",
            "password": "wrongpassword"
        })
        assert res_wrong.status_code == 401

@pytest.mark.asyncio
async def test_student_registration_persists_submitted_profile():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        response = await ac.post("/api/auth/register", json={
            "email": "new.student@example.com",
            "full_name": "Test Student",
            "phone": "+91 90000 10000",
            "password": "secure-test-password",
            "role": "student",
            "city": "Vijayawada",
            "target_university": "KL University, Vijayawada",
            "target_city": "Vijayawada",
            "origin_city": "Chennai",
            "move_in_date": "2026-12-01",
        })

        assert response.status_code == 200
        enrolled_user = response.json()["user"]
        assert enrolled_user["email"] == "new.student@example.com"
        assert enrolled_user["target_university"] == "KL University, Vijayawada"
        assert enrolled_user["target_city"] == "Vijayawada"
        assert enrolled_user["origin_city"] == "Chennai"

        saved_user = await get_db().users.find_one({"email": "new.student@example.com"})
        saved_journey = await get_db().journeys.find_one({"student_id": enrolled_user["id"]})
        assert saved_user["phone"] == "+91 90000 10000"
        assert saved_journey["target_university"] == "KL University, Vijayawada"
        assert saved_journey["origin_city"] == "Chennai"

@pytest.mark.asyncio
@pytest.mark.parametrize("role", ["admin", "hostel_owner"])
async def test_public_registration_rejects_privileged_roles(role):
    transport = ASGITransport(app=app)
    email = f"unauthorized-{role}@example.com"
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        response = await ac.post("/api/auth/register", json={
            "email": email,
            "full_name": "Unauthorized User",
            "password": "secure-test-password",
            "role": role,
        })

    assert response.status_code == 403
    assert await get_db().users.find_one({"email": email}) is None

@pytest.mark.asyncio
async def test_live_mode_blocks_demo_database_seed():
    settings.DEMO_MODE = False
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        response = await ac.post("/api/seed")

    assert response.status_code == 403

@pytest.mark.asyncio
async def test_new_hostel_requires_review_without_fabricated_trust_score():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        owner_login = await ac.post("/api/auth/demo-login", json={"role": "hostel_owner"})
        owner_token = owner_login.json()["access_token"]
        create_response = await ac.post(
            "/api/hostels",
            headers={"Authorization": f"Bearer {owner_token}"},
            json={
                "name": "Test Hostel",
                "description": "Test listing",
                "city": "Vijayawada",
                "locality": "Vaddeswaram",
                "address": "Test address near campus",
                "latitude": 16.4,
                "longitude": 80.6,
                "gender_type": "Boys",
            },
        )

        assert create_response.status_code == 201
        hostel = create_response.json()
        assert hostel["verification_status"] == "pending"
        assert hostel["trust_score"] is None
        assert hostel["avg_rating"] is None
        assert hostel["latitude"] == 16.4
        assert hostel["longitude"] == 80.6

        admin_login = await ac.post("/api/auth/demo-login", json={"role": "admin"})
        admin_token = admin_login.json()["access_token"]
        verify_response = await ac.put(
            f"/api/admin/hostels/{hostel['id']}/verify",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={"status": "verified", "audit_notes": "In-person visit and submitted records reviewed."},
        )

        assert verify_response.status_code == 200
        verified_hostel = verify_response.json()
        assert verified_hostel["verification_status"] == "verified"
        assert verified_hostel["verification_notes"] == "In-person visit and submitted records reviewed."
        assert verified_hostel["trust_score"] is None


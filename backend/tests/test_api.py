"""Tests for NexusAI backend."""
import pytest
import pytest_asyncio
from httpx import AsyncClient, ASGITransport
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine, async_sessionmaker

from app.main import app
from app.db.session import get_db, Base
from app.config import settings

TEST_DB_URL = "sqlite+aiosqlite:///./test_nexusai.db"

engine = create_async_engine(TEST_DB_URL, echo=False)
TestSessionLocal = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)


async def override_get_db():
    async with TestSessionLocal() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise


app.dependency_overrides[get_db] = override_get_db


@pytest_asyncio.fixture(autouse=True)
async def setup_db():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)


@pytest_asyncio.fixture
async def client():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as c:
        yield c


@pytest.mark.asyncio
async def test_health(client):
    r = await client.get("/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"


@pytest.mark.asyncio
async def test_register_and_login(client):
    # Register
    r = await client.post("/api/v1/auth/register", json={
        "email": "test@example.com",
        "password": "password123",
        "name": "Test User"
    })
    assert r.status_code == 201
    tokens = r.json()
    assert "access_token" in tokens

    # Login
    r = await client.post("/api/v1/auth/login", json={
        "email": "test@example.com",
        "password": "password123"
    })
    assert r.status_code == 200
    assert "access_token" in r.json()


@pytest.mark.asyncio
async def test_duplicate_email(client):
    payload = {"email": "dup@example.com", "password": "pass123", "name": "A"}
    await client.post("/api/v1/auth/register", json=payload)
    r = await client.post("/api/v1/auth/register", json=payload)
    assert r.status_code == 400


@pytest.mark.asyncio
async def test_get_me(client):
    r = await client.post("/api/v1/auth/register", json={
        "email": "me@example.com", "password": "pass123", "name": "Me"
    })
    token = r.json()["access_token"]
    r = await client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert r.status_code == 200
    assert r.json()["email"] == "me@example.com"


@pytest.mark.asyncio
async def test_create_session(client):
    r = await client.post("/api/v1/auth/register", json={
        "email": "s@example.com", "password": "pass123", "name": "S"
    })
    token = r.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    r = await client.post("/api/v1/chat/sessions", json={"title": "My Session"}, headers=headers)
    assert r.status_code == 201
    assert r.json()["title"] == "My Session"


@pytest.mark.asyncio
async def test_list_sessions(client):
    r = await client.post("/api/v1/auth/register", json={
        "email": "list@example.com", "password": "pass123", "name": "L"
    })
    token = r.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    await client.post("/api/v1/chat/sessions", json={"title": "S1"}, headers=headers)
    await client.post("/api/v1/chat/sessions", json={"title": "S2"}, headers=headers)

    r = await client.get("/api/v1/chat/sessions", headers=headers)
    assert r.status_code == 200
    assert len(r.json()) == 2


@pytest.mark.asyncio
async def test_list_documents_without_knowledge_base(client):
    r = await client.post("/api/v1/auth/register", json={
        "email": "documents@example.com", "password": "pass123", "name": "Documents"
    })
    token = r.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    r = await client.get("/api/v1/documents", headers=headers)
    assert r.status_code == 200
    assert r.json() == []


@pytest.mark.asyncio
async def test_delete_session(client):
    r = await client.post("/api/v1/auth/register", json={
        "email": "del@example.com", "password": "pass123", "name": "D"
    })
    token = r.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    r = await client.post("/api/v1/chat/sessions", json={"title": "ToDelete"}, headers=headers)
    sid = r.json()["id"]

    r = await client.delete(f"/api/v1/chat/sessions/{sid}", headers=headers)
    assert r.status_code == 204

    r = await client.get(f"/api/v1/chat/sessions/{sid}", headers=headers)
    assert r.status_code == 404


@pytest.mark.asyncio
async def test_dashboard_summary(client):
    r = await client.post("/api/v1/auth/register", json={
        "email": "dash@example.com", "password": "pass123", "name": "Dash"
    })
    token = r.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    r = await client.get("/api/v1/dashboard/summary", headers=headers)
    assert r.status_code == 200
    data = r.json()
    for key in ("total_conversations", "documents_indexed", "api_calls",
                "success_rate", "avg_response_time", "conversations_change",
                "documents_change", "api_calls_change"):
        assert key in data


@pytest.mark.asyncio
async def test_dashboard_metrics(client):
    r = await client.post("/api/v1/auth/register", json={
        "email": "metrics@example.com", "password": "pass123", "name": "Metrics"
    })
    token = r.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    r = await client.get("/api/v1/dashboard/metrics", headers=headers)
    assert r.status_code == 200
    data = r.json()
    for key in ("conversations_over_time", "top_documents",
                "usage_by_model", "source_distribution"):
        assert key in data


@pytest.mark.asyncio
async def test_integrations_crud(client):
    r = await client.post("/api/v1/auth/register", json={
        "email": "int@example.com", "password": "pass123", "name": "Int"
    })
    token = r.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    r = await client.post("/api/v1/integrations", json={
        "name": "Slack",
        "description": "Team chat",
        "category": "messaging",
        "config": {"webhook": "https://example.com/hook"},
    }, headers=headers)
    assert r.status_code == 201
    integration = r.json()
    iid = integration["id"]
    assert integration["name"] == "Slack"

    r = await client.get("/api/v1/integrations", headers=headers)
    assert r.status_code == 200
    assert any(i["id"] == iid for i in r.json())

    r = await client.put(f"/api/v1/integrations/{iid}", json={"name": "Slack v2"}, headers=headers)
    assert r.status_code == 200
    assert r.json()["name"] == "Slack v2"

    r = await client.delete(f"/api/v1/integrations/{iid}", headers=headers)
    assert r.status_code == 204


@pytest.mark.asyncio
async def test_settings_get_update(client):
    r = await client.post("/api/v1/auth/register", json={
        "email": "settings@example.com", "password": "pass123", "name": "Settings"
    })
    token = r.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    r = await client.get("/api/v1/settings", headers=headers)
    assert r.status_code == 200

    r = await client.put("/api/v1/settings", json={"assistant_name": "Nexus"}, headers=headers)
    assert r.status_code == 200
    assert r.json()["assistant_name"] == "Nexus"


@pytest.mark.asyncio
async def test_profile(client):
    r = await client.post("/api/v1/auth/register", json={
        "email": "profile@example.com", "password": "pass123", "name": "Profile"
    })
    token = r.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    r = await client.get("/api/v1/profile", headers=headers)
    assert r.status_code == 200
    assert r.json()["email"] == "profile@example.com"


@pytest.mark.asyncio
async def test_analytics_conversations(client):
    r = await client.post("/api/v1/auth/register", json={
        "email": "analytics@example.com", "password": "pass123", "name": "Analytics"
    })
    token = r.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    r = await client.get("/api/v1/analytics/conversations", headers=headers)
    assert r.status_code == 200
    assert isinstance(r.json(), list)


@pytest.mark.asyncio
async def test_api_keys_crud(client):
    r = await client.post("/api/v1/auth/register", json={
        "email": "keys@example.com", "password": "pass123", "name": "Keys"
    })
    token = r.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    r = await client.post("/api/v1/api-keys", json={
        "name": "OpenAI Key",
        "key": "secret-value",
        "provider": "openai",
    }, headers=headers)
    assert r.status_code == 201
    key = r.json()
    assert key["key"].startswith("nxus_")
    kid = key["id"]

    r = await client.get("/api/v1/api-keys", headers=headers)
    assert r.status_code == 200
    assert isinstance(r.json(), list)

    r = await client.delete(f"/api/v1/api-keys/{kid}", headers=headers)
    assert r.status_code == 204

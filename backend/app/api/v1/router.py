from fastapi import APIRouter
from app.api.v1.endpoints.chat import router as chat_router
from app.api.v1.endpoints.memory_usage import memory_router, usage_router
from app.api.v1.endpoints.knowledge import router as knowledge_router
from app.api.v1.endpoints.documents import router as documents_router
from app.api.v1.endpoints.api_keys import router as api_keys_router
from app.api.v1.endpoints.analytics import router as analytics_router
from app.api.v1.endpoints.dashboard import router as dashboard_router
from app.api.v1.endpoints.integrations import router as integrations_router
from app.api.v1.endpoints.settings import router as settings_router
from app.api.v1.endpoints.profile import router as profile_router

api_router = APIRouter()
api_router.include_router(chat_router)
api_router.include_router(memory_router)
api_router.include_router(usage_router)
api_router.include_router(knowledge_router)
api_router.include_router(documents_router)
api_router.include_router(api_keys_router)
api_router.include_router(analytics_router)
api_router.include_router(dashboard_router)
api_router.include_router(integrations_router)
api_router.include_router(settings_router)
api_router.include_router(profile_router)

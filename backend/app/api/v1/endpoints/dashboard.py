"""Dashboard endpoints."""
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db
from app.dependencies import get_default_user
from app.models import User
from app.services.dashboard_service import get_dashboard_summary, get_dashboard_metrics, get_system_status

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("/summary")
async def dashboard_summary(db: AsyncSession = Depends(get_db), current_user: User = Depends(get_default_user)):
    return await get_dashboard_summary(db, current_user.id)


@router.get("/metrics")
async def dashboard_metrics(db: AsyncSession = Depends(get_db), current_user: User = Depends(get_default_user)):
    return await get_dashboard_metrics(db, current_user.id)


@router.get("/charts")
async def dashboard_charts(db: AsyncSession = Depends(get_db), current_user: User = Depends(get_default_user)):
    metrics = await get_dashboard_metrics(db, current_user.id)
    status = get_system_status()
    return {"metrics": metrics, "status": status}

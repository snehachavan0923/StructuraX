from fastapi import APIRouter

from app.api.v1.endpoints import (
    ai_tutor,
    auth,
    execution,
    health,
    progress,
    study_hours,
    study_sessions,
)

router = APIRouter()
router.include_router(health.router)
router.include_router(auth.router)
router.include_router(progress.router)
router.include_router(execution.router)
router.include_router(ai_tutor.router)
router.include_router(study_hours.router)
router.include_router(study_sessions.router)

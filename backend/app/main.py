from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.database import Base, SessionLocal, ensure_schema_migrations, engine
from app.ingestion.auto_updater import run_scholarship_auto_sync, start_background_auto_sync
from app.routers import (
    admin_router,
    advisor_router,
    auth_router,
    career_router,
    feeds_router,
    jobs_router,
    profile_router,
    schemes_router,
)
from app.seed import seed_database

settings = get_settings()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    Base.metadata.create_all(bind=engine)
    ensure_schema_migrations(engine)
    db = SessionLocal()
    try:
        seed_database(db)
        run_scholarship_auto_sync(db, probe_portals=False, actor="startup-autosync@grammix.in")
    finally:
        db.close()
    stop_event = start_background_auto_sync(SessionLocal, interval_seconds=21600)
    try:
        yield
    finally:
        stop_event.set()


app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description="GRAMMIX — AI-supported Tamil Nadu Citizen, Student, Job Seeker & Farmer Welfare Platform.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_origin_regex=r"https://.*\.(vercel\.app|onrender\.com)",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router.router)
app.include_router(profile_router.router)
app.include_router(schemes_router.router)
app.include_router(career_router.router)
app.include_router(jobs_router.router)
app.include_router(advisor_router.router)
app.include_router(feeds_router.router)
app.include_router(admin_router.router)


@app.get("/health")
def health_check():
    return {"status": "ok", "service": settings.app_name, "version": settings.app_version}

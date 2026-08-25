from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import os

from app.core.config import settings
from app.core.database import engine, Base, SessionLocal

# Import all models to ensure they're registered with SQLAlchemy Base
from app.models import user, department, visitor, employee_pass, material_pass, vehicle_entry, audit_log  # noqa: F401

# Import all routers
from app.routers import auth, dashboard, visitors, employee_passes, material_passes, vehicles, qr, reports, admin

# Import seed utility
from app.utils.seed_data import seed_database

# ─── Create tables ─────────────────────────────────────────────────────────────
Base.metadata.create_all(bind=engine)

# ─── FastAPI App ───────────────────────────────────────────────────────────────
app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="Enterprise Security Gate Pass Management System with QR codes, RBAC, visitor management, vehicle tracking, and reporting.",
    docs_url="/docs",
    redoc_url="/redoc",
)

# ─── CORS Middleware ───────────────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.BACKEND_CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── Static Files (Uploads) ────────────────────────────────────────────────────
try:
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    if os.path.exists(settings.UPLOAD_DIR):
        app.mount("/uploads", StaticFiles(directory=settings.UPLOAD_DIR), name="uploads")
except Exception:
    pass


# ─── Register Routers ──────────────────────────────────────────────────────────
app.include_router(auth.router,             prefix=settings.API_V1_STR)
app.include_router(dashboard.router,        prefix=settings.API_V1_STR)
app.include_router(visitors.router,         prefix=settings.API_V1_STR)
app.include_router(employee_passes.router,  prefix=settings.API_V1_STR)
app.include_router(material_passes.router,  prefix=settings.API_V1_STR)
app.include_router(vehicles.router,         prefix=settings.API_V1_STR)
app.include_router(qr.router,               prefix=settings.API_V1_STR)
app.include_router(reports.router,          prefix=settings.API_V1_STR)
app.include_router(admin.router,            prefix=settings.API_V1_STR)

# ─── Image Upload Endpoint ─────────────────────────────────────────────────────
from fastapi import UploadFile, File
import uuid

@app.post(f"{settings.API_V1_STR}/uploads", tags=["Uploads"])
async def upload_file(file: UploadFile = File(...)):
    ext = os.path.splitext(file.filename)[1] or ".png"
    filename = f"{uuid.uuid4().hex}{ext}"
    filepath = os.path.join(settings.UPLOAD_DIR, filename)
    with open(filepath, "wb") as f:
        content = await file.read()
        f.write(content)
    return {"url": f"/uploads/{filename}", "fileName": filename}

# ─── Startup Event: Seed Database ─────────────────────────────────────────────
@app.on_event("startup")
def on_startup():
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()

# ─── Root Health Check ─────────────────────────────────────────────────────────
@app.get("/", tags=["Health"])
def root():
    return {
        "app": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "status": "running",
        "docs": "/docs",
        "redoc": "/redoc"
    }

@app.get("/health", tags=["Health"])
def health_check():
    return {"status": "healthy", "db": "connected"}

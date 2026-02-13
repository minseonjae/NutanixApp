import sys

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pathlib import Path
import os
from app.core.config import settings
from app.api import prism_elements, clusters, vms, hosts, storage, alerts, export

app = FastAPI(
    title=settings.APP_NAME,
    openapi_url=f"{settings.API_V1_PREFIX}/openapi.json"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(prism_elements.router, prefix=settings.API_V1_PREFIX, tags=["Prism Elements"])
app.include_router(clusters.router, prefix=settings.API_V1_PREFIX, tags=["Clusters"])
app.include_router(vms.router, prefix=settings.API_V1_PREFIX, tags=["VMs"])
app.include_router(hosts.router, prefix=settings.API_V1_PREFIX, tags=["Hosts"])
app.include_router(storage.router, prefix=settings.API_V1_PREFIX, tags=["Storage"])
app.include_router(alerts.router, prefix=settings.API_V1_PREFIX, tags=["Alerts"])
app.include_router(export.router, prefix=settings.API_V1_PREFIX, tags=["Export"])

# STATIC_DIR = Path(__file__).parent.parent / "static"

if getattr(sys, 'frozen', False):
    # PyInstaller로 실행된 경우: 임시 폴더(_MEIPASS)에서 찾음
    # (주의: 빌드할 때 static 폴더를 루트에 넣었다고 가정)
    STATIC_DIR = Path(sys._MEIPASS) / "static"
else:
    # 개발 모드(python main.py)인 경우: 기존 방식 유지
    STATIC_DIR = Path(__file__).parent.parent / "static"

if STATIC_DIR.exists():
    app.mount("/assets", StaticFiles(directory=STATIC_DIR / "assets"), name="assets")
    
    @app.get("/{full_path:path}")
    async def serve_spa(full_path: str):
        file_path = STATIC_DIR / full_path
        if file_path.exists() and file_path.is_file():
            return FileResponse(file_path)
        return FileResponse(STATIC_DIR / "index.html")
else:
    @app.get("/")
    async def root():
        return {"message": "Nutanix Dashboard API", "version": "1.0.0", "note": "Run 'python run.py' to build and start the full application"}


@app.get("/health")
async def health_check():
    return {"status": "healthy"}

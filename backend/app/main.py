import time
from contextlib import asynccontextmanager

from fastapi import FastAPI, UploadFile
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from starlette.middleware.trustedhost import TrustedHostMiddleware

from backend.app.core.config import LABELS, ROOT
from backend.app.infrastructure.images import decode
from backend.app.services.blade import Engine


@asynccontextmanager
async def lifespan(app):
    app.state.model = Engine()
    yield


app = FastAPI(lifespan=lifespan, docs_url=None, redoc_url=None)
app.add_middleware(
    TrustedHostMiddleware, allowed_hosts=["localhost", "127.0.0.1", "testserver"]
)
for folder in ["static", "sample_data"]:
    app.mount(
        "/" + folder,
        StaticFiles(directory=ROOT / ("frontend" if folder == "static" else folder)),
    )


@app.get("/")
def home():
    return FileResponse(ROOT / "frontend/index.html")


@app.get("/api/status")
def status():
    return {
        "device": app.state.model.device,
        "labels": LABELS,
        "offline": True,
        "review_required": True,
    }


@app.post("/api/analyze")
def analyze(file: UploadFile):
    start = time.perf_counter()
    result = app.state.model.predict(decode(file))
    result["total_ms"] = round((time.perf_counter() - start) * 1000, 1)
    return result

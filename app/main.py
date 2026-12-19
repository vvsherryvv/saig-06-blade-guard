from contextlib import asynccontextmanager
from io import BytesIO
import time
from fastapi import FastAPI, UploadFile, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from starlette.middleware.trustedhost import TrustedHostMiddleware
from PIL import Image, ImageOps, UnidentifiedImageError
from app.engine import Engine, ROOT, LABELS


@asynccontextmanager
async def lifespan(app):
    app.state.model = Engine()
    yield


app = FastAPI(lifespan=lifespan, docs_url=None, redoc_url=None)
app.add_middleware(
    TrustedHostMiddleware, allowed_hosts=["localhost", "127.0.0.1", "testserver"]
)
for folder in ["static", "sample_data"]:
    app.mount("/" + folder, StaticFiles(directory=ROOT / folder))


@app.get("/")
def home():
    return FileResponse(ROOT / "static/index.html")


@app.get("/api/status")
def status():
    return {
        "device": app.state.model.device,
        "labels": LABELS,
        "offline": True,
        "review_required": True,
    }


def decode(upload):
    raw = upload.file.read(16 * 1024 * 1024 + 1)
    if len(raw) > 16 * 1024 * 1024:
        raise HTTPException(413, "单张图片限 16 MB")
    try:
        with Image.open(BytesIO(raw), formats=["PNG", "JPEG", "WEBP"]) as im:
            if im.width * im.height > 24_000_000 or getattr(im, "is_animated", False):
                raise HTTPException(422, "仅支持 2400 万像素以内的静态图片")
            return ImageOps.exif_transpose(im).convert("RGB")
    except (OSError, ValueError, UnidentifiedImageError, Image.DecompressionBombError):
        raise HTTPException(422, "请提供有效的 JPG、PNG 或 WebP 静态图片")


@app.post("/api/analyze")
def analyze(file: UploadFile):
    start = time.perf_counter()
    result = app.state.model.predict(decode(file))
    result["total_ms"] = round((time.perf_counter() - start) * 1000, 1)
    return result

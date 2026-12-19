from fastapi.testclient import TestClient

from backend.app.core.config import ROOT
from backend.app.main import app


def test_offline_analysis():
    with TestClient(app) as c:
        assert c.get("/api/status").json()["offline"]
        assert (
            c.post("/api/analyze", files={"file": ("photo.png", b"bad")}).status_code
            == 422
        )

        def run(n, name):
            raw = (ROOT / f"sample_data/wide/{n:02}.png").read_bytes()
            r = c.post("/api/analyze", files={"file": (name, raw)}).json()
            assert name not in str(r)
            x, y, w, h = r["box"]
            assert 0 <= x < x + w <= 1.00001 and 0 <= y < y + h <= 1.00001
            assert abs(sum(r["scores"]) - 100) < 0.1
            return r

        a = run(1, "umbrella.jpg")
        assert a["scores"][0] >= a["threshold"]
        assert run(1, "arbitrary.png")["scores"] == a["scores"]
        assert run(3, "knife.jpg")["scores"][0] < a["threshold"]

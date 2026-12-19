from pathlib import Path
from time import perf_counter
import statistics, json, httpx, sys

root = Path(__file__).resolve().parents[1]
sets = {
    "check": "0120",
    "day": "0123401324013240",
    "wide": "00123041",
    "dusk": "1023430102402314",
}
with httpx.Client(
    base_url="http://127.0.0.1:8060", trust_env=False, timeout=60
) as client:
    labels = client.get("/api/status").json()["labels"]
    for group, truth in sets.items():
        if len(sys.argv) > 1 and group not in sys.argv[1:]:
            continue
        rows = []
        for i, label in enumerate(truth, 1):
            path = f"{group}/{i:02}.png"
            raw = (root / "sample_data" / path).read_bytes()
            start = perf_counter()
            r = (
                client.post(
                    "/api/analyze", files={"file": ("sample.png", raw, "image/png")}
                )
                .raise_for_status()
                .json()
            )
            ms = round(1000 * (perf_counter() - start), 1)
            rows.append(
                dict(
                    path=path,
                    expected=labels[int(label)],
                    positive=label == "0",
                    alert=r["scores"][0] >= r["threshold"],
                    ms=ms,
                    **r,
                )
            )
            print(path, label, r["winner"], r["scores"][0], ms)
        times = [a["ms"] for a in rows]
        print(
            group,
            "tp",
            sum(r["positive"] and r["alert"] for r in rows),
            "fp",
            sum(not r["positive"] and r["alert"] for r in rows),
            statistics.mean(times),
            max(times),
        )
        (root / "deliverables" / f"{group}.json").write_text(
            json.dumps(dict(labels=labels, results=rows), ensure_ascii=False, indent=2)
        )

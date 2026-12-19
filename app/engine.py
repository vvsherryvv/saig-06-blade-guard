from app.hands import regions
from pathlib import Path
import threading, math
import torch
from models import clip
from PIL import Image
from torch.nn.functional import normalize

ROOT = Path(__file__).resolve().parents[1]
LABELS = ["长刀类外观", "雨伞", "自拍杆", "长面包", "折扇", "其他物品或背景"]
PROMPTS = [
    [
        "a hand holding a large knife with an exposed blade",
        "a machete",
        "a long steel knife",
        "a stage prop sword or dagger",
    ],
    [
        "a folded umbrella",
        "a person carrying a closed umbrella",
        "a parasol",
        "an open umbrella in the rain",
    ],
    [
        "a selfie stick",
        "a phone on a telescopic selfie stick",
        "a person holding a monopod",
        "a smartphone on a stick",
    ],
    [
        "a baguette",
        "a long loaf of bread",
        "a person holding french bread",
        "a bread roll",
    ],
    [
        "a chinese folding fan",
        "a closed bamboo folding fan",
        "an open paper hand fan",
        "a person holding a fan",
    ],
    [
        "a street scene with pedestrians",
        "a person with empty hands",
        "everyday objects and tools",
        "a bag or a water bottle",
        "an empty room",
        "a landscape",
        "a phone",
        "a walking stick",
    ],
]
THRESHOLD = 50


class Engine:
    def __init__(self):
        self.lock = threading.Lock()
        torch.set_num_threads(5)
        self.device = (
            "mps"
            if torch.backends.mps.is_available()
            else ("cuda" if torch.cuda.is_available() else "cpu")
        )
        self.net, self.transform = clip.load(
            str(ROOT / "models/ViT-B-16.pt"), device="cpu", jit=False
        )
        self.net.to(self.device).eval()
        self.pose = torch.jit.load(
            str(ROOT / "models/yolo11m-pose.torchscript"), map_location="cpu"
        ).eval()
        with torch.inference_mode():
            tokens = clip.tokenize(
                ["a photo of " + s for group in PROMPTS for s in group]
            )
            self.text = normalize(
                self.net.encode_text(tokens.to(self.device)).float()
            ).cpu()
            self.predict(Image.new("RGB", (600, 400)))

    @torch.inference_mode()
    def predict(self, image):
        with self.lock:
            image.thumbnail((1440, 1440))
            w, h = image.size
            size = 0.60
            boxes = [(i * 0.2, j * 0.2, size, size) for j in range(3) for i in range(3)]
            hands = regions(image, self.pose, "cpu")
            boxes += hands
            frames = [image] + [
                image.crop(
                    (
                        int(x * w),
                        int(y * h),
                        max(1, round((x + s) * w)),
                        max(1, round((y + t) * h)),
                    )
                )
                for x, y, s, t in boxes
            ]
            batch = torch.stack(
                [
                    self.transform(f.resize((224, 224), Image.Resampling.BICUBIC))
                    for f in frames
                ]
            )
            features = normalize(
                self.net.encode_image(batch.to(self.device)).float()
            ).cpu()
            raw = 100 * features @ self.text.T
            groups = raw.split([len(g) for g in PROMPTS], dim=1)
            logits = torch.stack(
                [g.logsumexp(1) - math.log(g.shape[1]) for g in groups], dim=1
            )
            # Give the whole image more weight than any individual crop.
            local = logits[1:10]
            combined = 0.55 * logits[0] + 0.45 * local.topk(2, dim=0).values.mean(0)
            scores = (combined / 1.35).softmax(0) * 100
            winner = int(scores.argmax())
            peak = int(local[:, winner].argmax())
            if hands and (
                max(scores[1:5]) < 70
                or hands[0][2] * w >= 100
                or (logits[10:] / 1.35).softmax(1)[:, 0].max() > 0.75
            ):
                probs = (logits[10:] / 1.35).softmax(1) * 100
                candidate = int(probs[:, 0].argmax())
                if probs[candidate, 0] >= max(30, float(scores[0])):
                    peak = 9 + candidate
                    scores = probs[candidate]
                elif scores[0] < 30:
                    # Prefer a confident common-object view over empty background.
                    best = probs[:, 1:5].max(dim=1).values
                    candidate = int(best.argmax())
                    if best[candidate] > 60:
                        peak = 9 + candidate
                        scores = probs[candidate]
            return dict(
                scores=[round(v, 2) for v in scores.tolist()],
                winner=int(scores.argmax()),
                box=boxes[peak],
                hands=len(hands),
                source="手部局部" if peak >= 9 else "全图综合",
                threshold=THRESHOLD,
                views=len(frames),
            )

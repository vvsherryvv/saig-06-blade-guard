from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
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

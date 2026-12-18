from torchvision.ops import nms
from torchvision.transforms.functional import to_tensor
from PIL import Image


def regions(image, net, device):
    w, h = image.size
    ratio = 640 / max(w, h)
    padded = Image.new("RGB", (640, 640), (114, 114, 114))
    padded.paste(image.resize((max(1, round(w * ratio)), max(1, round(h * ratio)))))
    pred = net(to_tensor(padded).unsqueeze(0).to(device))
    if isinstance(pred, tuple):
        pred = pred[0]
    p = pred[0].T.cpu()
    p = p[p[:, 4] > 0.45]
    xy = p[:, :2] - p[:, 2:4] / 2
    rect = p[:, :4].clone()
    rect[:, :2] = xy
    rect[:, 2:] = xy + p[:, 2:4]
    rows = p[nms(rect, p[:, 4], 0.5)].tolist()
    result = []
    for row in sorted(rows, key=lambda r: -r[3]):
        height = row[3] / ratio
        if height < 90 or height > h * 0.86:
            continue
        for k in (9, 10):
            x, y, c = row[5 + k * 3 : 8 + k * 3]
            if c < 0.42:
                continue
            for scale in (0.69, 0.53):
                s = min(w, h, height * scale)
                left = min(w - s, max(0, x / ratio - s * 0.5))
                top = min(h - s, max(0, y / ratio - s * 0.34))
                result.append((left / w, top / h, s / w, s / h))
    return result[:32]

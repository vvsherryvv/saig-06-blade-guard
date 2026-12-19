// Leave context around the scored crop for visual review.
function previewBox(r) {
  const [x, y, w, h] = r.box;
  const f = r.source === "手部局部" ? 1.45 : 1;
  const width = Math.min(1, w * f),
    height = Math.min(1, h * f);
  return [
    Math.max(0, Math.min(1 - width, x - (width - w) / 2)),
    Math.max(0, Math.min(1 - height, y - (height - h) * 0.32)),
    width,
    height,
  ];
}

export { previewBox };

import { $, txt, session, hit } from "../core/context.js";

function draw() {
  const c = $("scene"),
    d = $("detail"),
    w = session.img.width,
    h = session.img.height;
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  ctx.drawImage(session.img, 0, 0);
  const [x, y, bw, bh] = session.box.map((n, i) => n * (i % 2 ? h : w));
  ctx.lineWidth = Math.max(2, w / 300);
  ctx.strokeStyle = session.manual ? "#ffd166" : hit() ? "#ff554f" : "#38bdf8";
  ctx.strokeRect(x, y, bw, bh);
  d.width = Math.max(1, Math.round(bw));
  d.height = Math.max(1, Math.round(bh));
  d.getContext("2d").drawImage(
    session.img,
    x,
    y,
    bw,
    bh,
    0,
    0,
    d.width,
    d.height,
  );
  txt("scale", "视野 ×" + (w / bw).toFixed(1));
  txt(
    "crop",
    (session.manual ? "手动查看 · 原评分不变" : "推荐区域") +
      " · " +
      d.width +
      " × " +
      d.height +
      " px",
  );
}

function move(x, y, f) {
  if (!session.res) return;
  const width = Math.min(
      1,
      Math.max(0.04, session.box[2] * f),
      session.box[2] / session.box[3],
    ),
    height = (width * session.box[3]) / session.box[2];
  session.box = [
    Math.max(0, Math.min(1 - width, x - width / 2)),
    Math.max(0, Math.min(1 - height, y - height / 2)),
    width,
    height,
  ];
  session.manual = true;
  draw();
}

export { draw, move };

import { $, txt, groups, session } from "./core/context.js";
import { demo, upload } from "./services/gallery.js";
import { load } from "./api/analysis.js";
import { render } from "./views/alerts.js";
import { draw, move } from "./components/canvas.js";
import { previewBox } from "./components/region.js";

for (const [group, [title, ...names]] of Object.entries(groups)) {
  const line = document.createElement("div");
  line.className = "scenario-tabs";
  const tag = document.createElement("b");
  tag.className = "muted";
  tag.textContent = title;
  line.append(tag);
  names.forEach((name, i) => {
    const b = document.createElement("button");
    b.className = "btn sm";
    b.textContent = name;
    b.id = group + i;
    b.onclick = () => demo(group, i);
    line.append(b);
  });
  $("samples").append(line);
}

$("upload").onclick = () => $("files").click();

$("files").onchange = (e) => {
  upload(e.target.files);
  e.target.value = "";
};

document.ondragover = (e) => e.preventDefault();

document.ondrop = (e) => {
  e.preventDefault();
  upload(e.dataTransfer.files);
};

$("prev").onclick = () => load(session.idx - 1);

$("next").onclick = () => load(session.idx + 1);

$("scene").onclick = (e) => {
  const r = e.target.getBoundingClientRect();
  move((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, 1);
};

for (const [id, f] of [
  ["plus", 0.7],
  ["minus", 1 / 0.7],
])
  $(id).onclick = () => {
    if (session.res)
      move(
        session.box[0] + session.box[2] / 2,
        session.box[1] + session.box[3] / 2,
        f,
      );
  };

$("restore").onclick = () => {
  if (session.res) {
    session.box = previewBox(session.res);
    session.manual = false;
    draw();
  }
};

$("threshold").oninput = () => {
  session.review = "";
  render();
};

$("reset").onclick = () => {
  $("threshold").value = 50;
  $("threshold").oninput();
};

document.querySelectorAll(".review-btns button").forEach(
  (b) =>
    (b.onclick = () => {
      if (!session.res) return;
      session.review = b.textContent;
      txt("status", session.review);
      const row = document.createElement("div");
      row.className = "review-item";
      row.textContent =
        "#" +
        ++session.records +
        " · " +
        new Date().toLocaleTimeString() +
        " · " +
        $("origin").textContent +
        " " +
        (session.idx + 1) +
        " · " +
        $("score").textContent +
        " / 阈值 " +
        $("value").textContent +
        " · " +
        session.review;
      $("log").prepend(row);
    }),
);

$("save").onclick = () => {
  if (!session.res) return;
  const c = document.createElement("canvas");
  c.width = 1440;
  c.height = 800;
  const g = c.getContext("2d");
  g.fillStyle = "#101d33";
  g.fillRect(0, 0, 1440, 800);
  g.fillStyle = "#ffffff";
  g.font = "bold 32px sans-serif";
  g.fillText("#06   物品外观复核卡     " + $("headline").textContent, 40, 65);
  g.font = "24px sans-serif";
  g.fillStyle = "#90d9ff";
  g.fillText(
    "长刀类匹配置信度 " +
      $("score").textContent +
      "     阈值 " +
      $("value").textContent +
      "     " +
      session.res.source +
      "     " +
      $("status").textContent +
      "     " +
      new Date().toLocaleString(),
    40,
    118,
  );
  for (const [id, x, w] of [
    ["scene", 40, 780],
    ["detail", 850, 550],
  ]) {
    const el = $(id),
      factor = Math.min(w / el.width, 510 / el.height);
    g.drawImage(
      el,
      x + (w - el.width * factor) / 2,
      405 - (el.height * factor) / 2,
      el.width * factor,
      el.height * factor,
    );
  }
  g.fillText(
    $("origin").textContent +
      "   " +
      $("page").textContent +
      "     " +
      $("crop").textContent,
    40,
    707,
  );
  g.fillText(
    "仅供人工复核 · 匹配分不代表风险概率或管制属性 · 请在本地妥善保管",
    40,
    757,
  );
  const a = document.createElement("a");
  a.download = "review06-" + Date.now() + ".png";
  a.href = c.toDataURL();
  a.click();
};

fetch("/api/status")
  .then((r) => r.json())
  .then((r) => {
    session.labels = r.labels;
    txt("device", "本机 " + r.device.toUpperCase());
    demo("wide", 0);
  })
  .catch(() => txt("headline", "服务未就绪，请刷新重试"));

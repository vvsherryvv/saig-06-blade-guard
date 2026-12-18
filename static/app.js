const $ = (id) => document.getElementById(id),
  txt = (id, x) => ($(id).textContent = x);
const groups = {
  wide: [
    "多人全景",
    "广场手持",
    "表演道具",
    "收拢雨伞",
    "自拍杆",
    "长面包",
    "江边道具",
    "折扇",
    "长柄伞",
  ],
  check: ["戏台远景", "蓝衣道具", "雨伞与道具架", "自拍留影", "红衣道具"],
  day: [
    "日间近景",
    "手持",
    "黑伞",
    "自拍杆",
    "法棍",
    "纸扇",
    "桌面露出",
    "红伞",
    "长面包",
    "拍照",
    "合扇",
    "戏服",
    "折伞",
    "面包",
    "手机杆",
    "开扇",
    "箱上露出",
  ],
  dusk: [
    "雨雪近景",
    "雨伞",
    "雪中手持",
    "自拍杆",
    "法棍",
    "纸扇",
    "长面包",
    "桌面露出",
    "黑伞",
    "道具",
    "拍照",
    "合扇",
    "戏服",
    "手机杆",
    "面包",
    "油纸伞",
    "开扇",
  ],
};
let labels,
  items = [],
  idx = 0,
  seq = 0,
  res,
  img,
  box,
  manual = false,
  review = "",
  records = 0;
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
function demo(group, i) {
  items = groups[group].slice(1).map((_, j) => ({
    url:
      "/sample_data/" + group + "/" + String(j + 1).padStart(2, "0") + ".png",
    id: group + j,
    title: "AI 样图 · " + groups[group][0],
  }));
  load(i);
}
function upload(files) {
  if (files.length) {
    items = Array.from(files, (file) => ({ file, title: "本地静态图" }));
    load(0);
  }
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
$("prev").onclick = () => load(idx - 1);
$("next").onclick = () => load(idx + 1);
async function load(i) {
  const ticket = ++seq;
  idx = i;
  res = null;
  review = "";
  img = null;
  const item = items[i];
  txt("page", i + 1 + " / " + items.length);
  txt("origin", item.title);
  $("prev").disabled = !i;
  $("next").disabled = i === items.length - 1;
  document
    .querySelectorAll("#samples button")
    .forEach((b) => b.classList.toggle("active", item.id === b.id));
  $("busy").classList.add("visible");
  $("banner").className = "alert-banner level-observing";
  for (const k of [
    "score",
    "match",
    "source",
    "elapsed",
    "hint",
    "status",
    "dims",
    "scan",
    "crop",
    "scale",
    "bars",
  ])
    txt(k, "");
  for (const k of ["scene", "detail"]) $(k).width = 1;
  txt("headline", "正在本机分析…");
  try {
    const blob = item.file || (await (await fetch(item.url)).blob());
    if (blob.size > 16777216) throw Error("单张图片限 16 MB");
    const data = new FormData();
    data.append("file", blob, "input");
    const response = await fetch("/api/analyze", {
      method: "POST",
      body: data,
    });
    const r = await response.json();
    if (!response.ok) throw Error(r.detail || "无法分析图片");
    const bitmap = await createImageBitmap(blob);
    if (ticket !== seq) {
      bitmap.close();
      return;
    }
    res = r;
    img = bitmap;
    box = previewBox(r);
    manual = false;
    render();
  } catch (e) {
    if (ticket === seq) {
      txt("headline", "图片未分析，请重新选择");
      txt("hint", e.message);
    }
  } finally {
    if (ticket === seq) $("busy").classList.remove("visible");
  }
}
const hit = () => res.scores[0] >= +$("threshold").value;
function render() {
  txt("value", $("threshold").value + "%");
  if (!res) return;
  const s = res.scores[0],
    a = hit(),
    near = Math.abs(s - Number($("threshold").value)) < 6;
  const color = a ? "#ff746e" : "#38bdf8";
  $("banner").className =
    "alert-banner level-" + (a ? "alert" : near ? "observing" : "normal");
  txt(
    "headline",
    a ? "发现疑似长刀类物品，请人工复核" : "长刀类匹配分未达到提示阈值",
  );
  txt(
    "hint",
    (near ? "接近阈值，请仔细核对。" : "") +
      (a
        ? "对照放大图检查握柄与刃形，留意表演道具。"
        : "远处、遮挡或模糊的小物品仍可能漏检。"),
  );
  txt("status", review || "待人工复核");
  txt("score", s.toFixed(2) + "%");
  $("score").style.color = color;
  txt("match", labels[res.winner]);
  txt("source", res.source + " · " + (a ? "已达阈值" : "低于阈值"));
  txt("elapsed", "本机处理 " + res.total_ms + " ms");
  txt(
    "scan",
    "分析 " + res.views + " 个视图 · 含 " + res.hands + " 个手部区域",
  );
  txt("dims", img.width + " × " + img.height + " px");
  $("bars").innerHTML = res.scores
    .map(
      (v, i) =>
        '<div class="row"><span>' +
        labels[i] +
        '</span><i><em style="width:' +
        v +
        "%;background:" +
        (i === 0 ? "#fb9169" : "#38bdf8") +
        '"></em></i><b>' +
        v.toFixed(1) +
        "%</b></div>",
    )
    .join("");
  draw();
}
function draw() {
  const c = $("scene"),
    d = $("detail"),
    w = img.width,
    h = img.height;
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  ctx.drawImage(img, 0, 0);
  const [x, y, bw, bh] = box.map((n, i) => n * (i % 2 ? h : w));
  ctx.lineWidth = Math.max(2, w / 300);
  ctx.strokeStyle = manual ? "#ffd166" : hit() ? "#ff554f" : "#38bdf8";
  ctx.strokeRect(x, y, bw, bh);
  d.width = Math.max(1, Math.round(bw));
  d.height = Math.max(1, Math.round(bh));
  d.getContext("2d").drawImage(img, x, y, bw, bh, 0, 0, d.width, d.height);
  txt("scale", "视野 ×" + (w / bw).toFixed(1));
  txt(
    "crop",
    (manual ? "手动查看 · 原评分不变" : "推荐区域") +
      " · " +
      d.width +
      " × " +
      d.height +
      " px",
  );
}
function move(x, y, f) {
  if (!res) return;
  const width = Math.min(1, Math.max(0.04, box[2] * f), box[2] / box[3]),
    height = (width * box[3]) / box[2];
  box = [
    Math.max(0, Math.min(1 - width, x - width / 2)),
    Math.max(0, Math.min(1 - height, y - height / 2)),
    width,
    height,
  ];
  manual = true;
  draw();
}
$("scene").onclick = (e) => {
  const r = e.target.getBoundingClientRect();
  move((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, 1);
};
for (const [id, f] of [
  ["plus", 0.7],
  ["minus", 1 / 0.7],
])
  $(id).onclick = () => {
    if (res) move(box[0] + box[2] / 2, box[1] + box[3] / 2, f);
  };
$("restore").onclick = () => {
  if (res) {
    box = previewBox(res);
    manual = false;
    draw();
  }
};
$("threshold").oninput = () => {
  review = "";
  render();
};
$("reset").onclick = () => {
  $("threshold").value = 50;
  $("threshold").oninput();
};
document.querySelectorAll(".review-btns button").forEach(
  (b) =>
    (b.onclick = () => {
      if (!res) return;
      review = b.textContent;
      txt("status", review);
      const row = document.createElement("div");
      row.className = "review-item";
      row.textContent =
        "#" +
        ++records +
        " · " +
        new Date().toLocaleTimeString() +
        " · " +
        $("origin").textContent +
        " " +
        (idx + 1) +
        " · " +
        $("score").textContent +
        " / 阈值 " +
        $("value").textContent +
        " · " +
        review;
      $("log").prepend(row);
    }),
);
$("save").onclick = () => {
  if (!res) return;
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
      res.source +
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
    labels = r.labels;
    txt("device", "本机 " + r.device.toUpperCase());
    demo("wide", 0);
  })
  .catch(() => txt("headline", "服务未就绪，请刷新重试"));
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

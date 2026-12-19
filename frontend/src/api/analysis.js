import { $, txt, session } from "../core/context.js";
import { render } from "../views/alerts.js";
import { previewBox } from "../components/region.js";

async function load(i) {
  const ticket = ++session.seq;
  session.idx = i;
  session.res = null;
  session.review = "";
  session.img = null;
  const item = session.items[i];
  txt("page", i + 1 + " / " + session.items.length);
  txt("origin", item.title);
  $("prev").disabled = !i;
  $("next").disabled = i === session.items.length - 1;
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
    if (ticket !== session.seq) {
      bitmap.close();
      return;
    }
    session.res = r;
    session.img = bitmap;
    session.box = previewBox(r);
    session.manual = false;
    render();
  } catch (e) {
    if (ticket === session.seq) {
      txt("headline", "图片未分析，请重新选择");
      txt("hint", e.message);
    }
  } finally {
    if (ticket === session.seq) $("busy").classList.remove("visible");
  }
}

export { load };

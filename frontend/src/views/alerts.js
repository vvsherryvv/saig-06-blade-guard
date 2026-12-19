import { $, txt, session, hit } from "../core/context.js";
import { draw } from "../components/canvas.js";

function render() {
  txt("value", $("threshold").value + "%");
  if (!session.res) return;
  const s = session.res.scores[0],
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
  txt("status", session.review || "待人工复核");
  txt("score", s.toFixed(2) + "%");
  $("score").style.color = color;
  txt("match", session.labels[session.res.winner]);
  txt("source", session.res.source + " · " + (a ? "已达阈值" : "低于阈值"));
  txt("elapsed", "本机处理 " + session.res.total_ms + " ms");
  txt(
    "scan",
    "分析 " +
      session.res.views +
      " 个视图 · 含 " +
      session.res.hands +
      " 个手部区域",
  );
  txt("dims", session.img.width + " × " + session.img.height + " px");
  $("bars").innerHTML = session.res.scores
    .map(
      (v, i) =>
        '<div class="row"><span>' +
        session.labels[i] +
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

export { render };

import { groups, session } from "../core/context.js";
import { load } from "../api/analysis.js";

function demo(group, i) {
  session.items = groups[group].slice(1).map((_, j) => ({
    url:
      "/sample_data/" + group + "/" + String(j + 1).padStart(2, "0") + ".png",
    id: group + j,
    title: "AI 样图 · " + groups[group][0],
  }));
  load(i);
}

function upload(files) {
  if (files.length) {
    session.items = Array.from(files, (file) => ({
      file,
      title: "本地静态图",
    }));
    load(0);
  }
}

export { demo, upload };

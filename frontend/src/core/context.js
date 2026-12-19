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

const hit = () => session.res.scores[0] >= +$("threshold").value;

const session = {
  labels: undefined,
  items: [],
  idx: 0,
  seq: 0,
  res: undefined,
  img: undefined,
  box: undefined,
  manual: false,
  review: "",
  records: 0,
};

export { $, txt, groups, session, hit };

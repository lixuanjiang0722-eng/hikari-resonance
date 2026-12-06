import type { WorldAction } from "../../data/gameSaves";

type LocationAction = Extract<WorldAction["kind"], "register" | "check_in" | "meal" | "practice" | "read_library">;

export type CampusObject =
  | { label: string; caption: string; destination: string }
  | { label: string; caption: string; description: string; action?: LocationAction };

export interface CampusScenery {
  art: "fountain" | "planter" | "entrance" | "gate" | "pavilion" | "terracePlanter" | "bench" | "kiosk";
  roof?: "slate" | "teal" | "clay" | "moss";
  x: number;
  y: number;
  columns: number;
  rows: number;
}

export interface CampusScene {
  palette: "garden" | "hall" | "study" | "dining" | "residence";
  rows: string[];
  objects: Record<string, CampusObject>;
  scenery?: CampusScenery[];
}

const gate = { label: "回到学院正门", caption: "回正门", destination: "campus_gate" };
const canteen = { label: "前往学院食堂", caption: "食堂", destination: "campus_canteen" };
const teaching = { label: "前往主教学楼", caption: "教学楼", destination: "campus_teaching" };

export const campusScenes: Partial<Record<string, CampusScene>> = {
  campus_gate: {
    palette: "garden",
    rows: [
      "#########################",
      "#.R.....................#",
      "#.gg.....gg....YggYYTY..#",
      "#.gg..FFFgg....YYYYYYgg.#",
      "#.....FIF.....KYYYYYYY..#",
      "#.S............YYgggYY..#",
      "#....gg.gg.....YYgEgYY..#",
      "#......@.......YYYYYYYP.#",
      "#..............YYYYYYgg.#",
      "#.YYYYYYYYYY............#",
      "#.YggYBYggYY.ggg...C.gg.#",
      "#.......................#",
      "#########################",
    ],
    objects: {
      R: { label: "前往新生报到大厅", caption: "报到大厅", destination: "campus_registration" },
      T: teaching,
      P: { label: "前往琴房楼", caption: "琴房楼", destination: "campus_practice" },
      S: { label: "前往学生活动中心", caption: "活动中心", destination: "campus_student_center" },
      C: canteen,
      I: { label: "看看喷泉", caption: "喷泉", description: "水从石盆中央落回池中。沿喷泉两侧都能绕到广场北面。" },
      K: { label: "看校园导览", caption: "导览图", description: "主教学楼和琴房楼在广场东侧，食堂从南边进入。也可以在菜单的地图页选定目标，沿光点走到下一段入口。" },
      E: { label: "看看露天亭", caption: "露天亭", description: "从亭子南北两面都能穿过东区草坪，去主教学楼或琴房楼。" },
      B: { label: "看看休憩角", caption: "休憩角", description: "长椅旁的石径通向东南侧的学院食堂。" },
    },
    scenery: [
      { art: "planter", x: 2, y: 2, columns: 2, rows: 2 },
      { art: "planter", x: 9, y: 2, columns: 2, rows: 2 },
      { art: "planter", x: 5, y: 6, columns: 2, rows: 1 },
      { art: "planter", x: 8, y: 6, columns: 2, rows: 1 },
      { art: "fountain", x: 6, y: 3, columns: 3, rows: 2 },
      { art: "entrance", x: 1.33, y: 0, columns: 2.34, rows: 2 },
      { art: "entrance", roof: "teal", x: 19.33, y: 1, columns: 2.34, rows: 2 },
      { art: "entrance", roof: "slate", x: 21.33, y: 6, columns: 2.34, rows: 2 },
      { art: "entrance", roof: "moss", x: 1.45, y: 4.1, columns: 2.1, rows: 1.9 },
      { art: "entrance", roof: "clay", x: 18.33, y: 9, columns: 2.34, rows: 2 },
      { art: "gate", x: 5.75, y: 11.6, columns: 3.5, rows: 1.4 },
      { art: "pavilion", x: 17, y: 4.7, columns: 3, rows: 2.3 },
      { art: "terracePlanter", x: 16, y: 1.75, columns: 2, rows: 1.25 },
      { art: "terracePlanter", x: 21, y: 2.75, columns: 2, rows: 1.25 },
      { art: "terracePlanter", x: 13, y: 9.75, columns: 3, rows: 1.25 },
      { art: "bench", x: 5.2, y: 9.65, columns: 1.6, rows: 1.35 },
      { art: "kiosk", x: 13.75, y: 3.67, columns: 1.5, rows: 1.33 },
    ],
  },
  campus_registration: {
    palette: "hall",
    rows: [
      "###############",
      "#.....R.......#",
      "#..b.....b....#",
      "#.............#",
      "#.........bb..#",
      "#......@......#",
      "#......G......#",
      "###############",
    ],
    objects: {
      G: gate,
      R: { label: "办理新生报到", caption: "报到柜台", action: "register", description: "这里办理新生报到。" },
    },
  },
  campus_teaching: {
    palette: "hall",
    rows: [
      "###############",
      "#.....N.....L.#",
      "#.bb.....bb...#",
      "#.............#",
      "#.bb.....bb...#",
      "#......@....P.#",
      "#......G......#",
      "###############",
    ],
    objects: {
      G: gate,
      P: { label: "走连廊去琴房楼", caption: "琴房连廊", destination: "campus_practice" },
      L: { label: "前往学院图书馆", caption: "图书馆", destination: "campus_library" },
      N: { label: "查看教学指引", caption: "教学指引", description: "在「学业计划」查看当前存档日期的课程安排。" },
    },
  },
  campus_library: {
    palette: "study",
    rows: [
      "###############",
      "#..sss...sss..#",
      "#.............#",
      "#..sss.N.sss..#",
      "#.............#",
      "#......@...S..#",
      "#......T......#",
      "###############",
    ],
    objects: {
      T: teaching,
      S: { label: "走小径去活动中心", caption: "活动中心小径", destination: "campus_student_center" },
      N: { label: "在阅览区阅读", caption: "阅览区", action: "read_library", description: "可以在阅览区读一会儿。" },
    },
  },
  campus_practice: {
    palette: "study",
    rows: [
      "###############",
      "#.T...P.......#",
      "#..b.....b....#",
      "#.............#",
      "#..b.....b....#",
      "#......@......#",
      "#......G......#",
      "###############",
    ],
    objects: {
      G: gate,
      T: { label: "走连廊去主教学楼", caption: "教学楼连廊", destination: "campus_teaching" },
      P: { label: "练习圆号", caption: "练习区", action: "practice", description: "带上圆号并完成报到后，可以开始练习。" },
    },
  },
  campus_student_center: {
    palette: "hall",
    rows: [
      "###############",
      "#.L....N....C.#",
      "#.bb.......bb.#",
      "#.............#",
      "#.bb.......bb.#",
      "#......@......#",
      "#......G......#",
      "###############",
    ],
    objects: {
      G: gate,
      L: { label: "走小径去学院图书馆", caption: "图书馆小径", destination: "campus_library" },
      C: { label: "从活动中心去食堂", caption: "食堂步道", destination: "campus_canteen" },
      N: { label: "查看活动公告栏", caption: "公告栏", description: "测试版开放场地探访，暂时没有可报名的活动。" },
    },
  },
  campus_canteen: {
    palette: "dining",
    rows: [
      "###############",
      "#.S...M.....D.#",
      "#...b.....b...#",
      "#.............#",
      "#...b.....b...#",
      "#......@......#",
      "#......G......#",
      "###############",
    ],
    objects: {
      G: gate,
      D: { label: "前往学生宿舍楼", caption: "宿舍楼", destination: "campus_dorm" },
      S: { label: "从食堂去学生活动中心", caption: "活动中心步道", destination: "campus_student_center" },
      M: { label: "在食堂用餐", caption: "餐台", action: "meal", description: "用餐的实际费用和耗时以当前行动报价为准。" },
    },
  },
  campus_dorm: {
    palette: "residence",
    rows: [
      "###############",
      "#.....H.....U.#",
      "#.bb..........#",
      "#.............#",
      "#.........bb..#",
      "#......@......#",
      "#......C......#",
      "###############",
    ],
    objects: {
      C: canteen,
      U: { label: "上宿舍二层", caption: "上二层", destination: "campus_dorm_floor2" },
      H: { label: "办理宿舍入住", caption: "入住柜台", action: "check_in", description: "完成报到后，可在此办理入住并领取钥匙。" },
    },
  },
};

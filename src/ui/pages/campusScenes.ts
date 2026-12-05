import type { WorldAction } from "../../data/gameSaves";

type LocationAction = Extract<WorldAction["kind"], "register" | "check_in" | "meal" | "practice">;

export type CampusObject =
  | { label: string; caption: string; destination: string }
  | { label: string; caption: string; description: string; action?: LocationAction };

export interface CampusScenery {
  art: "fountain" | "planter" | "entrance" | "gate";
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
      "###############",
      "#.R...T...P...#",
      "#.gg.....gg...#",
      "#.gg..FFFgg...#",
      "#.....FIF.....#",
      "#.S.........C.#",
      "#....gg.gg....#",
      "#......@......#",
      "###############",
    ],
    objects: {
      R: { label: "前往新生报到大厅", caption: "报到大厅", destination: "campus_registration" },
      T: teaching,
      P: { label: "前往琴房楼", caption: "琴房楼", destination: "campus_practice" },
      S: { label: "前往学生活动中心", caption: "活动中心", destination: "campus_student_center" },
      C: canteen,
      I: { label: "看看喷泉", caption: "喷泉", description: "水从石盆中央落回池中。沿喷泉两侧都能绕到广场北面。" },
    },
    scenery: [
      { art: "planter", x: 2, y: 2, columns: 2, rows: 2 },
      { art: "planter", x: 9, y: 2, columns: 2, rows: 2 },
      { art: "planter", x: 5, y: 6, columns: 2, rows: 1 },
      { art: "planter", x: 8, y: 6, columns: 2, rows: 1 },
      { art: "fountain", x: 6, y: 3, columns: 3, rows: 2 },
      { art: "entrance", x: 1.33, y: 0, columns: 2.34, rows: 2 },
      { art: "entrance", x: 5.33, y: 0, columns: 2.34, rows: 2 },
      { art: "entrance", x: 9.33, y: 0, columns: 2.34, rows: 2 },
      { art: "entrance", x: 1.45, y: 4.1, columns: 2.1, rows: 1.9 },
      { art: "entrance", x: 11.45, y: 4.1, columns: 2.1, rows: 1.9 },
      { art: "gate", x: 5.75, y: 7.65, columns: 3.5, rows: 1.35 },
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
      "#......@......#",
      "#......G......#",
      "###############",
    ],
    objects: {
      G: gate,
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
      "#......@......#",
      "#......T......#",
      "###############",
    ],
    objects: {
      T: teaching,
      N: { label: "查看阅览区", caption: "阅览区", description: "书架之间留有通道。这里可以自由走动和查看馆内布置。" },
    },
  },
  campus_practice: {
    palette: "study",
    rows: [
      "###############",
      "#.....P.......#",
      "#..b.....b....#",
      "#.............#",
      "#..b.....b....#",
      "#......@......#",
      "#......G......#",
      "###############",
    ],
    objects: {
      G: gate,
      P: { label: "练习圆号", caption: "练习区", action: "practice", description: "带上圆号并完成报到后，可以开始练习。" },
    },
  },
  campus_student_center: {
    palette: "hall",
    rows: [
      "###############",
      "#......N......#",
      "#.bb.......bb.#",
      "#.............#",
      "#.bb.......bb.#",
      "#......@......#",
      "#......G......#",
      "###############",
    ],
    objects: {
      G: gate,
      N: { label: "查看活动公告栏", caption: "公告栏", description: "测试版开放场地探访，暂时没有可报名的活动。" },
    },
  },
  campus_canteen: {
    palette: "dining",
    rows: [
      "###############",
      "#.....M.....D.#",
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

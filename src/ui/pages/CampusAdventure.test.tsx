import { useState } from "react";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import openingMap from "../../../src-tauri/canon/opening-map-v1.json";
import type { ActionOffer, CurrentGame } from "../../data/gameSaves";
import { CampusAdventure } from "./CampusAdventure";
import { campusScenes, type CampusScene } from "./campusScenes";
import type { CampusDeskKind } from "./CampusDesk";

const guide = { guideEnabled: true, onGuideChange: () => {}, onDeskChange: () => {} };

const game: CurrentGame = {
  id: "slot-campus", revision: 1, pending: null, kannaMeeting: null,
  events: [], academicPlan: null, routes: [], offers: [], items: [], todos: [], openingGoal: null,
  openingProgress: { registered: false, housed: false },
  characterName: "白川光", birthDate: "2007-07-22", age: 18,
  systemTime: "2026-12-05T05:00:00Z",
  state: {
    worldTime: "2025-09-05T09:00:00+08:00", timezone: "Asia/Shanghai",
    locationId: "campus_gate", locationName: "学院正门", weather: "cloudy",
    dormId: "campus_room207", awakening: "not_awakened", walletMinor: 240000,
    currency: "SGY",
  },
};

it("keeps every campus map entrance reachable and aligned with Rust's routes", () => {
  const campusIds = openingMap.nodes.map(node => node.id)
    .filter(id => id !== "campus_dorm_floor2" && id !== "campus_room207");
  expect(Object.keys(campusScenes).sort()).toEqual(campusIds.sort());
  for (const [id, scene] of Object.entries(campusScenes)) {
    if (!scene) throw new Error(`Missing campus scene ${id}`);
    const tiles = scene.rows.join("");
    expect(scene.rows.every(row => row.length === scene.rows[0].length)).toBe(true);
    expect(tiles.match(/@/g)).toHaveLength(1);
    const origin = scene.rows.findIndex(row => row.includes("@"));
    const pending = [[scene.rows[origin].indexOf("@"), origin]];
    const visited = new Set<string>();
    const touchable = new Set<string>();
    while (pending.length) {
      const [x, y] = pending.pop()!;
      if (visited.has(`${x},${y}`)) continue;
      visited.add(`${x},${y}`);
      for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
        const tile = scene.rows[y + dy]?.[x + dx];
        if (tile === "." || tile === "@" || tile === "Y") pending.push([x + dx, y + dy]);
        else if (tile && tile in scene.objects) touchable.add(tile);
      }
    }
    expect([...touchable].sort(), id).toEqual(Object.keys(scene.objects).sort());
    for (const marker of Object.keys(scene.objects)) {
      expect(Array.from(tiles).filter(tile => marker === tile), `${id}/${marker}`).toHaveLength(1);
    }
    const doors = Object.values(scene.objects).flatMap(object => "destination" in object ? [object.destination] : []);
    const routes = openingMap.edges.flatMap(edge => edge.a === id ? [edge.b]
      : edge.bidirectional && edge.b === id ? [edge.a] : []);
    expect(doors.sort(), id).toEqual(routes.sort());
  }
});

it("walks around campus fixtures and lets F select only a nearby open route", async () => {
  const user = userEvent.setup();
  const onAction = vi.fn();
  const toRegistration: ActionOffer = {
    id: "move:campus_registration", action: { kind: "move", target: "campus_registration" },
    label: "前往新生报到大厅", costMinor: 0, seconds: 360, blocked: "抵达时目的地未开放",
  };
  const scene: CampusScene = {
    palette: "garden",
    rows: ["##########", "#R.......#", "#.gg.....#", "#..@.....#", "##########"],
    objects: { R: { label: toRegistration.label, caption: "报到大厅", destination: "campus_registration" } },
  };
  const { rerender } = render(<CampusAdventure {...guide} scene={scene} game={{ ...game, offers: [toRegistration] }}
    busy={false} onAction={onAction} />);
  const region = within(screen.getByRole("region", { name: "校园探索" }));
  const board = region.getByLabelText(/^校园步行地图/);
  expect(board).toHaveFocus();
  expect(board.querySelector(".hikari-sprite--up")).toBeInTheDocument();
  await user.keyboard("f{ArrowDown}{ArrowUp}");
  expect(board).toHaveAttribute("data-position", "3,3");
  await user.keyboard("{ArrowLeft>2/}");
  expect(board).toHaveAttribute("data-position", "1,3");
  expect(board.querySelector(".hikari-sprite--left")).toBeInTheDocument();
  await user.keyboard("{ArrowUp}f");
  expect(region.getByRole("status")).toHaveTextContent("抵达时目的地未开放");
  expect(onAction).not.toHaveBeenCalled();
  const open = { ...toRegistration, blocked: null };
  rerender(<CampusAdventure {...guide} scene={scene} game={{ ...game, offers: [open] }} busy={false} onAction={onAction} />);
  await user.keyboard("ef");
  expect(onAction).toHaveBeenCalledExactlyOnceWith(open);
});

it("returns to the corresponding campus entrance and respects restricted dorm access", async () => {
  const user = userEvent.setup();
  const onAction = vi.fn();
  const stairs: ActionOffer = {
    id: "move:campus_dorm_floor2", action: { kind: "move", target: "campus_dorm_floor2" },
    seconds: 180, costMinor: 0, label: "前往宿舍二层走廊", blocked: "完成入住后才可进入宿舍居住区",
  };
  render(<CampusAdventure {...guide} scene={campusScenes.campus_dorm!} from="campus_dorm_floor2"
    game={{ ...game, offers: [stairs], state: { ...game.state, locationName: "学生宿舍楼" } }}
    busy={false} onAction={onAction} />);
  expect(screen.getByRole("status")).toHaveTextContent("完成入住后才可进入宿舍居住区");
  await user.keyboard("f");
  expect(onAction).not.toHaveBeenCalled();
});

it("reads classroom wayfinding and returns focus to the map", async () => {
  const user = userEvent.setup();
  const onAction = vi.fn();
  render(<CampusAdventure {...guide} scene={campusScenes.campus_teaching!} game={game} busy={false} onAction={onAction} />);
  await user.keyboard("{ArrowUp>3/}{ArrowLeft}f");
  expect(screen.getByRole("region", { name: "查看教学指引" })).toHaveFocus();
  expect(screen.getByText("在「学业计划」查看当前存档日期的课程安排。")).toBeVisible();
  expect(onAction).not.toHaveBeenCalled();
  await user.keyboard("{Escape}");
  expect(screen.getByLabelText(/^校园步行地图/)).toHaveFocus();
});

it("lets the player examine the illustrated fountain without a save action", async () => {
  const user = userEvent.setup();
  const onAction = vi.fn();
  render(<CampusAdventure {...guide} scene={campusScenes.campus_gate!} game={game}
    busy={false} onAction={onAction} />);
  const board = screen.getByLabelText(/^校园步行地图/);
  expect(board.querySelector(".campus-scenery--fountain")).toHaveAttribute("aria-hidden", "true");
  await user.keyboard("{ArrowUp>3/}");
  expect(board).toHaveAttribute("data-position", "7,5");
  expect(screen.getByRole("status")).toHaveTextContent("F · 看看喷泉");
  await user.keyboard("f");
  expect(screen.getByRole("region", { name: "看看喷泉" })).toHaveFocus();
  expect(screen.getByText("水从石盆中央落回池中。沿喷泉两侧都能绕到广场北面。")).toBeVisible();
  expect(onAction).not.toHaveBeenCalled();
  await user.keyboard("{Escape}");
  expect(board).toHaveFocus();
});

function DeskPlaythrough({ current, onAction, busy = false }: {
  current: CurrentGame;
  onAction(offer: ActionOffer): void;
  busy?: boolean;
}) {
  const [desk, setDesk] = useState<CampusDeskKind>();
  return <CampusAdventure {...guide} desk={desk} onDeskChange={setDesk}
    scene={campusScenes[current.state.locationId]!} game={current} busy={busy} onAction={onAction} />;
}

it("lets the player read and cancel registration before explicitly confirming it", async () => {
  const user = userEvent.setup();
  const onAction = vi.fn();
  const register: ActionOffer = {
    id: "register", action: { kind: "register" }, label: "新生报到", seconds: 900,
    costMinor: 0, blocked: null,
  };
  const current: CurrentGame = {
    ...game, openingGoal: "register", offers: [register],
    state: { ...game.state, locationId: "campus_registration", locationName: "新生报到大厅" },
  };
  const { rerender } = render(<DeskPlaythrough current={current} onAction={onAction} />);
  await user.keyboard("{ArrowUp>3/}{ArrowLeft}f");
  const desk = screen.getByRole("region", { name: "报到柜台" });
  expect(desk).toHaveFocus();
  expect(within(desk).getByText("耗时 15 分钟 · 免费")).toBeVisible();
  expect(onAction).not.toHaveBeenCalled();
  await user.keyboard("{Escape}");
  const board = screen.getByLabelText(/^校园步行地图/);
  expect(board).toHaveFocus();
  expect(board).toHaveAttribute("data-position", "6,2");
  await user.keyboard("f");
  await user.click(screen.getByRole("button", { name: "确认报到" }));
  expect(onAction).toHaveBeenCalledExactlyOnceWith(register);
  expect(within(screen.getByRole("region", { name: "报到柜台" })).queryByText(/已完成/)).not.toBeInTheDocument();

  rerender(<DeskPlaythrough current={{
    ...current, openingGoal: "check_in", openingProgress: { registered: true, housed: false },
    offers: [{ ...register, blocked: "每档只可报到一次" }],
  }} onAction={onAction} />);
  expect(screen.getByText("新生报到已完成。接下来可以去宿舍楼办理入住。")).toBeVisible();
  expect(screen.queryByRole("button", { name: "确认报到" })).not.toBeInTheDocument();
});

it("shows dorm prerequisites and acknowledges a key only after loading it from the save", async () => {
  const user = userEvent.setup();
  const onAction = vi.fn();
  const checkIn: ActionOffer = {
    id: "check_in", action: { kind: "check_in" }, label: "办理宿舍入住", seconds: 600, costMinor: 0, blocked: null,
  };
  const current: CurrentGame = {
    ...game, openingGoal: "register",
    offers: [{ ...checkIn, blocked: "需完成报到，再到宿舍楼办理首次入住" }],
    state: { ...game.state, locationId: "campus_dorm", locationName: "学生宿舍楼" },
  };
  const { rerender } = render(<DeskPlaythrough current={current} onAction={onAction} />);
  await user.keyboard("{ArrowUp>3/}{ArrowLeft}f");
  const desk = within(screen.getByRole("region", { name: "宿舍服务台" }));
  expect(desk.getByRole("status")).toHaveTextContent("需完成报到");
  expect(desk.queryByRole("button", { name: "确认入住" })).not.toBeInTheDocument();
  expect(onAction).not.toHaveBeenCalled();
  const registered: CurrentGame = {
    ...current, offers: [checkIn], openingGoal: "check_in", openingProgress: { registered: true, housed: false },
  };
  rerender(<DeskPlaythrough current={registered} onAction={onAction} />);
  await user.click(desk.getByRole("button", { name: "确认入住" }));
  expect(onAction).toHaveBeenCalledExactlyOnceWith(checkIn);
  expect(desk.queryByText(/钥匙在随身物品里/)).not.toBeInTheDocument();
  rerender(<DeskPlaythrough current={{
    ...registered, openingGoal: null, openingProgress: { registered: true, housed: true },
    items: [{ id: "item_room207_key", name: "207宿舍钥匙", quantity: 1 }],
  }} onAction={onAction} />);
  expect(desk.getByRole("status")).toHaveTextContent("207 宿舍钥匙在随身物品里");
  expect(desk.queryByRole("button", { name: "确认入住" })).not.toBeInTheDocument();
});

const teachingMove: ActionOffer = {
  id: "move:campus_teaching", action: { kind: "move", target: "campus_teaching" },
  label: "前往主教学楼", seconds: 480, costMinor: 0, blocked: null,
};
const libraryMove: ActionOffer = {
  id: "move:campus_library", action: { kind: "move", target: "campus_library" },
  label: "前往图书馆", seconds: 300, costMinor: 0, blocked: null,
};
const libraryRoute = {
  destinationId: "campus_library", destinationName: "学院图书馆", seconds: 780,
  stops: ["主教学楼", "学院图书馆"], firstOfferId: teachingMove.id,
};

function WaypointPlaythrough({ current, onAction }: { current: CurrentGame; onAction(offer: ActionOffer): void }) {
  const [pin, setPin] = useState<{ id: string; name?: string }>();
  return <CampusAdventure {...guide} key={current.state.locationId}
    scene={campusScenes[current.state.locationId]!} game={current} busy={false} onAction={onAction}
    waypointId={pin?.id} waypointName={pin?.name}
    onWaypointChange={(id, name) => setPin(id ? { id, name } : undefined)} />;
}

it("pins a reachable destination without moving and follows its current legal first leg", async () => {
  const user = userEvent.setup();
  const onAction = vi.fn();
  const current: CurrentGame = { ...game, routes: [libraryRoute], offers: [teachingMove] };
  const { rerender } = render(<WaypointPlaythrough current={current} onAction={onAction} />);
  const picker = screen.getByLabelText("探索路标");
  await user.selectOptions(picker, "campus_library");
  expect(picker).toHaveValue("campus_library");
  expect(screen.getByText(/^下一站 教学楼/)).toBeVisible();
  expect(screen.getByLabelText(/^校园步行地图/).querySelector(".campus-tile--waypoint")).toHaveTextContent("教学楼");
  expect(onAction).not.toHaveBeenCalled();

  const inTeaching: CurrentGame = {
    ...current, state: { ...game.state, locationId: "campus_teaching", locationName: "主教学楼" },
    routes: [{ ...libraryRoute, seconds: 300, firstOfferId: libraryMove.id }], offers: [libraryMove],
  };
  rerender(<WaypointPlaythrough current={inTeaching} onAction={onAction} />);
  expect(screen.getByLabelText("探索路标")).toHaveValue("campus_library");
  expect(screen.getByText(/^下一站 图书馆/)).toBeVisible();
  rerender(<WaypointPlaythrough current={{
    ...inTeaching, offers: [{ ...libraryMove, blocked: "目的地已经关闭" }],
  }} onAction={onAction} />);
  expect(screen.getByText("暂时没有通往学院图书馆的开放路线")).toBeVisible();
  expect(screen.getByLabelText(/^校园步行地图/).querySelector(".campus-tile--waypoint")).toBeNull();
  rerender(<WaypointPlaythrough current={{ ...inTeaching, offers: [], routes: [] }} onAction={onAction} />);
  expect(screen.getByText("暂时没有通往学院图书馆的开放路线")).toBeVisible();
  expect(screen.getByLabelText("探索路标")).toHaveValue("campus_library");

  rerender(<WaypointPlaythrough current={{
    ...inTeaching, routes: [], offers: [],
    state: { ...inTeaching.state, locationId: "campus_library", locationName: "学院图书馆" },
  }} onAction={onAction} />);
  expect(screen.getByText("已到达 学院图书馆")).toBeVisible();
  await user.selectOptions(screen.getByLabelText("探索路标"), "");
  expect(screen.queryByText("已到达 学院图书馆")).not.toBeInTheDocument();
  expect(onAction).not.toHaveBeenCalled();
});

it("follows the player across a larger map, clamping the viewport at world edges", async () => {
  const user = userEvent.setup();
  const onAction = vi.fn();
  const floor = `#${".".repeat(23)}#`;
  const wall = "#".repeat(25);
  const scene: CampusScene = {
    palette: "garden",
    rows: [
      wall, `#@Y${".".repeat(21)}#`, ...Array<string>(9).fill(floor),
      `#${".".repeat(22)}D#`, wall,
    ],
    objects: { D: { label: "前往主教学楼", caption: "教学楼", destination: "campus_teaching" } },
  };
  render(<CampusAdventure {...guide} scene={scene} game={{ ...game, offers: [teachingMove] }}
    busy={false} onAction={onAction} />);
  const board = screen.getByLabelText(/^校园步行地图/);
  expect(board).toHaveAttribute("data-camera-origin", "0,0");
  expect(board.querySelector(".campus-world")).toHaveStyle({ width: `${100 * 25 / 15}%` });
  await user.keyboard("{ArrowRight}");
  expect(board).toHaveAttribute("data-position", "2,1");
  await user.keyboard("{ArrowRight>20/}{ArrowDown>10/}");
  expect(board).toHaveAttribute("data-position", "22,11");
  expect(board).toHaveAttribute("data-camera-origin", "10,4");
  expect(onAction).not.toHaveBeenCalled();
  await user.keyboard("f");
  expect(onAction).toHaveBeenCalledExactlyOnceWith(teachingMove);
});

it("shows the real library reading quote and submits the offered action only on interaction", async () => {
  const user = userEvent.setup();
  const onAction = vi.fn();
  const read: ActionOffer = {
    id: "read_library", action: { kind: "read_library" }, label: "在阅览区阅读",
    seconds: 1800, costMinor: 0, blocked: null,
  };
  const current: CurrentGame = {
    ...game, offers: [read],
    state: { ...game.state, locationId: "campus_library", locationName: "学院图书馆" },
  };
  render(<CampusAdventure {...guide} scene={campusScenes.campus_library!}
    game={current} busy={false} onAction={onAction} />);
  await user.keyboard("f");
  expect(onAction).not.toHaveBeenCalled();
  await user.keyboard("{ArrowUp}");
  expect(screen.getByRole("status")).toHaveTextContent("F · 在阅览区阅读 · 30 分钟");
  expect(onAction).not.toHaveBeenCalled();
  await user.keyboard("f");
  expect(onAction).toHaveBeenCalledExactlyOnceWith(read);
});

it("renders the classic plaza at 16 pixels per world cell without replacing its interaction rules", async () => {
  const fillRect = vi.fn();
  const context = { fillRect, fillStyle: "", imageSmoothingEnabled: true };
  const getContext = vi.spyOn(HTMLCanvasElement.prototype, "getContext")
    .mockReturnValue(context as unknown as CanvasRenderingContext2D);
  vi.stubGlobal("CanvasRenderingContext2D", class {});

  try {
    const user = userEvent.setup();
    const onAction = vi.fn();
    render(<CampusAdventure {...guide} scene={campusScenes.campus_gate!} game={game}
      busy={false} onAction={onAction} />);
    const board = screen.getByLabelText(/^校园步行地图/);
    const canvas = board.querySelector("canvas");
    expect(canvas).toBeVisible();
    expect(canvas).toHaveAttribute("width", "400");
    expect(canvas).toHaveAttribute("height", "208");
    expect(fillRect).toHaveBeenCalledWith(0, 0, 16, 16);
    expect(context.imageSmoothingEnabled).toBe(false);

    await user.keyboard("{ArrowUp>3/}");
    expect(board).toHaveAttribute("data-position", "7,5");
    expect(within(board).getByText("看看喷泉")).toBeVisible();
    expect(screen.getByRole("status")).toHaveTextContent("F · 看看喷泉");
    await user.keyboard("f");
    expect(screen.getByRole("region", { name: "看看喷泉" })).toHaveFocus();
    expect(onAction).not.toHaveBeenCalled();
  } finally {
    getContext.mockRestore();
    vi.unstubAllGlobals();
  }
});

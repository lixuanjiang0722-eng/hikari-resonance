import { useState } from "react";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import openingMap from "../../../src-tauri/canon/opening-map-v1.json";
import type { ActionOffer, CurrentGame } from "../../data/gameSaves";
import { CampusAdventure } from "./CampusAdventure";
import { campusScenes } from "./campusScenes";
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
        if (tile === "." || tile === "@") pending.push([x + dx, y + dy]);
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
  const scene = campusScenes.campus_gate!;
  const { rerender } = render(<CampusAdventure {...guide} scene={scene} game={{ ...game, offers: [toRegistration] }}
    busy={false} onAction={onAction} />);
  const region = within(screen.getByRole("region", { name: "校园探索" }));
  const board = region.getByLabelText(/^校园步行地图/);
  expect(board).toHaveFocus();
  expect(board.querySelector(".hikari-sprite--up")).toBeInTheDocument();
  await user.keyboard("f{ArrowDown}{ArrowUp}");
  expect(board).toHaveAttribute("data-position", "7,6");
  await user.keyboard("{ArrowLeft}");
  expect(board).toHaveAttribute("data-position", "7,6");
  expect(board.querySelector(".hikari-sprite--left")).toBeInTheDocument();
  await user.keyboard("{ArrowDown}{ArrowLeft>5/}{ArrowUp}");
  expect(board).toHaveAttribute("data-position", "2,6");
  await user.keyboard("{ArrowLeft}{ArrowUp>5/}f");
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

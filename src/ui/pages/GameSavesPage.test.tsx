import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { gameSaves, type SaveOverview } from "../../data/gameSaves";
import { GameSavesPage } from "./GameSavesPage";

vi.mock("../../data/gameSaves", () => ({
  gameSaves: { perform: vi.fn(), list: vi.fn(), create: vi.fn(), load: vi.fn(), save: vi.fn(), delete: vi.fn() },
}));

it("creates a slot, shows its opening, and requires confirmation for destructive actions", async () => {
  const opening = "2025-09-05T09:00:00+08:00";
  const systemTime = "2026-11-29T12:00:00Z";
  const empty: SaveOverview = { slots: [], active: null };
  const slot: SaveOverview["slots"][number] = {
    id: "slot-1", name: "我的开局", version: 1, compatible: true,
    createdAt: systemTime, savedAt: systemTime, worldTime: opening, timezone: "Asia/Shanghai",
  };
  const created: SaveOverview = {
    slots: [slot],
    active: {
      revision: 0, pending: null, events: [], kannaMeeting: null,
      academicPlan: {
        termStart: "2025-09-08", termEnd: "2025-12-26", today: "2025-09-05",
        courses: [{ id: "course_1", day: 1, start: "09:00", end: "10:30",
          title: "基础乐理与和声", locationName: "乐理与和声教室" }],
        next: { date: "2025-09-08", courseId: "course_1" },
        unreadableCount: 0,
      },
      routes: [{
        destinationId: "campus_registration", destinationName: "新生报到大厅", seconds: 360,
        stops: ["新生报到大厅"], firstOfferId: "move:campus_registration",
      }, {
        destinationId: "campus_library", destinationName: "学院图书馆", seconds: 780,
        stops: ["主教学楼", "学院图书馆"], firstOfferId: "move:campus_teaching",
      }],
      offers: [
        { id: "move:campus_registration", action: { kind: "move", target: "campus_registration" }, label: "前往报到大厅", seconds: 360, costMinor: 0, blocked: null },
        { id: "move:campus_teaching", action: { kind: "move", target: "campus_teaching" }, label: "前往主教学楼", seconds: 480, costMinor: 0, blocked: null },
        { id: "wait:one-day", action: { kind: "wait_one_day" }, label: "等待", seconds: 86400, costMinor: 0, blocked: null },
      ], id: slot.id, characterName: "白川光", birthDate: "2007-07-22", age: 18, systemTime,
      state: { worldTime: opening, timezone: slot.timezone, locationId: "campus_gate", locationName: "学院正门",
        weather: "cloudy", dormId: "campus_room207", awakening: "not_awakened", walletMinor: 240000, currency: "SGY" },
      items: [], todos: ["新生报到", "宿舍入住"], openingGoal: "register", openingProgress: { registered: false, housed: false },
    },
  };
  vi.mocked(gameSaves.list).mockResolvedValueOnce(empty).mockResolvedValue(created);
  const user = userEvent.setup();
  render(<GameSavesPage />);
  await screen.findByText("还没有新游戏存档。");
  await user.type(screen.getByLabelText("存档名称"), "我的开局");
  await user.click(screen.getByRole("button", { name: "新游戏" }));
  expect(await screen.findByText("学院正门")).toBeInTheDocument();
  expect(gameSaves.create).toHaveBeenCalledWith(expect.stringMatching(/^[a-f0-9-]{36}$/), "我的开局", undefined);
  expect(screen.getByText("白川光 · 18 岁（2007-07-22）")).toBeInTheDocument();
  const study = within(screen.getByRole("region", { name: "学业计划" }));
  expect(study.getByText("下一节拟定课程").parentElement).toHaveTextContent(
    "2025-09-08 09:00–10:30 · 基础乐理与和声 · 乐理与和声教室",
  );
  expect(vi.mocked(gameSaves.perform)).not.toHaveBeenCalled();
  const active = created.active!;
  vi.mocked(gameSaves.list).mockResolvedValueOnce({
    ...created,
    active: {
      ...active,
      events: [{ id: "allowance:2025-10", label: "家庭生活费到账",
        worldTime: "2025-10-01T00:00:00+08:00", costMinor: 0, creditMinor: 180000 }],
    },
  });
  expect(screen.getByRole("region", { name: "校园探索" })).toBeVisible();
  expect(screen.getByText("行动菜单与路线").closest("details")).not.toHaveAttribute("open");
  const map = screen.getByLabelText(/^校园步行地图/);
  const trail = screen.getByRole("button", { name: "路线指引" });
  expect(map).toHaveFocus();
  expect(map.compareDocumentPosition(screen.getByRole("button", { name: "新游戏" }))
    & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(screen.getByText("报到大厅", { selector: ".campus-tile--waypoint .campus-marker" })).toBeVisible();
  expect(map.querySelectorAll(".campus-tile--path .campus-route-step").length).toBeGreaterThan(0);
  expect(map.querySelector(".campus-tile--green .campus-route-step, .campus-tile--fountain .campus-route-step")).toBeNull();
  await user.click(trail);
  expect(trail).toHaveAttribute("aria-pressed", "false");
  expect(map.querySelector(".campus-route-step")).toBeNull();
  expect(map).toHaveFocus();
  await user.keyboard("{ArrowLeft>6/}{ArrowUp>6/}f");
  await screen.findByText("已完成：前往报到大厅");
  expect(screen.getByText(/家庭生活费到账 · 入账 1800.00 SGY/)).toBeInTheDocument();
  expect(gameSaves.perform).toHaveBeenCalledWith(slot.id, expect.any(String), 0,
    { kind: "move", target: "campus_registration" });
  await user.click(screen.getByText("行动菜单与路线"));
  await user.click(screen.getByRole("button", { name: "等待 · 24 小时" }));
  await screen.findByText("已完成：等待");
  expect(gameSaves.perform).toHaveBeenLastCalledWith(slot.id, expect.any(String), 0,
    { kind: "wait_one_day" });
  const routes = within(screen.getByRole("region", { name: "校园路线" }));
  await user.selectOptions(routes.getByLabelText("规划校园路线"), "campus_library");
  expect(routes.getByText("主教学楼 → 学院图书馆 · 预计 13 分钟")).toBeVisible();
  expect(gameSaves.perform).toHaveBeenCalledTimes(2);
  await user.click(routes.getByRole("button", { name: "下一段 · 前往主教学楼（8 分钟）" }));
  await screen.findByText("已完成：前往主教学楼");
  expect(gameSaves.perform).toHaveBeenLastCalledWith(slot.id, expect.any(String), 0,
    { kind: "move", target: "campus_teaching" });
  await user.click(screen.getByRole("button", { name: "保存游戏" }));
  expect(await screen.findByText("已保存")).toBeInTheDocument();
  expect(gameSaves.save).toHaveBeenCalledWith(slot.id);
  await user.click(screen.getByRole("button", { name: "重新开始" }));
  const dialog = within(screen.getByRole("dialog"));
  expect(gameSaves.create).toHaveBeenCalledTimes(1);
  await user.click(dialog.getByRole("button", { name: "确认重新开始" }));
  await screen.findByText("已重新开始，原存档已保留");
  expect(gameSaves.create).toHaveBeenLastCalledWith(expect.any(String), "我的开局 · 重开", slot.id);
  await user.click(screen.getByRole("button", { name: /^删除$/ }));
  expect(gameSaves.delete).not.toHaveBeenCalled();
  await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "取消" }));
  expect(gameSaves.delete).not.toHaveBeenCalled();
  await user.click(screen.getByRole("button", { name: /^删除$/ }));
  vi.mocked(gameSaves.list).mockResolvedValueOnce(empty);
  await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "确认删除" }));
  await screen.findByText("已删除存档");
  expect(gameSaves.delete).toHaveBeenCalledWith(slot.id);
});

it("keeps other world actions off the screen during the 207 conversation", async () => {
  const opening = "2025-09-05T09:55:00+08:00";
  const loaded: SaveOverview = {
    slots: [{ id: "room-slot", name: "207", version: 1, compatible: true,
      createdAt: opening, savedAt: opening, worldTime: opening, timezone: "Asia/Shanghai" }],
    active: {
      id: "room-slot", revision: 8, kannaMeeting: null, pending: null,
      characterName: "白川光", birthDate: "2007-07-22", age: 18, systemTime: opening,
      academicPlan: null, routes: [], events: [], items: [], todos: [], openingGoal: null,
      openingProgress: { registered: true, housed: true },
      state: {
        locationId: "campus_room207", locationName: "207 宿舍", worldTime: opening,
        timezone: "Asia/Shanghai", dormId: "campus_room207", weather: "cloudy",
        awakening: "not_awakened", walletMinor: 240000, currency: "SGY",
      },
      offers: [
        { id: "wait", action: { kind: "wait" }, label: "等待", seconds: 1800, costMinor: 0, blocked: null },
        { id: "meet_kanna", action: { kind: "meet_kanna", target: "introduce" }, label: "自我介绍",
          seconds: 60, costMinor: 0, blocked: null },
      ],
    },
  };
  vi.mocked(gameSaves.list).mockResolvedValue(loaded);
  const user = userEvent.setup();
  render(<GameSavesPage />);
  const menu = await screen.findByText("行动菜单与路线");
  await user.click(menu);
  expect(screen.getByRole("button", { name: "等待 · 30 分钟" })).toBeVisible();

  await user.click(screen.getByLabelText(/^207 宿舍地图/));
  await user.keyboard("{ArrowUp}{ArrowRight>4/}f");
  expect(screen.getByRole("region", { name: "栞奈的对话" })).toHaveFocus();
  expect(screen.queryByText("行动菜单与路线")).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "等待 · 30 分钟" })).not.toBeInTheDocument();

  await user.keyboard("{Escape}");
  expect(screen.getByText("行动菜单与路线")).toBeVisible();
  expect(screen.getByLabelText(/^207 宿舍地图/)).toHaveFocus();
});

it("keeps a pinned destination while the player walks to a different campus scene", async () => {
  const opening = "2025-09-05T09:00:00+08:00";
  const slot = { id: "route-slot", name: "校园散步", version: 1, compatible: true,
    createdAt: opening, savedAt: opening, worldTime: opening, timezone: "Asia/Shanghai" };
  const gate: NonNullable<SaveOverview["active"]> = {
    id: slot.id, revision: 0, kannaMeeting: null, pending: null,
    characterName: "白川光", birthDate: "2007-07-22", age: 18, systemTime: opening,
    academicPlan: null, events: [], items: [], todos: [], openingGoal: null,
    openingProgress: { registered: true, housed: true },
    state: {
      locationId: "campus_gate", locationName: "学院正门", worldTime: opening,
      timezone: slot.timezone, dormId: "campus_room207", weather: "cloudy",
      awakening: "not_awakened", walletMinor: 240000, currency: "SGY",
    },
    offers: [{ id: "move:campus_teaching", action: { kind: "move", target: "campus_teaching" },
      label: "前往主教学楼", seconds: 480, costMinor: 0, blocked: null }],
    routes: [{ destinationId: "campus_library", destinationName: "学院图书馆", seconds: 780,
      stops: ["主教学楼", "学院图书馆"], firstOfferId: "move:campus_teaching" }],
  };
  vi.mocked(gameSaves.list).mockResolvedValueOnce({ slots: [slot], active: gate }).mockResolvedValue({
    slots: [slot], active: {
      ...gate, revision: 1, state: { ...gate.state, locationId: "campus_teaching", locationName: "主教学楼" },
      offers: [{ id: "move:campus_library", action: { kind: "move", target: "campus_library" },
        label: "前往学院图书馆", seconds: 300, costMinor: 0, blocked: null }],
      routes: [{ ...gate.routes[0], seconds: 300, stops: ["学院图书馆"], firstOfferId: "move:campus_library" }],
    },
  });
  const user = userEvent.setup();
  render(<GameSavesPage />);
  const picker = await screen.findByLabelText("探索路标");
  await user.selectOptions(picker, "campus_library");
  const board = screen.getByLabelText(/^校园步行地图/);
  expect(board).toHaveFocus();
  expect(screen.getByText("下一站 教学楼 · 共约 13 分钟")).toBeVisible();

  await user.keyboard("{ArrowRight>13/}{ArrowUp>4/}");
  expect(board).toHaveAttribute("data-position", "20,3");
  expect(board).toHaveAttribute("data-camera-origin", "10,0");
  await user.keyboard("f");
  expect(await screen.findByRole("heading", { name: "主教学楼" })).toBeVisible();
  expect(screen.getByLabelText("探索路标")).toHaveValue("campus_library");
  expect(screen.getByText("下一站 图书馆 · 共约 5 分钟")).toBeVisible();
  expect(gameSaves.perform).toHaveBeenLastCalledWith(slot.id, expect.any(String), 0,
    { kind: "move", target: "campus_teaching" });
});

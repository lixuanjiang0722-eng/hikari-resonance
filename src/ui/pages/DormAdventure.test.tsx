import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import type { ActionOffer, CurrentGame } from "../../data/gameSaves";
import { DormAdventure } from "./DormAdventure";

const door: ActionOffer = {
  id: "move:campus_room207", action: { kind: "move", target: "campus_room207" },
  label: "前往207宿舍", seconds: 120, costMinor: 0, blocked: null,
};
const greeting: ActionOffer = {
  id: "meet_kanna", action: { kind: "meet_kanna", target: "introduce" },
  label: "自我介绍", seconds: 60, costMinor: 0, blocked: null,
};
const askAboutCharm: ActionOffer = {
  ...greeting, action: { kind: "meet_kanna", target: "ask_about_charm" },
  label: "问问挂件",
};

function sceneGame(offers: ActionOffer[], kannaMeeting: CurrentGame["kannaMeeting"] = null): CurrentGame {
  return {
    id: "slot", characterName: "白川光", birthDate: "2007-07-22", age: 18,
    systemTime: "2026-12-05T00:00:00Z", revision: 1, offers, kannaMeeting,
    routes: [], pending: null, events: [], items: [], todos: [], openingGoal: null, academicPlan: null,
    openingProgress: { registered: false, housed: false },
    state: {
      worldTime: "2025-09-05T10:00:00+08:00", timezone: "Asia/Shanghai",
      locationId: "campus_room207", locationName: "207宿舍", weather: "cloudy",
      dormId: "campus_room207", awakening: "not_awakened", walletMinor: 240000, currency: "SGY",
    },
  };
}

it("walks to the room door with collision and commits entry only after interacting", async () => {
  const user = userEvent.setup();
  const onAction = vi.fn();
  render(<DormAdventure location="campus_dorm_floor2" game={sceneGame([door])} busy={false} onAction={onAction} />);
  const map = screen.getByLabelText(/^宿舍二层地图/);
  expect(map).toHaveFocus();
  await user.keyboard("{ArrowLeft}");
  expect(map).toHaveAttribute("data-position", "2,4");
  await user.keyboard("{ArrowUp>2/}{ArrowRight>8/}");
  expect(map).toHaveAttribute("data-position", "10,2");
  expect(map.querySelector(".dorm-field")).toBeInTheDocument();
  expect(map.querySelector("[data-dorm-actor='hikari'] .hikari-sprite--right")).toBeInTheDocument();
  expect(onAction).not.toHaveBeenCalled();
  expect(screen.getByRole("status")).toHaveTextContent("F · 进入 207");
  await user.keyboard("e");
  expect(onAction).not.toHaveBeenCalled();
  await user.keyboard("f");
  expect(onAction).toHaveBeenCalledExactlyOnceWith(door);
});

it("offers an illustrated encounter and returns to the same tile when leaving before choosing", async () => {
  const user = userEvent.setup();
  const onAction = vi.fn();
  const onConversationChange = vi.fn();
  render(<DormAdventure location="campus_room207" game={sceneGame([greeting, askAboutCharm])}
    busy={false} onAction={onAction} onConversationChange={onConversationChange} />);
  expect(screen.getByLabelText(/^207 宿舍地图/).querySelector("[data-dorm-actor='kanna']")).toBeInTheDocument();
  await user.keyboard("{ArrowUp}{ArrowRight>4/}f");
  const dialog = screen.getByRole("region", { name: "栞奈的对话" });
  expect(dialog).toHaveFocus();
  expect(dialog.querySelector(".dorm-encounter-backdrop")).toBeInTheDocument();
  expect(screen.queryByLabelText(/^207 宿舍地图/)).not.toBeInTheDocument();
  expect(within(dialog).getByRole("group", { name: "选择白川光的回应" })).toBeVisible();
  expect(within(dialog).getByRole("button", { name: /我是白川光/ })).toBeVisible();
  expect(within(dialog).getByRole("button", { name: /游戏挂件/ })).toBeVisible();
  await user.keyboard("{ArrowLeft>3/}f{Enter}{Escape}");
  const map = screen.getByLabelText(/^207 宿舍地图/);
  expect(map).toHaveFocus();
  expect(map).toHaveAttribute("data-position", "9,3");
  expect(onAction).not.toHaveBeenCalled();
  expect(onConversationChange.mock.calls).toEqual([[true], [false]]);
});

it("saves only the chosen line, waits for the save, and replays without another write", async () => {
  const user = userEvent.setup();
  const onAction = vi.fn();
  const onConversationChange = vi.fn();
  const current = sceneGame([greeting, askAboutCharm]);
  const { rerender } = render(<DormAdventure location="campus_room207" game={current}
    busy={false} onAction={onAction} onConversationChange={onConversationChange} />);
  await user.keyboard("{ArrowUp}{ArrowRight>4/}f");
  const dialog = within(screen.getByRole("region", { name: "栞奈的对话" }));
  expect(onAction).not.toHaveBeenCalled();
  await user.click(dialog.getByRole("button", { name: /游戏挂件/ }));
  expect(onAction).toHaveBeenCalledExactlyOnceWith(askAboutCharm);
  expect(dialog.queryByText("初次见面已记入存档")).not.toBeInTheDocument();
  rerender(<DormAdventure location="campus_room207" game={current}
    busy={true} onAction={onAction} onConversationChange={onConversationChange} />);
  expect(dialog.getByRole("button", { name: "回到地图" })).toBeDisabled();
  expect(dialog.getByRole("button", { name: /我是白川光/ })).toBeDisabled();
  await user.keyboard("{Escape}");
  expect(screen.getByRole("region", { name: "栞奈的对话" })).toBeVisible();
  const saved = sceneGame([], {
    choice: "ask_about_charm", worldTime: "2025-09-05T10:01:00+08:00",
  });
  rerender(<DormAdventure location="campus_room207" game={saved}
    busy={false} onAction={onAction} onConversationChange={onConversationChange} />);
  expect(screen.getByRole("region", { name: "栞奈的对话" })).toHaveFocus();
  expect(dialog.getByText("初次见面已记入存档")).toBeVisible();
  expect(dialog.getByText(/我还差一个结局/)).toBeVisible();
  await user.click(dialog.getByRole("button", { name: "回到地图" }));
  const map = screen.getByLabelText(/^207 宿舍地图/);
  expect(map).toHaveFocus();
  expect(map).toHaveAttribute("data-position", "9,3");
  await user.click(screen.getByRole("button", { name: "回看初次见面" }));
  const replay = within(screen.getByRole("region", { name: "栞奈的对话" }));
  expect(replay.getByText(/我还差一个结局/)).toBeVisible();
  expect(replay.queryByRole("group", { name: "选择白川光的回应" })).not.toBeInTheDocument();
  await user.keyboard("{Escape}");
  expect(screen.getByLabelText(/^207 宿舍地图/)).toHaveFocus();
  expect(onAction).toHaveBeenCalledTimes(1);
  expect(onConversationChange.mock.calls).toEqual([[true], [false], [true], [false]]);
});

it("does not stage a conversation when the encounter offer is blocked", async () => {
  const user = userEvent.setup();
  const onAction = vi.fn();
  const onConversationChange = vi.fn();
  render(<DormAdventure location="campus_room207" game={sceneGame([{
    ...greeting, blocked: "栞奈暂时不在宿舍",
  }])} busy={false} onAction={onAction} onConversationChange={onConversationChange} />);
  expect(screen.getByLabelText(/^207 宿舍地图/).querySelector("[data-dorm-actor='kanna']")).not.toBeInTheDocument();
  await user.keyboard("{ArrowUp}{ArrowRight>4/}f");
  expect(screen.getByLabelText(/^207 宿舍地图/)).toHaveFocus();
  expect(screen.queryByRole("region", { name: "栞奈的对话" })).not.toBeInTheDocument();
  expect(onAction).not.toHaveBeenCalled();
  expect(onConversationChange).not.toHaveBeenCalled();
});

it("keeps checking the notice on the corridor map", async () => {
  const user = userEvent.setup();
  const onAction = vi.fn();
  const onConversationChange = vi.fn();
  render(<DormAdventure location="campus_dorm_floor2" game={sceneGame([])}
    busy={false} onAction={onAction} onConversationChange={onConversationChange} />);
  await user.keyboard("{ArrowRight>2/}f");
  expect(screen.getByRole("region", { name: "走廊公告" })).toHaveFocus();
  expect(screen.getByLabelText(/^宿舍二层地图/)).toBeVisible();
  await user.keyboard("{Escape}");
  expect(screen.getByLabelText(/^宿舍二层地图/)).toHaveFocus();
  expect(onAction).not.toHaveBeenCalled();
  expect(onConversationChange).not.toHaveBeenCalled();
});

it("returns from 207 beside the authored corridor entrance", async () => {
  const user = userEvent.setup();
  const onAction = vi.fn();
  render(<DormAdventure location="campus_dorm_floor2" from="campus_room207"
    game={sceneGame([door])} busy={false} onAction={onAction} />);

  const map = screen.getByLabelText(/^宿舍二层地图/);
  expect(map).toHaveFocus();
  expect(map).toHaveAttribute("data-position", "10,2");
  expect(screen.getByRole("status")).toHaveTextContent("F · 进入 207");
  await user.keyboard("f");
  expect(onAction).toHaveBeenCalledExactlyOnceWith(door);
});

it("keeps the stairs locked when the passage offer is blocked", async () => {
  const user = userEvent.setup();
  const onAction = vi.fn();
  const stairs: ActionOffer = {
    id: "move:campus_dorm", action: { kind: "move", target: "campus_dorm" },
    label: "走下楼梯", seconds: 60, costMinor: 0, blocked: "暂时无法离开",
  };
  render(<DormAdventure location="campus_dorm_floor2" from="campus_dorm"
    game={sceneGame([stairs])} busy={false} onAction={onAction} />);

  const map = screen.getByLabelText(/^宿舍二层地图/);
  expect(map).toHaveAttribute("data-position", "2,4");
  expect(screen.getByRole("status")).toHaveTextContent("暂时无法离开");
  await user.keyboard("{ArrowLeft}f");
  expect(map).toHaveAttribute("data-position", "2,4");
  expect(onAction).not.toHaveBeenCalled();
});

it("blocks movement at the authored bookshelf footprint", async () => {
  const user = userEvent.setup();
  const onAction = vi.fn();
  render(<DormAdventure location="campus_room207" game={sceneGame([])} busy={false} onAction={onAction} />);

  const map = screen.getByLabelText(/^207 宿舍地图/);
  await user.keyboard("{ArrowUp}{ArrowRight>2/}{ArrowUp}");
  expect(map).toHaveAttribute("data-position", "7,3");
  expect(onAction).not.toHaveBeenCalled();
});

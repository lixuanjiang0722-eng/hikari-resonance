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
  expect(map.querySelector(".hikari-sprite--right")).toBeInTheDocument();
  expect(onAction).not.toHaveBeenCalled();
  expect(screen.getByRole("status")).toHaveTextContent("F · 进入 207");
  await user.keyboard("e");
  expect(onAction).not.toHaveBeenCalled();
  await user.keyboard("f");
  expect(onAction).toHaveBeenCalledExactlyOnceWith(door);
});

it("waits for the player to choose a line and shows the saved conversation", async () => {
  const user = userEvent.setup();
  const onAction = vi.fn();
  const { rerender } = render(<DormAdventure location="campus_room207" game={sceneGame([greeting])}
    busy={false} onAction={onAction} />);
  await user.keyboard("{ArrowUp}{ArrowRight>4/}f");
  const dialog = within(screen.getByRole("region", { name: "栞奈的对话" }));
  expect(onAction).not.toHaveBeenCalled();
  await user.click(dialog.getByRole("button", { name: /我是白川光/ }));
  expect(onAction).toHaveBeenCalledExactlyOnceWith(greeting);
  rerender(<DormAdventure location="campus_room207" game={sceneGame([], {
    choice: "introduce", worldTime: "2025-09-05T10:01:00+08:00",
  })} busy={false} onAction={onAction} />);
  expect(dialog.getByText("初次见面已记入存档")).toBeVisible();
  expect(dialog.getByText(/我的东西挡在过道上了/)).toBeVisible();
  await user.click(dialog.getByRole("button", { name: "回到地图" }));
  expect(screen.getByRole("button", { name: "回看初次见面" })).toBeVisible();
  expect(screen.getByLabelText(/^207 宿舍地图/)).toHaveFocus();
});

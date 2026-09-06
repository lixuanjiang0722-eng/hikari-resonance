import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { invoke } from "@tauri-apps/api/core";
import { App } from "./App";

vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn() }));

describe("app navigation with Reality Tasks", () => {
  beforeEach(() => {
    vi.mocked(invoke).mockImplementation(async (command) => {
      if (command === "list_reality_tasks") return [];
      if (command === "get_world_status") return {
        systemTimestamp: "2026-09-06T01:00:00.000Z", worldTimestamp: "2026-09-06T01:00:00.000Z",
        timezone: "Asia/Shanghai", utcOffsetMinutes: 480, worldId: "world-local",
        canonWorldId: "world-canon", worldDisplayName: "测试世界", canonVersion: "0.1.0",
        clockStatus: "RUNNING", clockRate: 1, debugTimeShiftSeconds: 0,
        anchorSystemTimestamp: "2026-09-06T01:00:00.000Z", anchorWorldTimestamp: "2026-09-06T01:00:00.000Z",
        previousOpenSystemTimestamp: null, lastOpenSystemTimestamp: "2026-09-06T01:00:00.000Z",
        lastSimulatedWorldTimestamp: "2026-09-06T01:00:00.000Z", pendingEvents: 0,
        databaseStatus: "READY", canon: { loaded: true, message: "Loaded", entityCount: 3 },
      };
      throw new Error(`Unexpected command: ${command}`);
    });
  });

  it("opens Tasks through existing navigation and preserves all other pages", async () => {
    const user = userEvent.setup();
    render(<App />);
    expect(await screen.findByText("Database Ready")).toBeInTheDocument();
    const navigation = within(screen.getByRole("navigation"));
    await user.click(navigation.getByRole("button", { name: /任务/ }));
    expect(await screen.findByText("暂无任务")).toBeInTheDocument();
    expect(invoke).toHaveBeenCalledWith("list_reality_tasks");
    for (const [label, title] of [
      ["对话", "对话"], ["日历", "日历"], ["练习", "圆号练习"],
      ["角色", "角色"], ["控制台", "控制台"], ["设置", "设置"],
    ]) {
      await user.click(navigation.getByRole("button", { name: new RegExp(label) }));
      expect(screen.getByRole("heading", { level: 1, name: title })).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "创建任务" })).not.toBeInTheDocument();
    }
    await user.click(navigation.getByRole("button", { name: /今日/ }));
    expect(screen.getByText("Database Ready")).toBeInTheDocument();
    expect(screen.getByText("Clock RUNNING")).toBeInTheDocument();
  });
});

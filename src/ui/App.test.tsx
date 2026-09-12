import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { invoke } from "@tauri-apps/api/core";
import { App } from "./App";
import type { AppPreferences, AppSettings } from "../domain/settings";
import { formatTimestamp } from "./formatters/dateTime";

vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn() }));

let storedSettings: AppSettings;
let failSettingsRead = false;
let failSettingsWrite = false;
const storedTask = {
  id: "task-present", title: "保留的任务", description: null, category: "study", priority: "medium",
  status: "completed", createdAt: "2026-09-06T06:35:00.000Z", updatedAt: "2026-09-06T07:35:00.000Z",
  completedAt: "2026-09-06T07:35:00.000Z",
};

describe("app navigation with Reality Tasks", () => {
  beforeEach(() => {
    failSettingsRead = false;
    failSettingsWrite = false;
    storedSettings = {
      startupPage: "home", timeFormat: "24h", reduceMotion: false,
      createdAt: "2026-09-06T01:00:00.000Z", updatedAt: "2026-09-06T01:00:00.000Z",
    };
    vi.mocked(invoke).mockReset();
    vi.mocked(invoke).mockImplementation(async (command, args) => {
      if (command === "get_app_settings") {
        if (failSettingsRead) throw new Error("database unavailable");
        return storedSettings;
      }
      if (command === "update_app_settings") {
        if (failSettingsWrite) throw new Error("write failed");
        storedSettings = { ...storedSettings, ...(args as { input: AppPreferences }).input };
        return storedSettings;
      }
      if (command === "list_reality_tasks") return [];
      if (command === "get_runtime_foundation") return {
        character: { id: "hikari", name: "白川光", display_name: "Shirakawa Hikari", description: "French horn student", created_at: "2026-09-12T00:00:00Z" },
        app_version: "0.1.0", database_status: "READY", character_count: 1,
      };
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
    expect(navigation.getAllByRole("button").map(button => button.textContent?.slice(1))).toEqual(["今日", "相处", "生活", "成长", "设置", "开发者"]);
    await user.click(navigation.getByRole("button", { name: "相处" }));
    expect(await screen.findByText("Shirakawa Hikari")).toBeInTheDocument();
    expect(screen.getByText("French horn student")).toBeInTheDocument();
    expect(screen.getByRole("textbox")).toBeDisabled();
    await user.click(navigation.getByRole("button", { name: "开发者" }));
    expect(await screen.findByText("Current character count")).toBeInTheDocument();
    expect(screen.getByText("1")).toBeInTheDocument();
    expect(screen.getByText("READY")).toBeInTheDocument();
    await user.click(navigation.getByRole("button", { name: /生活/ }));
    expect(await screen.findByText("暂无任务")).toBeInTheDocument();
    expect(invoke).toHaveBeenCalledWith("list_reality_tasks");
    for (const [label, title] of [
      ["相处", "相处"], ["成长", "成长"], ["开发者", "开发者"], ["设置", "设置"],
    ]) {
      await user.click(navigation.getByRole("button", { name: new RegExp(label) }));
      expect(screen.getByRole("heading", { level: 1, name: title })).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "创建任务" })).not.toBeInTheDocument();
    }
    await user.click(navigation.getByRole("button", { name: /今日/ }));
    expect(screen.getByText("Database Ready")).toBeInTheDocument();
    expect(screen.getByText("Clock RUNNING")).toBeInTheDocument();
  });

  it("loads saved startup preferences on mount and after a full remount", async () => {
    storedSettings = { ...storedSettings, startupPage: "tasks", timeFormat: "12h", reduceMotion: true };
    const first = render(<App />);
    expect(await screen.findByText("暂无任务")).toBeInTheDocument();
    expect(screen.getByRole("main")).toHaveAttribute("data-reduce-motion", "true");
    first.unmount();
    render(<App />);
    expect(await screen.findByText("暂无任务")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /设置/ }));
    expect(await screen.findByLabelText("启动页面")).toHaveValue("tasks");
    expect(screen.getByLabelText("时间显示")).toHaveValue("12h");
    expect(screen.getByLabelText("减少动态效果")).toBeChecked();
  });

  it("applies saved format/motion in World Status and Tasks, leaving navigation to the user until restart", async () => {
    const user = userEvent.setup();
    const first = render(<App />);
    await screen.findByText("Database Ready");
    await user.click(screen.getByRole("button", { name: /设置/ }));
    await user.selectOptions(await screen.findByLabelText("启动页面"), "tasks");
    await user.selectOptions(screen.getByLabelText("时间显示"), "12h");
    await user.click(screen.getByLabelText("减少动态效果"));
    expect(screen.getByRole("main")).toHaveAttribute("data-reduce-motion", "false");
    await user.click(screen.getByRole("button", { name: "保存设置" }));
    await waitFor(() => expect(screen.getByRole("main")).toHaveAttribute("data-reduce-motion", "true"));
    expect(screen.getByRole("heading", { level: 1, name: "设置" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /今日/ }));
    expect(screen.getAllByText(formatTimestamp("2026-09-06T01:00:00.000Z", "Asia/Shanghai", "12h")).length).toBeGreaterThan(0);

    const base = vi.mocked(invoke).getMockImplementation()!;
    vi.mocked(invoke).mockImplementation(async (command, args, options) =>
      command === "list_reality_tasks" ? [storedTask] : base(command, args, options));
    await user.click(screen.getByRole("button", { name: /生活/ }));
    await screen.findByRole("heading", { name: "保留的任务" });
    expect(screen.getByText(formatTimestamp(storedTask.createdAt, null, "12h", "compact"))).toBeInTheDocument();
    first.unmount();
    render(<App />);
    expect(await screen.findByRole("heading", { name: "保留的任务" })).toBeInTheDocument();
  });

  it("falls back to home and keeps World Status available when settings cannot be read", async () => {
    failSettingsRead = true;
    render(<App />);
    expect(await screen.findByText("Database Ready")).toBeInTheDocument();
    expect(await screen.findByText("应用设置暂不可用")).toBeInTheDocument();
    expect(screen.getByRole("main")).toHaveAttribute("data-reduce-motion", "false");
    expect(screen.getByRole("heading", { level: 1, name: "世界正在继续" })).toBeInTheDocument();
  });

  it("does not navigate away from an explicit user choice when the startup read arrives late", async () => {
    const base = vi.mocked(invoke).getMockImplementation()!;
    let resolveSettings!: (value: AppSettings) => void;
    const pending = new Promise<AppSettings>((resolve) => { resolveSettings = resolve; });
    vi.mocked(invoke).mockImplementation(async (command, args, options) =>
      command === "get_app_settings" ? pending : base(command, args, options));
    render(<App />);
    await userEvent.click(screen.getByRole("button", { name: /设置/ }));
    await act(async () => resolveSettings({ ...storedSettings, startupPage: "tasks" }));
    expect(await screen.findByLabelText("启动页面")).toHaveValue("tasks");
    expect(screen.getByRole("heading", { level: 1, name: "设置" })).toBeInTheDocument();
  });

  it("re-reads authoritative preferences after a failed save and allows retry", async () => {
    const user = userEvent.setup();
    render(<App />);
    await screen.findByText("Database Ready");
    await user.click(screen.getByRole("button", { name: /设置/ }));
    await user.click(await screen.findByLabelText("减少动态效果"));
    failSettingsWrite = true;
    const readsBefore = vi.mocked(invoke).mock.calls.filter(([command]) => command === "get_app_settings").length;
    await user.click(screen.getByRole("button", { name: "保存设置" }));
    await waitFor(() => expect(vi.mocked(invoke).mock.calls.filter(([command]) => command === "get_app_settings").length).toBeGreaterThan(readsBefore));
    expect(screen.getByRole("main")).toHaveAttribute("data-reduce-motion", "false");
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    failSettingsWrite = false;
    await user.click(screen.getByRole("button", { name: "保存设置" }));
    await waitFor(() => expect(screen.getByRole("main")).toHaveAttribute("data-reduce-motion", "true"));
  });
});

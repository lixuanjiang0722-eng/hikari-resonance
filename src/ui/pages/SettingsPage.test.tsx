import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { AppSettings } from "../../domain/settings";
import type { WorldStatus } from "../../domain/models";
import { SettingsPage, type SettingsPageProps } from "./SettingsPage";

const savedSettings: AppSettings = {
  startupPage: "home",
  timeFormat: "24h",
  reduceMotion: false,
  createdAt: "2026-09-01T00:00:00Z",
  updatedAt: "2026-09-01T00:00:00Z",
};

const world: WorldStatus = {
  systemTimestamp: "2026-09-09T05:20:00Z",
  worldTimestamp: "2026-09-09T05:20:00Z",
  timezone: "Asia/Shanghai",
  utcOffsetMinutes: 480,
  worldId: "world_local_fixture",
  canonWorldId: "canon_world_fixture",
  worldDisplayName: "测试世界",
  canonVersion: "0.1.0",
  clockStatus: "RUNNING",
  clockRate: 1,
  debugTimeShiftSeconds: 0,
  anchorSystemTimestamp: "2026-09-09T00:00:00Z",
  anchorWorldTimestamp: "2026-09-09T00:00:00Z",
  previousOpenSystemTimestamp: "2026-09-08T02:00:00Z",
  lastOpenSystemTimestamp: "2026-09-09T00:00:00Z",
  lastSimulatedWorldTimestamp: null,
  pendingEvents: 0,
  databaseStatus: "READY",
  canon: { loaded: true, message: "Loaded", entityCount: 1 },
};

function pageProps(overrides: Partial<SettingsPageProps> = {}): SettingsPageProps {
  return {
    settings: savedSettings,
    loading: false,
    saving: false,
    loadError: null,
    world,
    worldError: null,
    onReload: vi.fn(),
    onSave: vi.fn().mockResolvedValue(savedSettings),
    ...overrides,
  };
}

describe("SettingsPage", () => {
  it("loads authoritative preferences instead of displaying assumed defaults", () => {
    const props = pageProps({ settings: null, loading: true });
    const { rerender } = render(<SettingsPage {...props} />);
    expect(screen.getByText("正在读取设置")).toBeInTheDocument();
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
    expect(screen.getByRole("region", { name: "世界状态，只读" })).toHaveTextContent("测试世界");

    rerender(<SettingsPage {...props} loading={false} settings={{
      ...savedSettings, startupPage: "tasks", timeFormat: "12h", reduceMotion: true,
    }} />);
    expect(screen.getByLabelText("启动页面")).toHaveValue("tasks");
    expect(screen.getByLabelText("时间显示")).toHaveValue("12h");
    expect(screen.getByRole("checkbox", { name: "减少动态效果" })).toBeChecked();
    expect(screen.getByRole("button", { name: "保存设置" })).toBeDisabled();
  });

  it("submits all three preferences only on Save and confirms the returned settings", async () => {
    const user = userEvent.setup();
    const updated: AppSettings = { ...savedSettings, startupPage: "tasks", timeFormat: "12h", reduceMotion: true };
    const onSave = vi.fn().mockResolvedValue(updated);
    render(<SettingsPage {...pageProps({ onSave })} />);

    await user.selectOptions(screen.getByLabelText("启动页面"), "tasks");
    await user.selectOptions(screen.getByLabelText("时间显示"), "12h");
    await user.click(screen.getByRole("checkbox", { name: "减少动态效果" }));
    expect(onSave).not.toHaveBeenCalled();
    expect(screen.getByRole("status")).toHaveTextContent("有未保存的修改");

    await user.click(screen.getByRole("button", { name: "保存设置" }));
    expect(onSave).toHaveBeenCalledExactlyOnceWith({ startupPage: "tasks", timeFormat: "12h", reduceMotion: true });
    expect(screen.getByRole("status")).toHaveTextContent("设置已保存");
    expect(screen.getByRole("button", { name: "保存设置" })).toBeDisabled();
  });

  it("does not claim success while saving and uses the response as authority", async () => {
    const user = userEvent.setup();
    let resolveSave!: (value: AppSettings) => void;
    const onSave = vi.fn(() => new Promise<AppSettings>((resolve) => { resolveSave = resolve; }));
    render(<SettingsPage {...pageProps({ onSave })} />);
    await user.selectOptions(screen.getByLabelText("启动页面"), "tasks");
    await user.click(screen.getByRole("button", { name: "保存设置" }));

    expect(screen.getByRole("status")).toHaveTextContent("正在保存设置");
    expect(screen.getByLabelText("启动页面")).toBeDisabled();
    expect(screen.getByRole("button", { name: "保存设置" })).toBeDisabled();
    expect(screen.queryByText("设置已保存")).not.toBeInTheDocument();

    // The page must reflect the repository response, even if it differs from the draft.
    await act(async () => resolveSave(savedSettings));
    expect(screen.getByLabelText("启动页面")).toHaveValue("home");
    expect(screen.getByRole("status")).toHaveTextContent("设置已保存");
  });

  it("preserves an unsaved draft after failure and authoritative refresh, and permits retry", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn()
      .mockRejectedValueOnce(new Error("本地写入失败。"))
      .mockResolvedValueOnce({ ...savedSettings, startupPage: "tasks" });
    const props = pageProps({ onSave });
    const { rerender } = render(<SettingsPage {...props} />);
    await user.selectOptions(screen.getByLabelText("启动页面"), "tasks");
    await user.click(screen.getByRole("button", { name: "保存设置" }));

    expect(screen.getByRole("alert")).toHaveTextContent("本地写入失败");
    expect(screen.getByRole("status")).toHaveTextContent("修改尚未确认生效");
    expect(screen.queryByText("设置已保存")).not.toBeInTheDocument();
    rerender(<SettingsPage {...props} settings={{ ...savedSettings, updatedAt: "2026-09-09T00:00:00Z" }} />);
    expect(screen.getByLabelText("启动页面")).toHaveValue("tasks");
    expect(screen.getByRole("button", { name: "保存设置" })).toBeEnabled();

    await user.click(screen.getByRole("button", { name: "保存设置" }));
    expect(onSave).toHaveBeenCalledTimes(2);
    expect(onSave).toHaveBeenLastCalledWith({ startupPage: "tasks", timeFormat: "24h", reduceMotion: false });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("设置已保存");
  });

  it("shows a retryable loading error while retaining the independent read-only sections", async () => {
    const user = userEvent.setup();
    const onReload = vi.fn();
    render(<SettingsPage {...pageProps({ settings: null, loadError: "无法读取本地设置。", onReload })} />);
    expect(screen.getByRole("alert")).toHaveTextContent("设置读取失败");
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
    expect(screen.getByRole("region", { name: "世界状态，只读" })).toHaveTextContent("测试世界");
    expect(screen.getByRole("region", { name: "本地数据，只读" })).toHaveTextContent("READY");
    await user.click(screen.getByRole("button", { name: "重新读取设置" }));
    expect(onReload).toHaveBeenCalledOnce();
  });

  it("keeps World, Local Data, language and Privacy as status without mutation controls", () => {
    render(<SettingsPage {...pageProps()} />);
    const worldSection = screen.getByRole("region", { name: "世界状态，只读" });
    expect(worldSection).toHaveTextContent("测试世界");
    expect(worldSection).toHaveTextContent("world_local_fixture");
    expect(worldSection).toHaveTextContent("canon_world_fixture");
    expect(worldSection).toHaveTextContent("0.1.0");
    expect(worldSection).toHaveTextContent("Asia/Shanghai");
    expect(worldSection).toHaveTextContent("UTC+08:00");
    expect(worldSection).toHaveTextContent("RUNNING");
    expect(worldSection).toHaveTextContent("1 ×");
    expect(worldSection).toHaveTextContent("不是普通应用偏好");
    const privacy = screen.getByRole("region", { name: "隐私与 AI 状态，只读" });
    expect(privacy).toHaveTextContent("后端环境配置 · 状态见相处页");
    expect(privacy).toHaveTextContent("Local by default");
    expect(privacy).toHaveTextContent("Protected");
    expect(privacy).toHaveTextContent("Not automatically granted");
    expect(privacy).toHaveTextContent("不自动读取或发送任务、Reality、Growth 或封存记录");
    for (const region of [worldSection, privacy, screen.getByRole("region", { name: "本地数据，只读" })]) {
      expect(within(region).queryByRole("button")).not.toBeInTheDocument();
      expect(within(region).queryByRole("combobox")).not.toBeInTheDocument();
      expect(within(region).queryByRole("checkbox")).not.toBeInTheDocument();
      expect(within(region).queryByRole("textbox")).not.toBeInTheDocument();
    }
    expect(screen.getByText("简体中文")).toBeInTheDocument();
    expect(screen.getAllByRole("combobox")).toHaveLength(2);
    expect(screen.getAllByRole("checkbox")).toHaveLength(1);
  });

  it("does not present a failed world read as a ready database", () => {
    render(<SettingsPage {...pageProps({ world: null, worldError: "本地世界暂时不可用。" })} />);
    expect(screen.getByRole("alert")).toHaveTextContent("世界状态暂不可用");
    expect(screen.getByRole("region", { name: "本地数据，只读" })).not.toHaveTextContent("READY");
    expect(screen.getByRole("region", { name: "本地数据，只读" })).toHaveTextContent("暂不可用");
    expect(screen.getByRole("button", { name: "保存设置" })).toBeInTheDocument();
  });
});

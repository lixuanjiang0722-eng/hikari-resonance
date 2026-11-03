import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import { chatRepository, type ChatEvent, type ChatView } from "../../data/chat";
import { InteractionPage, clockText } from "./InteractionPage";

vi.mock("../../data/chat", () => ({ chatRepository: { list: vi.fn(), clock: vi.fn(), send: vi.fn() } }));
const view: ChatView = { npc: { id: "test-npc", displayName: "测试角色" }, providerConfigured: true, model: "deepseek-v4-pro", thinking: "high", messages: [] };
beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(chatRepository.list).mockResolvedValue(view);
  vi.mocked(chatRepository.clock).mockResolvedValue({ realTimestamp: "2026-11-03T13:34:00+08:00", worldTimestamp: "2026-11-03T09:34:00+04:00", timezone: "Asia/Dubai", dayPeriod: "上午", clockStatus: "RUNNING" });
  vi.mocked(chatRepository.send).mockResolvedValue(view);
});
it("distinguishes player identity, missing approved NPC and authoritative clock offsets", async () => {
  vi.mocked(chatRepository.list).mockResolvedValue({ ...view, npc: null });
  render(<InteractionPage timeFormat="24h" />);
  expect(await screen.findByText("尚未配置已批准的 NPC。")).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "白川光" })).toBeInTheDocument();
  expect(screen.getByText("2026-11-03 09:34:00")).toBeInTheDocument();
  expect(screen.getByText("2026-11-03 13:34:00")).toBeInTheDocument();
  expect(screen.getByRole("textbox")).toBeDisabled();
  expect(chatRepository.send).not.toHaveBeenCalled();
  expect(clockText("2026-11-03T00:01:02+08:00", "12h")).toBe("2026-11-03 上午 12:01:02");
});
it("Enter sends once; Shift+Enter and IME Enter do not send", async () => {
  render(<InteractionPage timeFormat="24h" />);
  const textbox = screen.getByRole("textbox");
  await waitFor(() => expect(textbox).toBeEnabled());
  await userEvent.type(textbox, "你好");
  fireEvent.keyDown(textbox, { key: "Enter", shiftKey: true });
  fireEvent.compositionStart(textbox);
  fireEvent.keyDown(textbox, { key: "Enter" });
  fireEvent.compositionEnd(textbox);
  fireEvent.keyDown(textbox, { key: "Enter", keyCode: 229 });
  expect(chatRepository.send).not.toHaveBeenCalled();
  fireEvent.keyDown(textbox, { key: "Enter" });
  await waitFor(() => expect(chatRepository.send).toHaveBeenCalledTimes(1));
  expect(chatRepository.send).toHaveBeenCalledWith(expect.objectContaining({ npcId: "test-npc", content: "你好" }), expect.any(Function));
});
it("shows live chunks; partial failure is labelled and retries the same saved message", async () => {
  let emit: (event: ChatEvent) => void = () => {};
  let fail: (reason: string) => void = () => {};
  vi.mocked(chatRepository.send).mockImplementation((_input, onEvent) => { emit = onEvent; return new Promise((_resolve, reject) => { fail = reject; }); });
  render(<InteractionPage timeFormat="24h" />);
  const textbox = screen.getByRole("textbox");
  await waitFor(() => expect(textbox).toBeEnabled());
  await userEvent.type(textbox, "测试");
  await userEvent.click(screen.getByRole("button", { name: "发送 ↗" }));
  expect(screen.getByText("正在等待 AI 服务…")).toBeInTheDocument();
  expect(screen.queryByText("正在思考…")).not.toBeInTheDocument();
  act(() => emit({ type: "thinking" }));
  expect(screen.getByText("正在思考…")).toBeInTheDocument();
  act(() => emit({ type: "delta", text: "片段" }));
  expect(screen.getByText("片段")).toBeInTheDocument();
  await act(async () => fail("网络中断"));
  expect(await screen.findByText("未完成 · 未保存")).toBeInTheDocument();
  const original = vi.mocked(chatRepository.send).mock.calls[0][0];
  vi.mocked(chatRepository.send).mockResolvedValue(view);
  await userEvent.click(screen.getByRole("button", { name: "重试未完成消息" }));
  expect(vi.mocked(chatRepository.send).mock.calls[1][0]).toEqual(original);
});
it("restored pending turn can be retried without a new ID", async () => {
  vi.mocked(chatRepository.list).mockResolvedValue({ ...view, messages: [{ id: "saved-pending", actorId: "hikari", actorKind: "player", content: "还在吗", createdAt: "2026-11-03T13:00:00+08:00", worldTimestamp: "2026-11-03T13:00:00+08:00", replyTo: null }] });
  render(<InteractionPage timeFormat="24h" />);
  await userEvent.click(await screen.findByRole("button", { name: "重试未完成消息" }));
  expect(chatRepository.send).toHaveBeenCalledWith({ id: "saved-pending", npcId: "test-npc", content: "还在吗" }, expect.any(Function));
});

import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import { chatRepository, type ChatView, type SendInput } from "../../data/chat";
import { InteractionPage } from "./InteractionPage";

vi.mock("../../data/chat", () => ({ chatRepository: { list: vi.fn(), send: vi.fn() } }));
let stored: ChatView;
beforeEach(() => {
  vi.resetAllMocks();
  stored = { identity: { id: "hikari", name: "白川光", romanizedName: "Shirakawa Hikari", age: 19, role: "French horn student" }, providerConfigured: true, messages: [] };
  vi.mocked(chatRepository.list).mockImplementation(async () => structuredClone(stored));
});

it("shows missing provider honestly and retains readable persisted history", async () => {
  stored.providerConfigured = false;
  stored.messages.push({ id: "earlier", worldId: "world", characterId: "hikari", role: "player", content: "保留的消息", createdAt: "2026-09-12T01:00:00Z", replyTo: null });
  render(<InteractionPage timeFormat="24h" />);
  expect(await screen.findByText(/AI Provider 未配置/)).toBeInTheDocument();
  expect(screen.getByText("保留的消息")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "发送" })).toBeDisabled();
  expect(chatRepository.send).not.toHaveBeenCalled();
});

it("keeps a failed player turn, retries the same ID, renders both messages and reloads on remount", async () => {
  const user = userEvent.setup();
  const inputs: SendInput[] = [];
  vi.mocked(chatRepository.send).mockImplementation(async (input) => {
    inputs.push(input);
    if (stored.messages.length === 0) stored.messages.push({ ...input, worldId: "world", characterId: "hikari", role: "player", createdAt: "2026-09-12T01:00:00Z", replyTo: null });
    if (inputs.length === 1) throw "AI 连接失败";
    stored.messages.push({ id: "reply", worldId: "world", characterId: "hikari", role: "character", content: "这是测试服务回复", createdAt: "2026-09-12T01:01:00Z", replyTo: input.id });
    return structuredClone(stored);
  });
  const first = render(<InteractionPage timeFormat="24h" />);
  await screen.findByText("还没有聊天记录");
  await user.type(screen.getByLabelText("对光说些什么"), "你好光");
  await user.click(screen.getByRole("button", { name: "发送" }));
  await screen.findByText("AI 连接失败");
  expect(within(screen.getByRole("log")).getAllByText("你好光")).toHaveLength(1);
  expect(screen.queryByText("这是测试服务回复")).not.toBeInTheDocument();
  first.unmount();
  render(<InteractionPage timeFormat="12h" />);
  await user.click(await screen.findByRole("button", { name: "重试回复" }));
  expect(await screen.findByText("这是测试服务回复")).toBeInTheDocument();
  expect(inputs[1]).toEqual(inputs[0]);
  expect(within(screen.getByRole("log")).getAllByText("你好光")).toHaveLength(1);
  await waitFor(() => expect(screen.getByLabelText("对光说些什么")).toBeEnabled());
});

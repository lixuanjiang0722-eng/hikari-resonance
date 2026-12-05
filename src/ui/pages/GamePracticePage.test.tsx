import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { gameSaves } from "../../data/gameSaves";
import { GamePracticePage } from "./GamePracticePage";

vi.mock("../../data/gameSaves", () => ({
  gameSaves: { practiceLog: vi.fn() },
}));

it("retries a failed read and shows the active save's practice in its game timezone", async () => {
  vi.mocked(gameSaves.practiceLog)
    .mockRejectedValueOnce("数据库暂不可用")
    .mockResolvedValueOnce({
      saveName: "开学档",
      timezone: "Asia/Shanghai",
      sessionCount: 2,
      totalSeconds: 5400,
      sessions: [{
        id: "practice-1",
        startedAt: "2025-09-05T11:05:00Z",
        endedAt: "2025-09-05T11:50:00Z",
        durationSeconds: 2700,
      }],
    });
  const user = userEvent.setup();
  const openSaves = vi.fn();
  render(<GamePracticePage timeFormat="24h" onOpenSaves={openSaves} />);
  expect(await screen.findByRole("alert")).toHaveTextContent("数据库暂不可用");
  await user.click(screen.getByRole("button", { name: "重试" }));
  expect(await screen.findByRole("heading", { name: "开学档" })).toBeVisible();
  expect(screen.getByText("累计 2 次 · 1 小时 30 分钟")).toBeVisible();
  expect(screen.getByRole("listitem")).toHaveTextContent(/19:05.*19:50.*45 分钟/);
  await user.click(screen.getByRole("button", { name: "前往游戏存档" }));
  expect(openSaves).toHaveBeenCalledOnce();
});

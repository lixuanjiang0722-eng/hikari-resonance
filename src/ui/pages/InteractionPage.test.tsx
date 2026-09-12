import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { characterRepository } from "../../data/character";
import { InteractionPage } from "./InteractionPage";

vi.mock("../../data/character", () => ({ characterRepository: { load: vi.fn() } }));
it("shows a truthful error and retries without fabricated character or diagnostics", async () => {
  vi.mocked(characterRepository.load).mockRejectedValueOnce(new Error("unavailable"));
  render(<InteractionPage />);
  expect(await screen.findByText("无法读取本地运行状态")).toBeInTheDocument();
  expect(screen.queryByText("白川光")).not.toBeInTheDocument();
  vi.mocked(characterRepository.load).mockResolvedValueOnce({ character: { id: "hikari", name: "白川光", display_name: "Shirakawa Hikari", description: "French horn student", created_at: "2026-09-12" }, app_version: "0.1.0", database_status: "READY", character_count: 1 });
  await userEvent.click(screen.getByRole("button", { name: "重新加载" }));
  expect(await screen.findByText("No conversation yet.")).toBeInTheDocument();
  expect(screen.getByRole("textbox")).toBeDisabled();
  expect(screen.queryByRole("button", { name: /发送/ })).not.toBeInTheDocument();
});

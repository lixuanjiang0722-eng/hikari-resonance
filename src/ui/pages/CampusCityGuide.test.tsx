import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";
import { CampusCityGuide } from "./CampusCityGuide";

it("lists confirmed city institutions as information and states the playtest boundary", async () => {
  const user = userEvent.setup();
  render(<CampusCityGuide />);

  const summary = screen.getByText("圣栀市导览");
  const guide = summary.closest("details")!;
  expect(guide).not.toHaveAttribute("open");
  await user.click(summary);
  expect(guide).toHaveAttribute("open");
  expect(screen.getByText("本测试版可步行探索圣栀音乐学院。其他院校和市区暂未开放。")).toBeVisible();
  expect(within(screen.getByRole("list", { name: "七个城区" })).getAllByRole("listitem")).toHaveLength(7);
  expect(within(screen.getByRole("list", { name: "十二所高校" })).getAllByRole("listitem")).toHaveLength(12);
  expect(guide.querySelector("a, button, input, select")).toBeNull();
});

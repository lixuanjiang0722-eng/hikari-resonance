import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { CampusPixelHud } from "./CampusPixelHud";

it("shows saved world time and a key hint only for a usable interaction", () => {
  const appearance = {
    locationName: "学院正门",
    worldTime: "2025-09-05T01:00:00Z",
    timezone: "Asia/Shanghai",
  };
  const { container, rerender } = render(<CampusPixelHud {...appearance}
    interaction={{ label: "进入教学楼", detail: "8 分钟", enabled: true }} />);
  expect(container.firstElementChild).toHaveAttribute("aria-hidden", "true");
  expect(screen.getByText("学院正门")).toBeVisible();
  expect(container.querySelector("time")).toHaveTextContent("09:00");
  expect(container.querySelector("kbd")).toHaveTextContent("F");
  expect(screen.getByText("8 分钟")).toBeVisible();

  rerender(<CampusPixelHud {...appearance}
    interaction={{ label: "进入教学楼", detail: "教学楼已关闭", enabled: false }} />);
  expect(container.querySelector("kbd")).toBeNull();
  expect(screen.getByText("教学楼已关闭")).toBeVisible();
});

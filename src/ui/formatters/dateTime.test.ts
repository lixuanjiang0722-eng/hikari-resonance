import { describe, expect, it } from "vitest";
import { formatOffset, formatTimestamp } from "./dateTime";

describe("timestamp presentation preferences", () => {
  const afternoon = "2026-09-09T06:35:00.000Z";
  it("formats Chinese 12/24 hour output without changing the timestamp or timezone", () => {
    expect(formatTimestamp(afternoon, "Asia/Shanghai", "24h")).toContain("14:35:00");
    expect(formatTimestamp(afternoon, "Asia/Shanghai", "12h")).toContain("下午02:35:00");
    expect(formatTimestamp(afternoon, "UTC", "24h")).toContain("06:35:00");
    expect(formatTimestamp(afternoon, "UTC", "12h")).toContain("上午06:35:00");
    expect(formatTimestamp(afternoon, "Asia/Shanghai", "12h", "compact")).toContain("下午02:35");
  });
  it("uses a safe placeholder for missing/invalid dates and timezones", () => {
    expect(formatTimestamp(null)).toBe("—");
    expect(formatTimestamp("invalid")).toBe("—");
    expect(formatTimestamp(afternoon, "not/a-zone")).toBe("—");
    expect(formatOffset(480)).toBe("UTC+08:00");
    expect(formatOffset(-330)).toBe("UTC−05:30");
  });
});

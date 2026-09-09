import type { TimeFormat } from "../../domain/settings";

// Presentation only: canonical timestamps and their timezone still come from Rust.
export function formatTimestamp(
  timestamp: string | null,
  timezone?: string | null,
  timeFormat: TimeFormat = "24h",
  detail: "full" | "compact" = "full",
): string {
  if (!timestamp) return "—";
  try {
    return new Intl.DateTimeFormat("zh-CN", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: timeFormat === "12h",
      ...(detail === "full" ? { weekday: "short", second: "2-digit" } as const : {}),
      ...(timezone ? { timeZone: timezone } : {}),
    }).format(new Date(timestamp));
  } catch {
    return "—";
  }
}

export function formatOffset(minutes: number | null): string {
  if (minutes === null || !Number.isFinite(minutes)) return "—";
  const sign = minutes >= 0 ? "+" : "−";
  const absolute = Math.abs(minutes);
  const hours = Math.floor(absolute / 60).toString().padStart(2, "0");
  const remainder = (absolute % 60).toString().padStart(2, "0");
  return "UTC" + sign + hours + ":" + remainder;
}

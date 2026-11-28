import profile from "../data/hikariPublicProfile.json";

export const hikariPublicProfile = profile;

// Derive age from the actual world timestamp, never the host's local calendar.
// A missing/invalid world time is unknown; do not silently use today's date.
export function ageAtWorldTime(birthDate: string, timestamp: string | null, timezone: string): number | null {
  if (!timestamp || !/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) return null;
  if (!/^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:\d{2})$/i.test(timestamp)) return null;
  const birth = new Date(birthDate + "T00:00:00Z");
  const now = new Date(timestamp);
  if (!Number.isFinite(birth.valueOf()) || !Number.isFinite(now.valueOf()) ||
      birth.toISOString().slice(0, 10) !== birthDate) return null;
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit",
    }).formatToParts(now);
    const get = (type: string) => parts.find(part => part.type === type)?.value ?? "";
    const localDate = get("year").padStart(4, "0") + "-" + get("month") + "-" + get("day");
    if (localDate < birthDate) return null;
    return Number(localDate.slice(0, 4)) - Number(birthDate.slice(0, 4)) -
      (localDate.slice(5) < birthDate.slice(5) ? 1 : 0);
  } catch {
    return null;
  }
}

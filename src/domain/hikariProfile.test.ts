import { describe, expect, it } from "vitest";
import { ageAtWorldTime, hikariPublicProfile as profile } from "./hikariProfile";

describe("Hikari public profile", () => {
  const tz = "Asia/Shanghai";
  const birth = profile.identity.birthDate;
  it("uses the corrected birth date and opening time", () => {
    expect(birth).toBe("2007-07-22");
    expect(ageAtWorldTime(birth, profile.opening.time, tz)).toBe(18);
  });
  it("increments age on the world's local birthday", () => {
    expect(ageAtWorldTime(birth, "2026-07-21T15:59:59Z", tz)).toBe(18);
    expect(ageAtWorldTime(birth, "2026-07-21T16:00:00Z", tz)).toBe(19);
  });
  it("rejects unavailable or malformed dates rather than using host time", () => {
    expect(ageAtWorldTime(birth, null, tz)).toBeNull();
    expect(ageAtWorldTime(birth, "invalid", tz)).toBeNull();
    expect(ageAtWorldTime(birth, "2026-07-22T00:00:00", tz)).toBeNull();
    expect(ageAtWorldTime("2007-02-31", profile.opening.time, tz)).toBeNull();
    expect(ageAtWorldTime(birth, profile.opening.time, "invalid/zone")).toBeNull();
    expect(ageAtWorldTime(birth, "2000-01-01T00:00:00Z", tz)).toBeNull();
  });
  it("keeps candidate initialization separate from the live save", () => {
    expect(profile.identity.playerControlled).toBe(true);
    expect(profile.status).toBe("PUBLIC_PROFILE_PREVIEW_NOT_LIVE_SAVE");
    expect(profile.opening.registration).toBe("待报到");
    expect(profile.opening.dorm).toBe("207（已分配，未入住）");
    expect(profile.opening.walletMinor).toBe(240000);
    expect(profile.opening.inventory).toHaveLength(7);
    expect(profile.opening.calendar).toHaveLength(10);
  });
});

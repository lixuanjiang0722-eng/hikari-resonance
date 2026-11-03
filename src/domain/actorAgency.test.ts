import { describe, expect, it } from "vitest";
import {
  AgencyViolation, assertApprovedNpc, assertStoredTurn,
  createPlayerTurn, validateNpcOutput, type ApprovedNpc, type StoredTurn,
} from "./actorAgency";

const kanna: ApprovedNpc = {
  id: "npc_test_001",
  displayName: "测试 NPC",
  canonicalProfile: "A test-only NPC with independent commitments.",
  status: "APPROVED",
};

describe("player Hikari/NPC ownership", () => {
  it("creates Hikari speech only through human-input path", () => {
    const turn = createPlayerTurn("m1", "thread1", "你好", "2026-11-03T00:00:00Z");
    expect(turn.speaker).toEqual({ kind: "player", id: "hikari" });
    expect(turn.origin).toBe("human_input");
    expect(() => assertStoredTurn({
      ...turn, origin: "npc_model",
    })).toThrow(AgencyViolation);
  });

  it("refuses to register AI-Hikari, a narrator or an unapproved NPC", () => {
    expect(() => assertApprovedNpc({ ...kanna, id: "hikari" })).toThrow();
    expect(() => assertApprovedNpc({ ...kanna, id: "narrator" })).toThrow();
    expect(() => assertApprovedNpc({ ...kanna, status: "PROPOSED" as "APPROVED" })).toThrow();
  });

  it("refuses generated Hikari replies and actor actions", () => {
    expect(() => validateNpcOutput(kanna, {
      speakerId: "hikari", speech: "我是光",
    })).toThrow(/speaker/);
    expect(() => validateNpcOutput(kanna, {
      speakerId: kanna.id, speech: "嗯",
      proposedActions: [{ actorId: "hikari", type: "gesture", description: "替光拥抱了她" }],
    })).toThrow(/player/);
  });

  it("allows NPC speech and only NPC-authored proposed actions", () => {
    expect(validateNpcOutput(kanna, {
      speakerId: kanna.id, speech: "今天还得去图书馆。",
      proposedActions: [{ actorId: kanna.id, type: "schedule_proposal", description: "先去自习" }],
    }).speaker).toEqual({ kind: "npc", id: kanna.id });
  });

  it("rejects falsely attributed narration or fabricated player turn", () => {
    const base: StoredTurn = createPlayerTurn("m1", "c1", "你在吗", "now");
    expect(() => assertStoredTurn({
      ...base, speaker: { kind: "narrator", id: "narrator" }, origin: "npc_model",
    })).toThrow();
    expect(() => assertStoredTurn({
      ...base, speaker: { kind: "npc", id: "hikari" }, origin: "npc_model",
    })).toThrow();
  });
});

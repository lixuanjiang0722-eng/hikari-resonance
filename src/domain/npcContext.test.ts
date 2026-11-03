import { describe, expect, it } from "vitest";
import { createPlayerTurn, type ApprovedNpc, type StoredTurn } from "./actorAgency";
import { buildNpcChatContext, selectKnownWorldbook, type WorldbookFact } from "./npcContext";

const npc: ApprovedNpc = {
  id: "npc_test_001", displayName: "测试人物",
  canonicalProfile: "有自己的任务，乐意聊天但不会随时在线。",
  status: "APPROVED",
};
const book: WorldbookFact[] = [
  { id: "place", text: "大学城有公共图书馆", status: "APPROVED", access: "PUBLIC", priority: 3, keywords: ["图书馆"] },
  { id: "kanna-secret", text: "只有测试人物知道的私人经历", status: "APPROVED", access: "NPC_KNOWLEDGE", knownByNpcIds: [npc.id], priority: 10 },
  { id: "other-secret", text: "其他NPC的私人经历", status: "APPROVED", access: "NPC_KNOWLEDGE", knownByNpcIds: ["npc_other"], priority: 11 },
  { id: "dev-secret", text: "开发者封存的未来事件", status: "APPROVED", access: "DEVELOPER_SECRET", knownByNpcIds: [npc.id], priority: 12 },
  { id: "legacy", text: "旧版星纱固定技能", status: "LEGACY", access: "PUBLIC", priority: 100 },
  { id: "proposal", text: "未批准的新学校", status: "PROPOSED", access: "PUBLIC", priority: 100 },
];

describe("worldbook knowledge permissions", () => {
  it("filters by known NPC, canon status, secret level and keywords", () => {
    const picked = selectKnownWorldbook(npc.id, book, "去图书馆看看");
    expect(picked.map(x => x.id)).toEqual(["kanna-secret", "place"]);
    const withoutKeyword = selectKnownWorldbook(npc.id, book, "午饭");
    expect(withoutKeyword.map(x => x.id)).toEqual(["kanna-secret"]);
  });

  it("uses a predictable budget without leaking large entries", () => {
    const picked = selectKnownWorldbook(npc.id, book, "去图书馆看看", 23);
    expect(picked.map(x => x.id)).toEqual([]);
  });
});

describe("NPC conversation context", () => {
  const player = createPlayerTurn("p1", "conversation1", "去图书馆吗", "2026-11-03");
  const sameNpc: StoredTurn = {
    id: "n1", conversationId: "conversation1", content: "今天不行",
    speaker: { kind: "npc", id: npc.id }, origin: "npc_model", occurredAt: "2026-11-03",
  };
  const otherNpc: StoredTurn = {
    ...sameNpc, id: "o1", speaker: { kind: "npc", id: "npc_other" }, content: "另一人物的话",
  };

  it("maps human Hikari -> user and approved NPC -> assistant", () => {
    const messages = buildNpcChatContext({
      npc, conversationId: "conversation1", scene: "图书馆旁的走廊",
      recentTurns: [player, sameNpc, otherNpc], worldbook: book,
    });
    expect(messages.map(x => x.role)).toEqual(["system", "user", "assistant"]);
    expect(messages[0].content).toContain("玩家在游戏中扮演「白川光」");
    expect(messages[0].content).toContain("只有测试人物知道的私人经历");
    expect(messages[0].content).not.toContain("其他NPC的私人经历");
    expect(messages[0].content).not.toContain("开发者封存的未来事件");
    expect(messages[0].content).not.toContain("旧版星纱固定技能");
    expect(messages[0].content).not.toContain("未批准的新学校");
  });

  it("does not accept AI-generated Hikari history", () => {
    expect(() => buildNpcChatContext({
      npc, conversationId: "conversation1", scene: "走廊",
      recentTurns: [{ ...player, origin: "npc_model" }], worldbook: [],
    })).toThrow(/human-authored/);
  });

  it("refuses a missing/AI-Hikari target", () => {
    expect(() => buildNpcChatContext({
      npc: { ...npc, id: "hikari" }, conversationId: "conversation1", scene: "教室",
      recentTurns: [], worldbook: [],
    })).toThrow();
  });
});

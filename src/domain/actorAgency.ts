/**
 * Persistent actor ownership. This is a programmatic authority boundary, not a prompt convention.
 * No caller should accept a generated player turn: only real human input creates player messages.
 */
export const PLAYER_CHARACTER_ID = "hikari" as const;
export const NARRATOR_ID = "narrator" as const;

export type PlayerActor = Readonly<{ kind: "player"; id: typeof PLAYER_CHARACTER_ID }>;
export type NpcActor = Readonly<{ kind: "npc"; id: string }>;
export type NarratorActor = Readonly<{ kind: "narrator"; id: typeof NARRATOR_ID }>;
export type Actor = PlayerActor | NpcActor | NarratorActor;
export type TurnOrigin = "human_input" | "npc_model" | "world_engine";

export interface StoredTurn {
  id: string;
  conversationId: string;
  speaker: Actor;
  origin: TurnOrigin;
  content: string;
  occurredAt: string;
}

export interface ApprovedNpc {
  id: string;
  displayName: string;
  canonicalProfile: string;
  status: "APPROVED";
}

export interface NpcProposedAction {
  actorId: string;
  type: "gesture" | "schedule_proposal" | "event_proposal";
  description: string;
}

export interface GeneratedNpcOutput {
  speakerId: string;
  speech: string;
  proposedActions?: readonly NpcProposedAction[];
}

export class AgencyViolation extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AgencyViolation";
  }
}

function requireText(value: string, label: string, max = 4000): string {
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > max) {
    throw new AgencyViolation(`${label} must contain 1–${max} characters`);
  }
  return trimmed;
}

export function assertApprovedNpc(npc: ApprovedNpc): void {
  if (!npc || npc.status !== "APPROVED" || !/^[a-zA-Z0-9_-]{2,100}$/.test(npc.id)
    || npc.id === PLAYER_CHARACTER_ID || npc.id === NARRATOR_ID) {
    throw new AgencyViolation("An approved NPC with a non-player identity is required");
  }
  requireText(npc.displayName, "NPC display name", 120);
  requireText(npc.canonicalProfile, "Approved NPC profile", 20000);
}

export function assertStoredTurn(turn: StoredTurn): void {
  requireText(turn.id, "Turn ID", 128);
  requireText(turn.conversationId, "Conversation ID", 128);
  requireText(turn.content, "Message content");
  if (turn.speaker.kind === "player") {
    if (turn.speaker.id !== PLAYER_CHARACTER_ID || turn.origin !== "human_input") {
      throw new AgencyViolation("Only human-authored Hikari speech can have the player actor");
    }
  } else if (turn.speaker.kind === "npc") {
    if (!/^[a-zA-Z0-9_-]{2,100}$/.test(turn.speaker.id)
      || turn.speaker.id === PLAYER_CHARACTER_ID || turn.speaker.id === NARRATOR_ID
      || turn.origin !== "npc_model") {
      throw new AgencyViolation("Model output cannot impersonate the player or the narrator");
    }
  } else if (turn.speaker.kind === "narrator") {
    if (turn.speaker.id !== NARRATOR_ID || turn.origin !== "world_engine") {
      throw new AgencyViolation("Narration must come from the world-engine boundary");
    }
  } else {
    throw new AgencyViolation("Unknown speaker kind");
  }
}

/** Call only inside the human-input UI/command path. */
export function createPlayerTurn(
  id: string, conversationId: string, content: string, occurredAt: string,
): StoredTurn {
  const turn: StoredTurn = {
    id, conversationId, content: requireText(content, "Human input"),
    occurredAt, speaker: { kind: "player", id: PLAYER_CHARACTER_ID },
    origin: "human_input",
  };
  assertStoredTurn(turn);
  return turn;
}

/**
 * Generated text is untrusted. Validate structure and actor IDs before persistence.
 * This check does NOT prove the prose itself avoids authoring Hikari's actions;
 * a later semantic/world-state evaluator must enforce that separate condition.
 */
export function validateNpcOutput(
  npc: ApprovedNpc, output: GeneratedNpcOutput,
): Readonly<{ speaker: NpcActor; speech: string; proposedActions: readonly NpcProposedAction[] }> {
  assertApprovedNpc(npc);
  if (output.speakerId !== npc.id) {
    throw new AgencyViolation("Model speaker is not the approved NPC for this turn");
  }
  const speech = requireText(output.speech, "NPC speech", 4000);
  const actions = output.proposedActions ?? [];
  if (!Array.isArray(actions) || actions.length > 10) {
    throw new AgencyViolation("Invalid proposed actions");
  }
  for (const action of actions) {
    if (action.actorId !== npc.id
      || !["gesture", "schedule_proposal", "event_proposal"].includes(action.type)) {
      throw new AgencyViolation("NPC may not propose an action for the player or another actor");
    }
    requireText(action.description, "Proposed action", 1000);
  }
  return { speaker: { kind: "npc", id: npc.id }, speech, proposedActions: actions };
}

import { Channel, invoke } from "@tauri-apps/api/core";

export interface Turn {
  id: string; actorId: string; actorKind: "player" | "npc" | "narrator";
  content: string; createdAt: string; worldTimestamp: string; replyTo: string | null;
}
export interface ChatView {
  npc: { id: string; displayName: string } | null;
  providerConfigured: boolean; model: string; thinking: string; messages: Turn[];
}
export interface ChatClock {
  realTimestamp: string; worldTimestamp: string; timezone: string;
  clockStatus: string; dayPeriod: string;
}
export type ChatEvent = { type: "waiting" | "thinking" } | { type: "delta"; text: string };
export interface SendInput { id: string; npcId: string; content: string }
export const chatRepository = {
  list: () => invoke<ChatView>("list_messages"),
  clock: () => invoke<ChatClock>("get_chat_clock"),
  send(input: SendInput, onEvent: (event: ChatEvent) => void) {
    const onEventChannel = new Channel<ChatEvent>();
    onEventChannel.onmessage = onEvent;
    return invoke<ChatView>("create_message", { input, onEvent: onEventChannel });
  },
};

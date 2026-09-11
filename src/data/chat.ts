import { invoke } from "@tauri-apps/api/core";

export interface ChatMessage {
  id: string;
  worldId: string;
  characterId: "hikari";
  role: "player" | "character";
  content: string;
  createdAt: string;
  replyTo: string | null;
}
export interface ChatView {
  identity: { id: "hikari"; name: string; romanizedName: string; age: number; role: string };
  providerConfigured: boolean;
  messages: ChatMessage[];
}
export interface SendInput { id: string; content: string }
export const chatRepository = {
  list: () => invoke<ChatView>("list_hikari_messages"),
  send: (input: SendInput) => invoke<ChatView>("send_hikari_message", { input }),
};

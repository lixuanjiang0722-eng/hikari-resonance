import { invoke } from "@tauri-apps/api/core";

export interface SaveSlot {
  id: string;
  name: string;
  version: number;
  compatible: boolean;
  createdAt: string;
  savedAt: string;
  worldTime: string;
  timezone: string;
}

export interface CurrentGame {
  id: string;
  characterName: string;
  birthDate: string;
  age: number;
  systemTime: string;
  state: {
    worldTime: string;
    timezone: string;
    locationName: string;
    weather: string;
    dormId: string;
    awakening: string;
    walletMinor: number;
    currency: string;
  };
  items: { id: string; name: string; quantity: number }[];
  todos: string[];
}

export interface SaveOverview {
  slots: SaveSlot[];
  active: CurrentGame | null;
}

export const gameSaves = {
  list: () => invoke<SaveOverview>("list_game_saves"),
  create: (id: string, name: string, restartFrom?: string) =>
    invoke<void>("create_game_save", { id, name, restartFrom }),
  load: (id: string) => invoke<void>("load_game_save", { id }),
  save: (id: string) => invoke<void>("checkpoint_game_save", { id }),
  delete: (id: string) => invoke<void>("delete_game_save", { id, confirmed: true }),
};

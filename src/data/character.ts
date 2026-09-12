import { invoke } from "@tauri-apps/api/core";
import type { RuntimeFoundation } from "../domain/character";

export const characterRepository = {
  load: () => invoke<RuntimeFoundation>("get_runtime_foundation"),
};

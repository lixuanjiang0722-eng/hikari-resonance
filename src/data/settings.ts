import { invoke } from "@tauri-apps/api/core";
import type { AppPreferences, AppSettings } from "../domain/settings";

export interface SettingsGateway {
  get(): Promise<AppSettings>;
  update(input: AppPreferences): Promise<AppSettings>;
}

export const settingsGateway: SettingsGateway = {
  get: () => invoke<AppSettings>("get_app_settings"),
  update: (input) => invoke<AppSettings>("update_app_settings", { input }),
};

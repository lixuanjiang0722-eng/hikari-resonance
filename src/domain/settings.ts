export type StartupPage = "home" | "tasks";
export type TimeFormat = "24h" | "12h";

export interface AppPreferences {
  startupPage: StartupPage;
  timeFormat: TimeFormat;
  reduceMotion: boolean;
}

export interface AppSettings extends AppPreferences {
  createdAt: string;
  updatedAt: string;
}

export const defaultPreferences: Readonly<AppPreferences> = {
  startupPage: "home",
  timeFormat: "24h",
  reduceMotion: false,
};

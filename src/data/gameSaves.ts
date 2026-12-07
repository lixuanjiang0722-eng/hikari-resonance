import { invoke } from "@tauri-apps/api/core";

export interface SaveSlot {
  id: string;
  name: string;
  locationId?: string;
  locationName?: string;
  version: number;
  compatible: boolean;
  createdAt: string;
  savedAt: string;
  worldTime: string;
  timezone: string;
}

export type KannaChoice = "introduce" | "ask_about_charm";

export type WorldAction = { kind: "move"; target: string }
  | { kind: "meet_kanna"; target: KannaChoice }
  | { kind: "organize" | "wait" | "wait_two_hours" | "wait_one_day" | "look" | "register" | "check_in" | "rest" | "meal" | "practice" | "read_library" };

export interface ActionOffer {
  id: string;
  action: WorldAction;
  label: string;
  seconds: number;
  costMinor: number;
  blocked: string | null;
}

export interface CampusRoute {
  destinationId: string;
  destinationName: string;
  seconds: number;
  stops: string[];
  firstOfferId: string;
}

export interface PlannedCourse {
  id: string;
  day: number;
  start: string;
  end: string;
  title: string;
  locationName: string | null;
}

export interface AcademicPlan {
  termStart: string;
  termEnd: string;
  today: string;
  courses: PlannedCourse[];
  next: { date: string; courseId: string } | null;
  unreadableCount: number;
}

export type TurnMode = "talk" | "act" | "observe" | "invite" | "accept" | "decline";
export interface Conversation {
  present:boolean; available:boolean; activity:string; invitation:boolean; sharedGames:number;
  history:Array<{at:string;player:string;reply:string;mode:TurnMode;intent:string;model:string;elapsedMs:number;tokens:number|null}>;
}
export interface CurrentGame {
  social?:Conversation|null;
  kannaMeeting: { choice: KannaChoice; worldTime: string } | null;
  academicPlan: AcademicPlan | null;
  routes: CampusRoute[];
  revision: number;
  offers: ActionOffer[];
  pending: { id: string; label: string; dueAtEpoch: number } | null;
  events: { id: string; label: string; worldTime: string; costMinor: number; creditMinor: number }[];
  id: string;
  characterName: string;
  birthDate: string;
  age: number;
  systemTime: string;
  state: {
    worldTime: string;
    timezone: string;
    locationId: string;
    locationName: string;
    weather: string;
    dormId: string;
    awakening: string;
    walletMinor: number;
    currency: string;
  };
  items: { id: string; name: string; quantity: number }[];
  todos: string[];
  openingGoal: "register" | "check_in" | null;
  openingProgress: { registered: boolean; housed: boolean };
}

export interface SaveOverview {
  slots: SaveSlot[];
  active: CurrentGame | null;
}

export interface GamePracticeLog {
  saveName: string;
  timezone: string;
  sessionCount: number;
  totalSeconds: number;
  sessions: { id: string; startedAt: string; endedAt: string; durationSeconds: number }[];
}

export const gameSaves = {
  interact: (id:string,request:string,revision:number,mode:TurnMode,text:string) =>
    invoke<void>("room_interaction",{id,request,revision,mode,text}),
  practiceLog: () => invoke<GamePracticeLog | null>("get_game_practice_log"),
  perform: (id: string, request: string, revision: number, action: WorldAction) =>
    invoke<void>("perform_game_action", { id, request, revision, action }),
  list: () => invoke<SaveOverview>("list_game_saves"),
  create: (id: string, name: string, restartFrom?: string) =>
    invoke<void>("create_game_save", { id, name, restartFrom }),
  load: (id: string) => invoke<void>("load_game_save", { id }),
  save: (id: string) => invoke<void>("checkpoint_game_save", { id }),
  delete: (id: string) => invoke<void>("delete_game_save", { id, confirmed: true }),
};

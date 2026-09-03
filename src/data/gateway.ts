import { invoke } from "@tauri-apps/api/core";
import type {
  AppendEventResult,
  CharacterPresence,
  RealityRecord,
  RealityRecordInput,
  TimelineEvent,
  WorldSnapshot,
  WorldStatus,
} from "../domain/models";

export interface WorldGateway {
  snapshot(): Promise<WorldSnapshot>;
  status(): Promise<WorldStatus>;
  presence(): Promise<CharacterPresence | null>;
  appendEvent(event: TimelineEvent): Promise<AppendEventResult>;
}

export interface RealityRepository {
  record(event: TimelineEvent, record: RealityRecordInput): Promise<AppendEventResult>;
  listForPlayer(): Promise<readonly RealityRecord[]>;
}

export const worldGateway: WorldGateway = {
  snapshot: () => invoke<WorldSnapshot>("get_world_snapshot"),
  status: () => invoke<WorldStatus>("get_world_status"),
  async presence() {
    return null;
  },
  appendEvent: (event) => invoke<AppendEventResult>("append_world_event", { event }),
};

export const playerRealityRepository: RealityRepository = {
  record: (event, record) =>
    invoke<AppendEventResult>("record_reality_event", { event, record }),
  listForPlayer: () =>
    invoke<RealityRecord[]>("list_player_reality_records"),
};


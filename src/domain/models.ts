export type Visibility = "PLAYER" | "DISCOVERED" | "SEALED" | "DEVELOPER_SECRET";
export type PageId = "home" | "chat" | "tasks" | "calendar" | "practice" | "character" | "console" | "settings" | "saves";

export interface WorldSnapshot { worldId:string; canonVersion:string; logicalTime:string; pendingEvents:number; }
export interface CanonLoadStatus { loaded:boolean; message:string; entityCount:number; }
export interface WorldStatus {
  systemTimestamp:string;
  worldTimestamp:string|null;
  timezone:string|null;
  utcOffsetMinutes:number|null;
  worldId:string;
  canonWorldId:string|null;
  worldDisplayName:string|null;
  canonVersion:string;
  clockStatus:"RUNNING"|"PAUSED"|"UNAVAILABLE";
  clockRate:number|null;
  debugTimeShiftSeconds:number|null;
  anchorSystemTimestamp:string|null;
  anchorWorldTimestamp:string|null;
  previousOpenSystemTimestamp:string|null;
  lastOpenSystemTimestamp:string|null;
  lastSimulatedWorldTimestamp:string|null;
  pendingEvents:number;
  databaseStatus:"READY";
  canon:CanonLoadStatus;
}
export interface CharacterPresence { characterId:string; displayName:string; activity:string; available:boolean; nextTransition?:string; }
export interface TimelineEvent<T = unknown> { eventId:string; deviceId:string; occurredAt:string; recordedAt:string; origin:string; schemaVersion:number; kind:string; payload:T; }
export interface RealityRecord { recordId:string; kind:"task"|"practice"|"study"|"calendar"; occurredAt:string; summary:string; visibility:Visibility; }
export type RealityRecordInput = RealityRecord;
export interface AppendEventResult { applied:boolean; }
export interface ModelProvider { readonly id:string; generate(request:ModelRequest):Promise<ModelResult>; }
export interface ModelRequest { purpose:string; context:readonly ContextSlice[]; }
export interface ContextSlice { sourceId:string; visibility:Visibility; content:string; }
export interface ModelResult { speech:string; proposedActions:readonly ProposedAction[]; }
export interface ProposedAction { type:string; motive:string; payload:unknown; }


import type { CharacterPresence, WorldSnapshot } from "../domain/models";
export interface WorldGateway { snapshot():Promise<WorldSnapshot>; presence():Promise<CharacterPresence|null>; }
const preview:WorldSnapshot={worldId:"world_local_001",canonVersion:"0.1.0",logicalTime:new Date().toISOString(),pendingEvents:0};
export const previewGateway:WorldGateway={async snapshot(){return {...preview,logicalTime:new Date().toISOString()};},async presence(){return null;}};

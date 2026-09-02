import { describe,expect,it } from "vitest";
import { appendIdempotent,filterPlayerContext } from "./guards";
describe("domain invariants",()=>{
 it("never exposes sealed context to player view",()=>{expect(filterPlayerContext([{sourceId:"a",visibility:"PLAYER",content:"known"},{sourceId:"b",visibility:"SEALED",content:"secret"}])).toEqual([{sourceId:"a",visibility:"PLAYER",content:"known"}]);});
 it("does not apply the same event twice",()=>{const event={eventId:"evt-1",deviceId:"desktop",occurredAt:"2026-01-01",recordedAt:"2026-01-01",origin:"test",schemaVersion:1,kind:"task",payload:{}};expect(appendIdempotent([event],event)).toHaveLength(1);});
});

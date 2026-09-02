import type { ContextSlice, TimelineEvent, Visibility } from "./models";
const PLAYER_VISIBLE: ReadonlySet<Visibility> = new Set(["PLAYER","DISCOVERED"]);
export function filterPlayerContext(slices:readonly ContextSlice[]):ContextSlice[]{return slices.filter((item)=>PLAYER_VISIBLE.has(item.visibility));}
export function appendIdempotent<T>(events:readonly TimelineEvent<T>[], incoming:TimelineEvent<T>):TimelineEvent<T>[]{return events.some((event)=>event.eventId===incoming.eventId)?[...events]:[...events,incoming];}

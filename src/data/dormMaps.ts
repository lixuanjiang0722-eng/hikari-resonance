/// <reference types="vite/client" />

import floor2Source from "./dorm-maps/floor2.tmj?raw";
import room207Source from "./dorm-maps/room207.tmj?raw";

export type DormMapId = "campus_dorm_floor2" | "campus_room207";

interface TilePoint {
  x: number;
  y: number;
}

const propArts = [
  "bed", "desk", "wardrobe", "window", "door",
  "notice", "stairs", "rug", "lamp", "bookshelf",
] as const;

export interface DormProp extends TilePoint {
  id: number;
  art: (typeof propArts)[number];
  width: number;
  height: number;
  sortY: number;
  layer: "ground" | "furniture" | "foreground";
}

export interface DormScene {
  title: string;
  spawn: TilePoint;
  entries: Partial<Record<string, TilePoint>>;
  rows: string[];
  groundTiles: number[];
  props: DormProp[];
  lights: (TilePoint & { radius: number; color: string })[];
}

type RecordValue = Record<string, unknown>;

function invalid(reason: string): never {
  throw new Error(`Invalid dorm map: ${reason}`);
}

function record(value: unknown): RecordValue {
  if (typeof value !== "object" || value === null || Array.isArray(value)) invalid("expected an object");
  return value as RecordValue;
}

function number(value: unknown, name: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) invalid(`${name} must be a finite number`);
  return value;
}

function integer(value: unknown, name: string, minimum: number, maximum: number): number {
  const result = number(value, name);
  if (!Number.isInteger(result) || result < minimum || result > maximum) invalid(`${name} is out of bounds`);
  return result;
}

function property(object: RecordValue, name: string): unknown {
  if (object.properties === undefined) return undefined;
  if (!Array.isArray(object.properties)) invalid("expected custom properties");
  const matches = object.properties.map(record).filter(entry => entry.name === name);
  if (matches.length > 1) invalid(`duplicate property ${name}`);
  return matches[0]?.value;
}

/** Reads the finite orthogonal Tiled subset used by the dorm. Locations and event permissions remain in Rust. */
export function loadDormMap(raw: unknown, expectedId?: DormMapId): DormScene {
  const map = record(raw);
  if (map.type !== "map" || map.orientation !== "orthogonal" || map.infinite !== false) {
    invalid("expected a finite orthogonal Tiled map");
  }
  const id = property(map, "mapId");
  if ((id !== "campus_dorm_floor2" && id !== "campus_room207") || (expectedId !== undefined && id !== expectedId)) {
    invalid("unexpected mapId");
  }
  const title = property(map, "title");
  if (typeof title !== "string" || !title.trim()) invalid("missing title");
  const width = integer(map.width, "width", 1, 128);
  const height = integer(map.height, "height", 1, 128);
  const tileWidth = integer(map.tilewidth, "tilewidth", 1, 256);
  const tileHeight = integer(map.tileheight, "tileheight", 1, 256);
  if (!Array.isArray(map.layers)) invalid("expected map layers");
  const layers = map.layers.map(record);

  function layer(name: string, type: string) {
    const matches = layers.filter(entry => entry.name === name);
    if (matches.length !== 1 || matches[0].type !== type) invalid(`missing or invalid ${name} layer`);
    const match = matches[0];
    if ((match.offsetx ?? 0) !== 0 || (match.offsety ?? 0) !== 0) invalid(`offset ${name} layer`);
    return match;
  }

  const usedIds = new Set<number>();
  function objects(name: string) {
    const collection = layer(name, "objectgroup").objects;
    if (!Array.isArray(collection)) invalid(`invalid ${name} objects`);
    return collection.map(value => {
      const entry = record(value);
      const objectId = integer(entry.id, "object ID", 1, Number.MAX_SAFE_INTEGER);
      if (usedIds.has(objectId)) invalid(`duplicate object ID ${objectId}`);
      usedIds.add(objectId);
      if ((entry.rotation ?? 0) !== 0) invalid(`rotated object ${objectId}`);
      return entry;
    });
  }

  const ground = layer("Ground", "tilelayer");
  if (ground.width !== width || ground.height !== height || !Array.isArray(ground.data)
    || ground.data.length !== width * height) invalid("Ground tile data has the wrong size");
  const groundTiles = ground.data.map(tile => integer(tile, "ground tile", 1, 4));
  const grid = Array.from({ length: height }, () => Array<string>(width).fill("."));

  function position(object: RecordValue) {
    return { x: number(object.x, "object x") / tileWidth, y: number(object.y, "object y") / tileHeight };
  }

  function cell(object: RecordValue) {
    const { x, y } = position(object);
    return { x: integer(x, "cell x", 0, width - 1), y: integer(y, "cell y", 0, height - 1) };
  }

  function point(object: RecordValue) {
    if (object.point !== true) invalid("expected a point object");
    return cell(object);
  }

  for (const object of objects("Collision")) {
    const { x, y } = cell(object);
    const w = integer(number(object.width, "collision width") / tileWidth, "collision width", 1, width - x);
    const h = integer(number(object.height, "collision height") / tileHeight, "collision height", 1, height - y);
    const surface = property(object, "surface");
    if (surface !== undefined && surface !== "wall") invalid("unknown collision surface");
    const glyph = surface === "wall" ? "#" : "X";
    for (let row = y; row < y + h; row++) grid[row].fill(glyph, x, x + w);
  }

  const requiredMarkers = new Set(id === "campus_room207" ? ["D", "K"] : ["D", "S", "N"]);
  const interactions = objects("Interactions").map(object => {
    const { x, y } = point(object);
    const marker = property(object, "marker");
    if (typeof marker !== "string" || !requiredMarkers.delete(marker)) invalid("unknown or duplicate interaction marker");
    if (grid[y][x] !== ".") invalid("interaction overlaps collision or another marker");
    grid[y][x] = marker;
    return { x, y, marker };
  });
  if (requiredMarkers.size > 0) invalid("missing required interaction marker");

  let spawn: TilePoint | undefined;
  const entries: DormScene["entries"] = {};
  for (const object of objects("Spawns")) {
    const location = point(object);
    if (grid[location.y][location.x] !== ".") invalid("spawn must be walkable");
    const from = property(object, "from");
    if (from === undefined) {
      if (spawn) invalid("more than one default spawn");
      spawn = location;
    } else {
      if (typeof from !== "string" || !/^[a-z][a-z0-9_]*$/.test(from)) invalid("invalid spawn source");
      if (Object.hasOwn(entries, from)) invalid("duplicate spawn source");
      entries[from] = location;
    }
  }
  if (!spawn) invalid("missing default spawn");

  function readProps(name: string, layerName: DormProp["layer"]): DormProp[] {
    return objects(name).map(object => {
      const where = position(object);
      const w = number(object.width, "prop width") / tileWidth;
      const h = number(object.height, "prop height") / tileHeight;
      const sortY = number(property(object, "sortY"), "sortY") / tileHeight;
      const artName = property(object, "art");
      const art = propArts.find(kind => kind === artName);
      if (!art) invalid("unknown prop art");
      if (w <= 0 || h <= 0 || where.x < 0 || where.y < 0 || where.x + w > width || where.y + h > height
        || sortY < 0 || sortY > height) invalid("prop bounds are outside the map");
      return { id: number(object.id, "prop ID"), ...where, width: w, height: h, sortY, art, layer: layerName };
    });
  }

  const props = [
    ...readProps("Ground Props", "ground"),
    ...readProps("Furniture", "furniture"),
    ...readProps("Foreground", "foreground"),
  ];
  const lights = objects("Lighting").map(object => {
    if (object.point !== true) invalid("expected a light point");
    const where = position(object);
    const radius = number(property(object, "radius"), "light radius") / tileWidth;
    const color = property(object, "color");
    if (typeof color !== "string" || !/^#[a-f\d]{6}$/i.test(color)) invalid("invalid light color");
    if (where.x < 0 || where.x >= width || where.y < 0 || where.y >= height || radius <= 0) invalid("invalid light bounds");
    return { ...where, radius, color };
  });

  // Markers occupy tiles. Reachability is measured to their adjacent interaction cells.
  function neighbors({ x, y }: TilePoint) {
    return [{ x: x - 1, y }, { x: x + 1, y }, { x, y: y - 1 }, { x, y: y + 1 }];
  }
  const queue = [spawn];
  const reached = new Set([spawn.y * width + spawn.x]);
  for (const cell of queue) {
    for (const candidate of neighbors(cell)) {
      if (grid[candidate.y]?.[candidate.x] !== ".") continue;
      const key = candidate.y * width + candidate.x;
      if (reached.has(key)) continue;
      reached.add(key);
      queue.push(candidate);
    }
  }
  const canReach = ({ x, y }: TilePoint) => grid[y]?.[x] === "." && reached.has(y * width + x);
  if (Object.values(entries).some(entry => entry && !canReach(entry))) invalid("unreachable entry spawn");
  for (const interaction of interactions) {
    if (!neighbors(interaction).some(canReach)) invalid(`unreachable interaction ${interaction.marker}`);
  }

  return { title, spawn, entries, rows: grid.map(row => row.join("")), groundTiles, props, lights };
}

export const authoredDormMaps: Record<DormMapId, DormScene> = {
  campus_dorm_floor2: loadDormMap(JSON.parse(floor2Source), "campus_dorm_floor2"),
  campus_room207: loadDormMap(JSON.parse(room207Source), "campus_room207"),
};

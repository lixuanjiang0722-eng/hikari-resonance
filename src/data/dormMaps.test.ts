import { expect, it } from "vitest";
import roomSource from "./dorm-maps/room207.tmj?raw";
import { authoredDormMaps, loadDormMap } from "./dormMaps";

type DraftProperty = { name: string; value: unknown };

interface DraftObject {
  id: number;
  x: number;
  y: number;
  properties?: DraftProperty[];
}

interface DraftLayer {
  name: string;
  type: string;
  objects?: DraftObject[];
}

interface DraftMap {
  orientation: string;
  properties: DraftProperty[];
  layers: DraftLayer[];
}

const roomDraft = (): DraftMap => JSON.parse(roomSource);
const objects = (draft: DraftMap, layer: string) => draft.layers.find(entry => entry.name === layer)!.objects!;

it("authors both floors in Tiled and preserves the existing movement and interaction positions", () => {
  const hallway = authoredDormMaps.campus_dorm_floor2;
  const room = authoredDormMaps.campus_room207;
  expect(hallway.spawn).toEqual({ x: 2, y: 4 });
  expect(hallway.entries.campus_dorm).toEqual(hallway.spawn);
  expect(hallway.entries.campus_room207).toEqual({ x: 10, y: 2 });
  expect(hallway.rows[2].slice(2, 11)).toBe(".........");
  expect(hallway.rows[3][2]).toBe(".");
  expect(hallway.rows[4][1]).toBe("S");
  expect(hallway.rows[4][5]).toBe("N");
  expect(hallway.rows[1][10]).toBe("D");

  expect(room.spawn).toEqual({ x: 5, y: 4 });
  expect(room.entries.campus_dorm_floor2).toEqual(room.spawn);
  expect(room.rows[3].slice(5, 11)).toBe(".....K");
  expect(room.rows[5][5]).toBe("D");
  expect(room.rows[0][7]).toBe("#");
  expect([room.rows[1][7], room.rows[2][7], room.rows[3][7]]).toEqual([".", "X", "."]);
});

it("projects authored artwork and light data into tile coordinates", () => {
  const room = authoredDormMaps.campus_room207;
  expect(room.groundTiles).toHaveLength(13 * 7);
  expect(room.props).toEqual(expect.arrayContaining([
    expect.objectContaining({ art: "rug", layer: "ground" }),
    expect.objectContaining({ art: "bookshelf", layer: "furniture", sortY: expect.closeTo(2.94) }),
    expect.objectContaining({ art: "door", layer: "foreground" }),
  ]));
  expect(room.lights).toContainEqual({ x: 1.8, y: 4.25, radius: 2.75, color: "#ffd393" });
});

it("fails early when map metadata, structural layers, or stable IDs are malformed", () => {
  const wrongOrientation = roomDraft();
  wrongOrientation.orientation = "isometric";
  expect(() => loadDormMap(wrongOrientation)).toThrow(/orthogonal/);
  expect(() => loadDormMap(roomDraft(), "campus_dorm_floor2")).toThrow(/mapId/);

  const missingCollision = roomDraft();
  missingCollision.layers = missingCollision.layers.filter(layer => layer.name !== "Collision");
  expect(() => loadDormMap(missingCollision)).toThrow(/Collision layer/);

  const duplicate = roomDraft();
  const furniture = objects(duplicate, "Furniture");
  furniture[1].id = furniture[0].id;
  expect(() => loadDormMap(duplicate)).toThrow(/duplicate object ID/);
});

it("rejects spawn or event points placed inside collision and unsupported prop names", () => {
  const spawnInWall = roomDraft();
  objects(spawnInWall, "Spawns")[0].x = 0;
  expect(() => loadDormMap(spawnInWall)).toThrow(/spawn must be walkable/);

  const blockedDoor = roomDraft();
  objects(blockedDoor, "Interactions")[0].y = 0;
  expect(() => loadDormMap(blockedDoor)).toThrow(/interaction overlaps collision/);

  const missingDoor = roomDraft();
  objects(missingDoor, "Interactions").shift();
  expect(() => loadDormMap(missingDoor)).toThrow(/missing required interaction marker/);

  const repeatedDoor = roomDraft();
  objects(repeatedDoor, "Interactions")[1].properties!.find(property => property.name === "marker")!.value = "D";
  expect(() => loadDormMap(repeatedDoor)).toThrow(/duplicate interaction marker/);

  const unknownProp = roomDraft();
  objects(unknownProp, "Furniture")[0].properties!.find(property => property.name === "art")!.value = "missing";
  expect(() => loadDormMap(unknownProp)).toThrow(/unknown prop art/);
});

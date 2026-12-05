import type { CampusScene, CampusScenery } from "./campusScenes";

const tileSize = 16;
type Rect = (color: string, x: number, y: number, width: number, height: number) => void;

const ink = "#343247";
const shadow = "#54445a";
const stoneShade = "#9c7b72";
const stone = "#cfab8f";
const stoneLight = "#f3d9ae";
const metal = "#514663";
const woodShade = "#76534c";
const wood = "#a57558";
const woodLight = "#d1a26d";
const mossShade = "#394e4c";
const leafShade = "#4d6655";
const leaf = "#678457";
const leafLight = "#8ea461";
const shoot = "#b0b875";
const waterDeep = "#36596e";
const water = "#4f8191";
const waterLight = "#83b5ad";
const glint = "#c8ddbc";

const indoorPalettes = {
  hall: { floor: "#c5a487", light: "#d3b194", joint: "#a8897a", wall: "#775c68", face: "#a78279" },
  study: { floor: "#b69587", light: "#c3a08d", joint: "#9b7980", wall: "#67566a", face: "#907c86" },
  dining: { floor: "#c6a188", light: "#d4b28e", joint: "#a48475", wall: "#815e61", face: "#a77a6d" },
  residence: { floor: "#b39a9e", light: "#c2a8a4", joint: "#967d88", wall: "#6d556d", face: "#947788" },
};

function drawStonePath(rect: Rect, column: number, row: number) {
  rect("#b5a185", 0, 0, 16, 16);
  rect("#dbc4a1", 0, 1, 16, 6);
  rect("#d4ba97", 0, 9, 16, 6);
  rect("#c4ad90", 0, 7, 16, 1);
  rect("#bda78d", 0, 15, 16, 1);
  rect("#b9a286", 5 * ((row + column) % 3), 1, 1, 6);
  rect("#b9a286", (5 * ((row + column) % 3) + 8) % 16, 9, 1, 6);
  if ((column * 3 + row * 5) % 11 < 3) {
    rect("#ead0a9", 2, 3, 5, 1);
    rect("#c4ad90", 11, 12, 3, 1);
  }
}

function drawLawn(rect: Rect, column: number, row: number) {
  rect("#7f9363", 0, 0, 16, 16);
  const x = 1 + (column * 3 + row * 7) % 11;
  const y = 2 + (column * 7 + row * 2) % 10;
  rect("#738860", x, y, 4, 1);
  rect("#9eab6b", x + 1, y - 1, 1, 2);
  if ((column + row * 3) % 4 === 0) {
    rect("#bdba78", 9, 11, 1, 2);
    rect("#a0a86c", 2, 12, 2, 1);
  }
}

function drawShrub(rect: Rect, x: number, y: number) {
  rect(mossShade, x + 1, y + 3, 11, 7);
  rect(leafShade, x, y + 3, 10, 5);
  rect(leaf, x + 2, y + 1, 8, 6);
  rect(leafLight, x + 3, y, 5, 3);
  rect(shoot, x + 4, y + 1, 2, 1);
  rect(leafLight, x + 2, y + 6, 3, 1);
}

function drawExteriorTile(rect: Rect, tile: string, column: number, row: number, lastColumn: number) {
  if (tile === "#") {
    rect(mossShade, 0, 0, 16, 16);
    if (column === 0 || column === lastColumn) {
      const innerEdge = column === 0 ? 1 : 7;
      rect(stoneShade, innerEdge, 0, 8, 16);
      rect(stone, innerEdge, 0, 6, 16);
      rect(stoneLight, innerEdge + 1, 0, 1, 16);
      rect(mossShade, innerEdge, (row % 2) * 5 + 6, 8, 1);
      return;
    }
    rect(stone, 0, 4, 16, 9);
    rect(stoneLight, 0, 4, 16, 2);
    rect(stoneShade, (row % 2) * 7 + 4, 7, 1, 5);
    rect(stoneShade, 0, 12, 16, 2);
    rect(leafShade, 0, 0, 16, 3);
    return;
  }
  if (tile === "Y") {
    drawLawn(rect, column, row);
    return;
  }
  drawStonePath(rect, column, row);
  if (tile === "g") {
    rect(stoneShade, 0, 1, 16, 14);
    rect(stoneLight, 0, 1, 16, 2);
    rect(leafShade, 1, 3, 14, 9);
    drawShrub(rect, 2, 3);
  }
}

function drawDoor(rect: Rect) {
  rect(ink, 1, 1, 14, 14);
  rect(stone, 2, 1, 12, 3);
  rect(stoneShade, 2, 4, 2, 9);
  rect(stoneShade, 12, 4, 2, 9);
  rect(wood, 5, 4, 6, 8);
  rect(woodShade, 7, 4, 1, 8);
  rect(woodLight, 9, 8, 1, 1);
  rect(stoneLight, 2, 13, 12, 1);
  rect(stone, 1, 14, 14, 1);
}

function drawFurniture(rect: Rect, shelf: boolean) {
  rect(shadow, 2, 3, 13, 11);
  rect(woodShade, 1, 2, 13, 11);
  rect(woodLight, 1, 2, 13, 2);
  if (shelf) {
    const books = ["#ae6966", "#d9b677", "#789589", "#7d6882", "#dbbd8c"];
    books.forEach((color, index) => rect(color, 2 + index * 2, 5 - index % 2, 2, 5 + index % 2));
    rect(woodLight, 1, 10, 13, 1);
  } else {
    rect(wood, 2, 4, 11, 5);
    rect(stoneLight, 4, 5, 4, 2);
    rect(ink, 3, 12, 2, 2);
    rect(ink, 10, 12, 2, 2);
  }
}

function drawInteriorTile(rect: Rect, tile: string, column: number, row: number, scene: CampusScene) {
  const palette = scene.palette === "garden" ? indoorPalettes.hall : indoorPalettes[scene.palette];
  if (tile === "#") {
    rect(palette.wall, 0, 0, 16, 16);
    rect(palette.face, 0, 2, 16, 8);
    rect(stoneLight, 0, 1, 16, 1);
    rect(shadow, 0, 11, 16, 2);
    rect(shadow, 6, 4, 1, 6);
    return;
  }
  rect(palette.floor, 0, 0, 16, 16);
  rect(palette.light, 0, 1, 16, 1);
  rect(palette.joint, 0, 7, 16, 1);
  rect(palette.joint, 0, 15, 16, 1);
  rect(palette.joint, (column + row * 2) % 4 * 4, 0, 1, 7);
  rect(palette.joint, ((column + row * 2) % 4 * 4 + 8) % 16, 8, 1, 7);
  const object = scene.objects[tile];
  if (object && "destination" in object) {
    drawDoor(rect);
  } else if (tile === "b" || tile === "s" || object) {
    drawFurniture(rect, tile === "s");
  }
}

function drawFountain(rect: Rect) {
  rect(shadow, 4, 11, 24, 19);
  rect(shadow, 2, 14, 28, 12);
  rect(stoneShade, 5, 10, 22, 18);
  rect(stone, 2, 13, 28, 11);
  rect(stone, 6, 10, 20, 17);
  rect(stoneLight, 5, 13, 22, 10);
  rect(stoneLight, 8, 11, 16, 14);
  rect(waterDeep, 6, 14, 20, 8);
  rect(waterDeep, 9, 12, 14, 12);
  rect(water, 7, 15, 18, 7);
  rect(water, 10, 13, 12, 10);
  rect(stoneShade, 14, 12, 4, 9);
  rect(stone, 15, 12, 2, 7);
  rect(stoneLight, 12, 13, 8, 2);
  rect(stoneLight, 13, 11, 6, 2);
  rect(waterLight, 15, 4, 2, 7);
  rect(glint, 16, 3, 1, 8);
  rect(waterLight, 12, 7, 3, 1);
  rect(waterLight, 18, 8, 2, 2);
  rect(glint, 9, 17, 3, 1);
  rect(glint, 20, 19, 3, 1);
  rect(waterLight, 11, 21, 4, 1);
  rect(stoneLight, 7, 25, 18, 1);
}

function drawPlanter(rect: Rect, terrace: boolean) {
  rect(shadow, 2, 12, 29, 17);
  rect(stoneShade, 1, 10, 29, 17);
  rect(stone, 1, 10, 29, 3);
  rect(stoneLight, 1, 10, 29, 1);
  rect(leafShade, 3, 13, 25, 10);
  drawShrub(rect, 4, terrace ? 12 : 9);
  drawShrub(rect, 11, terrace ? 13 : 7);
  drawShrub(rect, 19, terrace ? 12 : 9);
  rect("#d39e91", 8, 17, 2, 2);
  rect("#e7bd9a", 17, 16, 2, 2);
  rect("#dbc797", 22, 18, 2, 2);
  rect(stoneLight, 1, 23, 29, 2);
}

const roofs = {
  slate: { eave: "#554663", middle: "#6b5876", top: "#917e97" },
  teal: { eave: "#34555a", middle: "#487072", top: "#698c82" },
  clay: { eave: "#684552", middle: "#925a57", top: "#b67c69" },
  moss: { eave: "#3d5650", middle: "#60715a", top: "#869165" },
};

function drawRoof(rect: Rect, roof: keyof typeof roofs) {
  const { eave, middle, top } = roofs[roof];
  rect(eave, 1, 14, 30, 2);
  rect(middle, 3, 12, 26, 2);
  rect(middle, 5, 10, 22, 2);
  rect(middle, 7, 8, 18, 2);
  rect(top, 9, 6, 14, 2);
  rect(top, 12, 4, 8, 2);
  rect(top, 15, 3, 2, 1);
  rect(eave, 6, 12, 1, 3);
  rect(eave, 12, 8, 1, 6);
  rect(eave, 18, 8, 1, 6);
  rect(eave, 25, 12, 1, 3);
  rect(stoneLight, 3, 15, 26, 1);
}

function drawBuilding(rect: Rect, pavilion: boolean, roof: keyof typeof roofs) {
  rect(shadow, 4, 14, 25, 17);
  if (!pavilion) {
    rect(stoneShade, 5, 14, 22, 13);
    rect(stone, 6, 14, 20, 11);
    rect(ink, 12, 16, 8, 10);
    rect(wood, 13, 17, 6, 8);
    rect(woodShade, 16, 17, 1, 8);
    rect(woodLight, 17, 21, 1, 1);
    rect(waterDeep, 8, 18, 2, 3);
    rect(waterDeep, 22, 18, 2, 3);
    rect(waterLight, 8, 18, 2, 1);
    rect(waterLight, 22, 18, 2, 1);
  }
  rect(stoneShade, 6, 15, 3, 10);
  rect(stoneShade, 23, 15, 3, 10);
  rect(stoneLight, 6, 15, 1, 10);
  rect(stoneLight, 23, 15, 1, 10);
  rect(stoneLight, 5, 25, 22, 2);
  rect(stone, 4, 27, 24, 2);
  rect(stoneShade, 3, 29, 26, 1);
  drawRoof(rect, roof);
}

function drawGate(rect: Rect) {
  rect(shadow, 1, 19, 30, 8);
  rect(metal, 6, 12, 20, 2);
  rect(metal, 6, 22, 20, 2);
  for (let x = 7; x < 26; x += 3) {
    rect(ink, x, 11, 1, 12);
    rect(woodLight, x, 10, 1, 2);
  }
  rect(stoneShade, 2, 8, 4, 17);
  rect(stone, 2, 8, 2, 16);
  rect(stoneShade, 26, 8, 4, 17);
  rect(stone, 26, 8, 2, 16);
  rect(stoneLight, 1, 6, 6, 2);
  rect(stoneLight, 25, 6, 6, 2);
}

function drawBench(rect: Rect) {
  rect(shadow, 6, 15, 22, 11);
  rect(ink, 6, 10, 2, 15);
  rect(ink, 24, 10, 2, 15);
  rect(woodShade, 4, 10, 24, 11);
  rect(woodLight, 4, 10, 24, 2);
  rect(wood, 4, 13, 24, 2);
  rect(woodLight, 4, 17, 24, 2);
}

function drawKiosk(rect: Rect) {
  rect(shadow, 10, 19, 15, 9);
  rect(woodShade, 11, 12, 2, 15);
  rect(woodShade, 20, 12, 2, 15);
  rect(ink, 7, 5, 18, 16);
  rect(woodLight, 8, 5, 16, 2);
  rect(waterDeep, 9, 8, 14, 10);
  rect(water, 10, 9, 12, 8);
  rect(stoneLight, 12, 10, 5, 1);
  rect(stoneLight, 16, 11, 1, 4);
  rect(stoneLight, 16, 14, 4, 1);
  rect(leafLight, 11, 13, 3, 2);
}

const artPainters: Record<CampusScenery["art"], (rect: Rect, placement: CampusScenery) => void> = {
  fountain: drawFountain,
  planter: rect => drawPlanter(rect, false),
  terracePlanter: rect => drawPlanter(rect, true),
  entrance: (rect, placement) => drawBuilding(rect, false, placement.roof ?? "slate"),
  gate: drawGate,
  pavilion: rect => drawBuilding(rect, true, "teal"),
  bench: drawBench,
  kiosk: drawKiosk,
};

function sceneryRect(paint: Rect, { x, y, columns, rows }: CampusScenery): Rect {
  return (color, dx, dy, width, height) => {
    const scale = 32;
    const left = Math.round(tileSize * (x + columns * dx / scale));
    const top = Math.round(tileSize * (y + rows * dy / scale));
    const right = Math.round(tileSize * (x + columns * (dx + width) / scale));
    const bottom = Math.round(tileSize * (y + rows * (dy + height) / scale));
    paint(color, left, top, right - left, bottom - top);
  };
}

export function paintCampusPixelArt(context: CanvasRenderingContext2D, scene: CampusScene): void {
  context.imageSmoothingEnabled = false;
  const paint: Rect = (color, x, y, width, height) => {
    context.fillStyle = color;
    context.fillRect(x, y, width, height);
  };
  const lastColumn = scene.rows[0].length - 1;
  scene.rows.forEach((row, y) => Array.from(row).forEach((tile, x) => {
    const atTile: Rect = (color, dx, dy, width, height) =>
      paint(color, x * tileSize + dx, y * tileSize + dy, width, height);
    if (scene.palette === "garden") drawExteriorTile(atTile, tile, x, y, lastColumn);
    else drawInteriorTile(atTile, tile, x, y, scene);
  }));
  [...(scene.scenery ?? [])]
    .sort((a, b) => a.y + a.rows - b.y - b.rows)
    .forEach(placement => artPainters[placement.art](sceneryRect(paint, placement), placement));
}

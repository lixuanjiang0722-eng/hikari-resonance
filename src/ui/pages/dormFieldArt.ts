import type { DormScene } from "../../data/dormMaps";

export const dormTilePixels = 32;

type Rect = (color: string, x: number, y: number, width: number, height: number) => void;
export type DormArt = DormScene["props"][number]["art"] | "kanna";

const ink = "#2c2436";
const shade = "#493140";
const walnut = "#725047";
const wood = "#9c6a50";
const honey = "#c18a61";
const brass = "#deb77a";
const linen = "#f3dfb9";
const plum = "#815b78";
const lilac = "#aa7f96";
const slate = "#49526b";
const glass = "#6486a0";
const mist = "#a9b5b4";

function paintRect(ctx: CanvasRenderingContext2D): Rect {
  return (color, x, y, width, height) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, width, height);
  };
}

function drawWall(rect: Rect, top: boolean, bottom: boolean, side: boolean, column: number) {
  rect(ink, 0, 0, 32, 32);
  if (side && !top && !bottom) {
    rect(shade, 9, 0, 14, 32);
    rect("#956e73", 11, 0, 7, 32);
    rect("#b29490", 12, 0, 2, 32);
    rect(walnut, 18, 0, 4, 32);
    rect("#564052", 9, 15, 14, 1);
    return;
  }
  rect("#5d4055", 0, 5, 32, 22);
  rect("#9e797e", 0, 7, 32, top ? 13 : 10);
  rect("#c29a8d", 0, 7, 32, 2);
  rect(shade, (column % 2) * 16 + 7, 10, 1, 8);
  rect(walnut, 0, 22, 32, 5);
  rect(honey, 0, 22, 32, 1);
  rect("#201b2b", 0, 28, 32, 4);
}

function drawPlanks(rect: Rect, column: number, row: number, floor: number) {
  const corridor = floor === 4;
  const tones = corridor ? ["#736071", "#7d6774", "#826772"] : ["#81594f", "#90624f", "#9d6c53"];
  const seed = column * 11 + row * 7 + (floor === 2 ? 2 : 0);
  rect(tones[0], 0, 0, 32, 32);
  for (let plank = 0; plank < 4; plank += 1) {
    const y = plank * 8;
    const seam = (seed + plank * 13) % 29;
    rect(tones[(seed + plank) % tones.length], 0, y, 32, 7);
    rect(corridor ? "#a2868c" : "#b78164", 0, y, 32, 1);
    rect(corridor ? "#644f61" : "#68464a", seam, y + 1, 1, 6);
    rect(tones[0], (seam + 7) % 20, y + 3, 10, 1);
    rect(corridor ? "#907583" : "#a87558", (seam + 3) % 24, y + 5, 7, 1);
  }
  if (row === 1) rect("#48303c", 0, 0, 32, 2);
}

export function paintDormTerrain(ctx: CanvasRenderingContext2D, scene: DormScene) {
  ctx.imageSmoothingEnabled = false;
  const paint = paintRect(ctx);
  const columns = scene.rows[0].length;
  scene.rows.forEach((row, y) => Array.from(row).forEach((tile, x) => {
    const rect: Rect = (color, dx, dy, width, height) =>
      paint(color, x * dormTilePixels + dx, y * dormTilePixels + dy, width, height);
    const floor = scene.groundTiles[y * columns + x];
    if (tile === "#") {
      drawWall(rect, y === 0, y === scene.rows.length - 1, x === 0 || x === row.length - 1, x);
    } else if (floor === 3) {
      rect(ink, 0, 0, 32, 32);
    } else {
      drawPlanks(rect, x, y, floor);
    }
  }));
}

function drawBed(rect: Rect) {
  rect(shade, 4, 4, 26, 27);
  rect(walnut, 2, 2, 27, 27);
  rect(wood, 3, 2, 25, 4);
  rect(honey, 4, 2, 23, 1);
  rect(brass, 2, 1, 2, 3);
  rect(brass, 27, 1, 2, 3);
  rect(linen, 4, 6, 23, 20);
  rect("#f9e9cd", 6, 7, 18, 5);
  rect("#ceb0a4", 6, 11, 19, 2);
  rect(plum, 4, 14, 23, 12);
  rect(lilac, 5, 14, 21, 3);
  rect("#644664", 5, 23, 21, 3);
  for (let x = 7; x < 25; x += 4) {
    rect("#a87491", x, 18, 2, 1);
    rect("#a87491", x + 1, 20, 2, 1);
  }
  rect(wood, 3, 26, 25, 2);
  rect(ink, 4, 28, 3, 2);
  rect(ink, 24, 28, 3, 2);
}

function drawDesk(rect: Rect) {
  rect(shade, 3, 5, 27, 25);
  rect(walnut, 3, 4, 25, 18);
  rect(honey, 2, 4, 27, 12);
  rect(wood, 3, 6, 25, 8);
  rect(brass, 2, 4, 27, 1);
  rect(wood, 4, 17, 7, 4);
  rect(wood, 20, 17, 7, 4);
  rect(brass, 6, 18, 3, 1);
  rect(brass, 22, 18, 3, 1);
  rect(ink, 4, 22, 3, 5);
  rect(ink, 24, 22, 3, 5);
  rect(linen, 12, 8, 8, 5);
  rect("#b09183", 16, 8, 1, 5);
  rect(plum, 21, 7, 4, 3);
  rect(wood, 11, 20, 10, 7);
  rect(honey, 12, 20, 8, 2);
  rect(shade, 12, 27, 2, 3);
  rect(shade, 18, 27, 2, 3);
}

function drawWardrobe(rect: Rect) {
  rect(ink, 4, 3, 26, 28);
  rect(walnut, 2, 1, 27, 28);
  rect(wood, 2, 1, 27, 5);
  rect(honey, 3, 1, 25, 1);
  rect(shade, 4, 6, 23, 20);
  rect(wood, 5, 7, 10, 17);
  rect(wood, 16, 7, 10, 17);
  rect(walnut, 6, 9, 8, 13);
  rect(walnut, 17, 9, 8, 13);
  rect(honey, 6, 9, 1, 13);
  rect(honey, 17, 9, 1, 13);
  rect(brass, 12, 16, 1, 3);
  rect(brass, 18, 16, 1, 3);
  rect(honey, 3, 26, 25, 2);
  rect(ink, 4, 29, 3, 2);
  rect(ink, 24, 29, 3, 2);
}

function drawWindow(rect: Rect) {
  rect(shade, 3, 1, 26, 27);
  rect(walnut, 5, 2, 22, 22);
  rect(slate, 7, 4, 18, 18);
  rect(glass, 8, 5, 16, 16);
  rect(mist, 8, 6, 5, 13);
  rect("#9baabd", 18, 5, 3, 9);
  rect(wood, 15, 4, 2, 18);
  rect(wood, 7, 12, 18, 2);
  rect(plum, 3, 2, 4, 22);
  rect(plum, 25, 2, 4, 22);
  rect(lilac, 4, 3, 1, 16);
  rect(lilac, 26, 3, 1, 16);
  rect(honey, 4, 23, 24, 3);
  rect(brass, 4, 23, 24, 1);
}

function drawDoor(rect: Rect) {
  rect(shade, 2, 1, 28, 31);
  rect(walnut, 5, 2, 22, 28);
  rect(honey, 5, 2, 22, 3);
  rect(ink, 9, 6, 14, 22);
  rect(wood, 9, 6, 8, 23);
  rect(honey, 9, 7, 2, 20);
  rect(walnut, 11, 10, 4, 6);
  rect(walnut, 11, 20, 4, 6);
  rect(brass, 15, 17, 2, 2);
  rect(brass, 21, 8, 4, 2);
  rect(honey, 4, 29, 24, 2);
}

function drawNotice(rect: Rect) {
  rect(shade, 3, 4, 27, 25);
  rect(walnut, 2, 3, 27, 24);
  rect(honey, 3, 4, 25, 20);
  rect(wood, 4, 5, 23, 18);
  rect(linen, 6, 7, 8, 11);
  rect(linen, 16, 9, 8, 10);
  rect(brass, 10, 6, 2, 3);
  rect(plum, 18, 8, 2, 3);
  rect("#af8775", 8, 11, 4, 1);
  rect("#af8775", 8, 13, 4, 1);
  rect("#af8775", 18, 13, 4, 1);
}

function drawStairs(rect: Rect) {
  rect(ink, 1, 1, 30, 30);
  for (let step = 0; step < 5; step += 1) {
    const y = 4 + step * 5;
    rect("#685369", 4, y, 24, 4);
    rect("#a78e94", 4, y, 24, 1);
  }
  rect(walnut, 2, 3, 3, 25);
  rect(walnut, 27, 3, 3, 25);
  rect(brass, 2, 3, 1, 25);
}

function drawRug(rect: Rect) {
  rect(shade, 1, 2, 31, 29);
  rect(plum, 1, 1, 30, 28);
  rect("#c5958b", 2, 2, 28, 26);
  rect("#69445f", 3, 3, 26, 24);
  rect("#97687d", 4, 4, 24, 22);
  rect("#d09697", 14, 8, 4, 14);
  rect("#d09697", 11, 11, 10, 8);
  rect("#d7a99a", 9, 13, 14, 4);
  rect(plum, 13, 13, 6, 4);
  rect(linen, 15, 14, 2, 2);
  for (let i = 0; i < 6; i += 1) {
    rect("#d5a58b", 4 + i * 4, 1, 1, 3);
    rect("#d5a58b", 4 + i * 4, 27, 1, 3);
  }
}

function drawLamp(rect: Rect) {
  rect(shade, 8, 23, 17, 6);
  rect(walnut, 10, 22, 12, 5);
  rect(brass, 14, 14, 3, 10);
  rect(honey, 10, 7, 12, 8);
  rect(brass, 8, 11, 16, 5);
  rect(linen, 9, 13, 14, 3);
  rect("#fff2c3", 15, 7, 3, 7);
}

function drawBookshelf(rect: Rect) {
  rect(ink, 4, 2, 27, 29);
  rect(walnut, 2, 1, 27, 29);
  rect(honey, 3, 1, 25, 3);
  const spines = ["#9a697f", "#bb8968", "#708a85", "#a58b61", "#67758e"];
  for (let shelf = 0; shelf < 3; shelf += 1) {
    const y = 5 + shelf * 8;
    rect(shade, 4, y, 23, 7);
    spines.forEach((color, index) => {
      const x = 5 + index * 4;
      rect(color, x, y + index % 2, 3, 6 - index % 2);
      rect("#d4a681", x, y + 2, 3, 1);
    });
    rect(honey, 3, y + 6, 25, 2);
  }
  rect(wood, 2, 4, 2, 24);
  rect(wood, 27, 4, 2, 24);
}

function drawKanna(rect: Rect) {
  rect("#37283d", 9, 27, 15, 3);
  rect("#432e46", 8, 4, 16, 15);
  rect("#72455d", 10, 3, 12, 13);
  rect("#a76c7a", 11, 4, 8, 2);
  rect("#f0c2a8", 11, 9, 10, 9);
  rect("#825167", 10, 7, 9, 4);
  rect("#39293d", 13, 13, 1, 2);
  rect("#39293d", 19, 13, 1, 2);
  rect(linen, 12, 18, 9, 6);
  rect("#c5a1a4", 9, 19, 4, 4);
  rect("#c5a1a4", 21, 19, 3, 4);
  rect(plum, 11, 23, 11, 3);
  rect(ink, 12, 26, 4, 2);
  rect(ink, 18, 26, 4, 2);
}

const painters: Record<DormArt, (rect: Rect) => void> = {
  bed: drawBed,
  desk: drawDesk,
  wardrobe: drawWardrobe,
  window: drawWindow,
  door: drawDoor,
  notice: drawNotice,
  stairs: drawStairs,
  rug: drawRug,
  lamp: drawLamp,
  bookshelf: drawBookshelf,
  kanna: drawKanna,
};

export function paintDormArt(ctx: CanvasRenderingContext2D, art: DormArt, width: number, height: number) {
  ctx.imageSmoothingEnabled = false;
  const paint = paintRect(ctx);
  painters[art]((color, x, y, w, h) => {
    const left = Math.round(x * width / dormTilePixels);
    const top = Math.round(y * height / dormTilePixels);
    const right = Math.round((x + w) * width / dormTilePixels);
    const bottom = Math.round((y + h) * height / dormTilePixels);
    paint(color, left, top, right - left, bottom - top);
  });
}

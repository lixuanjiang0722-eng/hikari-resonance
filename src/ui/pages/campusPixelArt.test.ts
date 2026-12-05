import { expect, it } from "vitest";
import { paintCampusPixelArt } from "./campusPixelArt";
import { campusScenes, type CampusScene } from "./campusScenes";

function readPaint(scene: CampusScene) {
  const commands: { color: string; x: number; y: number; width: number; height: number }[] = [];
  const context = {
    imageSmoothingEnabled: true,
    fillStyle: "",
    fillRect(x: number, y: number, width: number, height: number) {
      commands.push({ color: this.fillStyle, x, y, width, height });
    },
  };
  paintCampusPixelArt(context as unknown as CanvasRenderingContext2D, scene);
  expect(context.imageSmoothingEnabled).toBe(false);
  return commands;
}

it("paints every existing campus scene on the integer pixel grid", () => {
  for (const scene of Object.values(campusScenes)) {
    if (!scene) continue;
    const commands = readPaint(scene);
    const columns = scene.rows[0].length;
    const rows = scene.rows.length;
    expect(commands.filter(({ width, height }) => width === 16 && height === 16)).toHaveLength(columns * rows);
    for (const { color, x, y, width, height } of commands) {
      expect(color).toMatch(/^#[a-f0-9]{6}$/);
      expect([x, y, width, height].every(Number.isInteger)).toBe(true);
      expect(x).toBeGreaterThanOrEqual(0);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(x + width).toBeLessThanOrEqual(columns * 16);
      expect(y + height).toBeLessThanOrEqual(rows * 16);
    }
  }
});

it("layers decorative plaza props without modifying the source map or placement order", () => {
  const scene = campusScenes.campus_gate!;
  const original = structuredClone(scene);
  const terrain = readPaint({ ...scene, scenery: undefined });
  const illustration = readPaint(scene);
  expect(illustration.length).toBeGreaterThan(terrain.length);
  expect(illustration.slice(0, terrain.length)).toEqual(terrain);
  expect(scene).toEqual(original);
});

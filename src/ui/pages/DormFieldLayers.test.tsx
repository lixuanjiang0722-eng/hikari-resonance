import { render } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { authoredDormMaps } from "../../data/dormMaps";
import { DormFieldLayers } from "./DormFieldLayers";

it("sorts the same player sprite behind and in front of the authored bookshelf", () => {
  const scene = authoredDormMaps.campus_room207;
  const shelf = scene.props.find(prop => prop.art === "bookshelf")!;
  expect(shelf).toBeDefined();
  const { container, rerender } = render(<DormFieldLayers scene={scene}
    player={{ x: 7, y: 1 }} facing="down" showKanna={false} />);
  const field = container.querySelector(".dorm-field")!;
  const actor = field.querySelector("[data-dorm-actor='hikari']")!;
  const prop = field.querySelector(`[data-dorm-prop='${shelf.id}']`)!;
  expect(actor.compareDocumentPosition(prop) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

  rerender(<DormFieldLayers scene={scene} player={{ x: 7, y: 3 }} facing="down"
    showKanna highlighted={{ x: 10, y: 3 }} />);
  expect(field.querySelector("[data-dorm-actor='hikari']")).toBe(actor);
  expect(prop.compareDocumentPosition(actor) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(field.querySelector("[data-dorm-actor='kanna']")).toBeInTheDocument();
  expect(field.querySelector(".dorm-field__cue")).toHaveTextContent("F");
});

it("paints 32-pixel map cells and displays the authored lights above local props", () => {
  const scene = authoredDormMaps.campus_room207;
  const context = { fillRect: vi.fn(), clearRect: vi.fn(), fillStyle: "", imageSmoothingEnabled: true };
  const getContext = vi.spyOn(HTMLCanvasElement.prototype, "getContext")
    .mockReturnValue(context as unknown as CanvasRenderingContext2D);
  vi.stubGlobal("CanvasRenderingContext2D", class {});

  try {
    const { container } = render(<DormFieldLayers scene={scene} player={scene.spawn}
      facing="up" showKanna={false} />);
    const terrain = container.querySelector(".dorm-field__terrain");
    expect(terrain).toHaveAttribute("width", String(scene.rows[0].length * 32));
    expect(terrain).toHaveAttribute("height", String(scene.rows.length * 32));
    expect(context.fillRect).toHaveBeenCalledWith(0, 0, 32, 32);
    expect(context.imageSmoothingEnabled).toBe(false);
    const lights = Array.from(container.querySelectorAll<HTMLElement>(".dorm-field__light"));
    expect(lights.map(light => light.style.getPropertyValue("--dorm-light-color"))).toEqual(scene.lights.map(light => light.color));
  } finally {
    getContext.mockRestore();
    vi.unstubAllGlobals();
  }
});

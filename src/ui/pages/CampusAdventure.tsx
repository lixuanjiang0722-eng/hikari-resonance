import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import type { ActionOffer, CurrentGame } from "../../data/gameSaves";
import { Button } from "../components";
import { formatDuration } from "../formatters/duration";
import type { CampusScene } from "./campusScenes";
import "./CampusAdventure.css";

const directions = {
  up: [0, -1], left: [-1, 0], down: [0, 1], right: [1, 0],
} as const;
type Facing = keyof typeof directions;
const keys = new Map<string, Facing>([
  ["arrowup", "up"], ["w", "up"], ["arrowleft", "left"], ["a", "left"],
  ["arrowdown", "down"], ["s", "down"], ["arrowright", "right"], ["d", "right"],
]);
const controls = [
  ["↑", "向上走", "up"], ["←", "向左走", "left"],
  ["↓", "向下走", "down"], ["→", "向右走", "right"],
] as const;
type Point = { x: number; y: number };

function beside(point: Point, direction: Facing): Point {
  const [dx, dy] = directions[direction];
  return { x: point.x + dx, y: point.y + dy };
}

function findTile(scene: CampusScene, tile: string): Point | undefined {
  const y = scene.rows.findIndex(row => row.includes(tile));
  return y < 0 ? undefined : { x: scene.rows[y].indexOf(tile), y };
}

function tileAt(scene: CampusScene, { x, y }: Point) {
  return scene.rows[y]?.[x];
}

function walkable(scene: CampusScene, point: Point) {
  const tile = tileAt(scene, point);
  return tile === "." || tile === "@";
}

function spawn(scene: CampusScene, from?: string): Point {
  const entry = Object.keys(scene.objects).find(tile => {
    const object = scene.objects[tile];
    return "destination" in object && object.destination === from;
  });
  const door = entry && findTile(scene, entry);
  if (door) {
    const approach = controls.map(([, , direction]) => beside(door, direction)).find(point => walkable(scene, point));
    if (approach) return approach;
  }
  return findTile(scene, "@") ?? { x: 1, y: 1 };
}

const tileStyles: Record<string, string> = {
  "#": "wall", g: "green", F: "fountain", b: "furniture", s: "shelf",
};

export function CampusAdventure({ game, scene, from, busy, onAction }: {
  game: CurrentGame;
  scene: CampusScene;
  from?: string;
  busy: boolean;
  onAction(offer: ActionOffer): void;
}) {
  const [position, setPosition] = useState(() => spawn(scene, from));
  const [facing, setFacing] = useState<Facing>("up");
  const [inspection, setInspection] = useState<{ label: string; description: string }>();
  const board = useRef<HTMLDivElement>(null);
  const inspectionPanel = useRef<HTMLElement>(null);

  useEffect(() => {
    if (inspection) inspectionPanel.current?.focus();
    else board.current?.focus();
  }, [inspection]);

  const nearby = [facing, ...controls.map(([, , direction]) => direction).filter(direction => direction !== facing)]
    .map(direction => beside(position, direction))
    .map(point => ({ point, object: scene.objects[tileAt(scene, point) ?? ""] }))
    .find(candidate => candidate.object);
  const object = nearby?.object;
  const offer = object && game.offers.find(option =>
    "destination" in object
      ? option.action.kind === "move" && option.action.target === object.destination
      : option.action.kind === object.action,
  );
  const status = object
    ? offer?.blocked ?? (!offer && "destination" in object ? "从这里暂时无法通行。" : undefined)
    : undefined;
  const canInteract = Boolean(object && !status && !busy);
  const quote = offer && [
    offer.seconds > 0 ? formatDuration(offer.seconds) : "",
    offer.costMinor > 0 ? `${(offer.costMinor / 100).toFixed(2)} ${game.state.currency}` : "",
  ].filter(Boolean).join(" · ");

  function move(direction: Facing) {
    if (busy || inspection) return;
    setFacing(direction);
    setPosition(previous => {
      const proposed = beside(previous, direction);
      return walkable(scene, proposed) ? proposed : previous;
    });
  }

  function interact() {
    if (!object || !canInteract || inspection) return;
    if (offer) onAction(offer);
    else if ("description" in object) setInspection(object);
  }

  function handleKeys(event: KeyboardEvent<HTMLDivElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.nativeEvent.isComposing) return;
    const key = event.key.toLowerCase();
    const direction = keys.get(key);
    if (direction) {
      event.preventDefault();
      move(direction);
    } else if (key === "f" || key === "enter") {
      event.preventDefault();
      if (!event.repeat) interact();
    }
  }

  return (
    <section className={`campus-adventure campus-adventure--${scene.palette}`} aria-label="校园探索">
      <header className="campus-scene-header">
        <h3>{game.state.locationName}</h3>
        <span>方向键 / WASD 移动 · <kbd>F</kbd> 互动</span>
      </header>
      <div ref={board} className="campus-board" tabIndex={0} onKeyDown={handleKeys}
        style={{ gridTemplateColumns: `repeat(${scene.rows[0].length}, minmax(0, 1fr))` }}
        aria-label={`校园步行地图，白川光在第 ${position.x + 1} 列第 ${position.y + 1} 行`}
        aria-describedby="campus-interaction" data-position={`${position.x},${position.y}`}>
        {scene.rows.flatMap((row, y) => Array.from(row, (tile, x) => {
          const marker = scene.objects[tile];
          const highlighted = !inspection && nearby?.point.x === x && nearby.point.y === y;
          const variant = marker ? ("destination" in marker ? "door" : "station") : tileStyles[tile] ?? "path";
          return <span aria-hidden="true" key={`${x},${y}`}
            className={`campus-tile campus-tile--${variant}${highlighted ? " campus-tile--nearby" : ""}`}>
            {marker && <span className="campus-marker">{marker.caption}</span>}
          </span>;
        }))}
        <span aria-hidden="true" className={`campus-player campus-player--${facing}`} style={{
          width: `${100 / scene.rows[0].length}%`, height: `${100 / scene.rows.length}%`,
          transform: `translate(${position.x * 100}%, ${position.y * 100}%)`,
        }}>
          <span className="campus-player-hair" />
          <span className="campus-player-face" />
          <span className="campus-player-coat" />
        </span>
      </div>
      <p className="campus-prompt" id="campus-interaction" role="status">
        {object ? <>{canInteract && <><kbd>F</kbd> · </>}{object.label}{status ? ` · ${status}` : quote ? ` · ${quote}` : ""}</>
          : "走到门口、柜台或公告栏旁边即可互动。"}
      </p>
      {inspection ? <section className="campus-inspection" ref={inspectionPanel} tabIndex={-1}
        aria-label={inspection.label} onKeyDown={event => {
          if (event.key === "Escape") setInspection(undefined);
        }}>
        <h4>{inspection.label}</h4>
        <p>{inspection.description}</p>
        <Button type="button" onClick={() => setInspection(undefined)}>回到地图</Button>
      </section> : <div className="campus-controls">
        {controls.map(([glyph, label, direction]) => (
          <Button type="button" variant="ghost" key={direction} aria-label={label} disabled={busy}
            onClick={() => { move(direction); board.current?.focus(); }}>{glyph}</Button>
        ))}
        <Button type="button" variant="primary" disabled={!canInteract} aria-keyshortcuts="F Enter"
          onClick={() => { board.current?.focus(); interact(); }}>{object?.label ?? "互动"}</Button>
      </div>}
    </section>
  );
}

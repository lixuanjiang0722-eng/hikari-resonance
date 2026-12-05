import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import type { ActionOffer, CurrentGame } from "../../data/gameSaves";
import { Button } from "../components";
import { formatDuration } from "../formatters/duration";
import type { CampusScene } from "./campusScenes";
import { HikariSprite, type Facing } from "./HikariSprite";
import { CampusDesk, deskIsComplete, isCampusDesk, type CampusDeskKind } from "./CampusDesk";
import "./CampusAdventure.css";

const directions = {
  up: [0, -1], left: [-1, 0], down: [0, 1], right: [1, 0],
} as const;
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

const headings = controls.map(([, , direction]) => direction);
const cellKey = ({ x, y }: Point) => `${x},${y}`;
const goalLocations = {
  register: { id: "campus_registration", label: "新生报到" },
  check_in: { id: "campus_dorm", label: "宿舍入住" },
};

function markedPath(scene: CampusScene, start: Point, target: Point): Set<string> {
  const end = new Set(headings.map(direction => cellKey(beside(target, direction))));
  const queue = [start];
  const startKey = cellKey(start);
  const parents = new Map<string, string | null>([[startKey, null]]);
  const path = new Set<string>();
  for (const point of queue) {
    const current = cellKey(point);
    if (end.has(current)) {
      for (let cell: string | null | undefined = current; cell && cell !== startKey; cell = parents.get(cell)) {
        path.add(cell);
      }
      break;
    }
    for (const direction of headings) {
      const next = beside(point, direction);
      const key = cellKey(next);
      if (!walkable(scene, next) || parents.has(key)) continue;
      parents.set(key, current);
      queue.push(next);
    }
  }
  return path;
}

const tileStyles: Record<string, string> = {
  "#": "wall", g: "green", F: "fountain", b: "furniture", s: "shelf",
};

export function CampusAdventure({
  game, scene, from, busy, onAction, guideEnabled, onGuideChange, desk, onDeskChange,
}: {
  game: CurrentGame;
  scene: CampusScene;
  from?: string;
  busy: boolean;
  guideEnabled: boolean;
  onGuideChange(enabled: boolean): void;
  desk?: CampusDeskKind;
  onDeskChange(desk?: CampusDeskKind): void;
  onAction(offer: ActionOffer): void;
}) {
  const [position, setPosition] = useState(() => spawn(scene, from));
  const columns = scene.rows[0].length;
  const rows = scene.rows.length;
  const [facing, setFacing] = useState<Facing>("up");
  const [inspection, setInspection] = useState<{ label: string; description: string }>();
  const board = useRef<HTMLDivElement>(null);
  const inspectionPanel = useRef<HTMLElement>(null);

  useEffect(() => {
    if (desk) return;
    if (inspection) inspectionPanel.current?.focus();
    else board.current?.focus();
  }, [desk, inspection]);

  const goal = game.openingGoal && goalLocations[game.openingGoal];
  const route = goal && game.routes.find(option => option.destinationId === goal.id);
  const nextMove = route && game.offers.find(offer => offer.id === route.firstOfferId && !offer.blocked)?.action;
  const marker = goal && Object.entries(scene.objects).find(([, candidate]) =>
    "destination" in candidate
      ? nextMove?.kind === "move" && candidate.destination === nextMove.target
      : game.state.locationId === goal.id && candidate.action === game.openingGoal,
  );
  const waypoint = guideEnabled && marker && findTile(scene, marker[0]);
  const trail = waypoint && markedPath(scene, position, waypoint);

  const nearby = [facing, ...headings.filter(direction => direction !== facing)]
    .map(direction => beside(position, direction))
    .map(point => ({ point, object: scene.objects[tileAt(scene, point) ?? ""] }))
    .find(candidate => candidate.object);
  const object = nearby?.object;
  const nearbyAction = object && "action" in object ? object.action : undefined;
  const nearbyDesk = isCampusDesk(nearbyAction) ? nearbyAction : undefined;
  const offer = object && game.offers.find(option =>
    "destination" in object
      ? option.action.kind === "move" && option.action.target === object.destination
      : option.action.kind === object.action,
  );
  const status = nearbyDesk && deskIsComplete(game, nearbyDesk) ? "已办理"
    : offer?.blocked ?? (object && !offer && "destination" in object ? "从这里暂时无法通行。" : undefined);
  const canInteract = Boolean(object && (nearbyDesk || !status) && !busy);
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
    if (nearbyDesk) onDeskChange(nearbyDesk);
    else if (offer) onAction(offer);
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

  if (desk) {
    return <CampusDesk desk={desk} game={game} busy={busy} onAction={onAction} onClose={() => onDeskChange()} />;
  }

  return (
    <section className={`campus-adventure campus-adventure--${scene.palette}`} aria-label="校园探索">
      <header className="campus-scene-header">
        <h3>{game.state.locationName}</h3>
        <span>方向键 / WASD 移动 · <kbd>F</kbd> 互动</span>
      </header>
      {goal && <div className="campus-objective" aria-label="开学指引">
        <p><strong>{goal.label}</strong>{guideEnabled && ` · ${marker ? marker[1].caption : "当前没有开放路线"}`}</p>
        <Button type="button" variant="ghost" aria-pressed={guideEnabled}
          onClick={() => { onGuideChange(!guideEnabled); board.current?.focus(); }}>路线指引</Button>
      </div>}
      <div ref={board} className={`campus-board${scene.scenery ? " campus-board--illustrated" : ""}`} tabIndex={0} onKeyDown={handleKeys}
        style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
        aria-label={`校园步行地图，白川光在第 ${position.x + 1} 列第 ${position.y + 1} 行`}
        aria-describedby="campus-interaction" data-position={`${position.x},${position.y}`}>
        {scene.rows.flatMap((row, y) => Array.from(row, (tile, x) => {
          const object = scene.objects[tile];
          const highlighted = !inspection && nearby?.point.x === x && nearby.point.y === y;
          const variant = tileStyles[tile] ?? (object ? ("destination" in object ? "door" : "station") : "path");
          const destination = waypoint && waypoint.x === x && waypoint.y === y;
          const pathStep = trail && trail.has(cellKey({ x, y }));
          return <span aria-hidden="true" key={`${x},${y}`}
            className={`campus-tile campus-tile--${variant}${highlighted ? " campus-tile--nearby" : ""}${destination ? " campus-tile--waypoint" : ""}`}>
            {pathStep && <span className="campus-route-step" />}
            {object && <span className="campus-marker">{object.caption}</span>}
          </span>;
        }))}
        {scene.scenery?.map(placement => (
          <span key={`${placement.art}:${placement.x},${placement.y}`} aria-hidden="true"
            className={`campus-scenery campus-scenery--${placement.art}`}
            style={{
              left: `${100 * placement.x / columns}%`, top: `${100 * placement.y / rows}%`,
              width: `${100 * placement.columns / columns}%`, height: `${100 * placement.rows / rows}%`,
            }} />
        ))}
        <span aria-hidden="true" className="campus-player" style={{
          width: `${100 / columns}%`, height: `${100 / rows}%`,
          transform: `translate(${position.x * 100}%, ${position.y * 100}%)`,
        }}>
          <HikariSprite facing={facing} x={position.x} y={position.y} />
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

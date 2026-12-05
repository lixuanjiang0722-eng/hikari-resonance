import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import type { ActionOffer, CurrentGame, KannaChoice } from "../../data/gameSaves";
import { Button } from "../components";
import { HikariSprite, type Facing } from "./HikariSprite";
import "./DormAdventure.css";

const dormLocations = ["campus_dorm_floor2", "campus_room207"] as const;
type DormLocation = typeof dormLocations[number];
export function isDormLocation(location: string): location is DormLocation {
  return dormLocations.some(id => id === location);
}
type Point = { x: number; y: number };

const maps = {
  campus_dorm_floor2: {
    title: "宿舍二层",
    spawn: { x: 2, y: 4 },
    rows: [
      "#############",
      "#....#....D.#",
      "#...........#",
      "#...........#",
      "#S...N......#",
      "#...........#",
      "#############",
    ],
  },
  campus_room207: {
    title: "207 宿舍",
    spawn: { x: 5, y: 4 },
    rows: [
      "#############",
      "#BB...W..CCC#",
      "#BB.........#",
      "#.........K.#",
      "#TT.........#",
      "#TT..D......#",
      "#############",
    ],
  },
};

const directions = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0],
} as const;

const lines: Record<KannaChoice, { player: string; kanna: string }> = {
  introduce: {
    player: "你好，我是白川光，今天刚办完入住。",
    kanna: "月岛栞奈。我的东西挡在过道上了，我先往里挪挪。你慢慢放行李，我晚点还得出去一趟。",
  },
  ask_about_charm: {
    player: "你包上的游戏挂件挺好看，是你最近在玩的吗？",
    kanna: "是啊，我还差一个结局。你也玩？等我把东西收完，下次再聊，先别剧透。",
  },
};

const tileNames: Record<string, string> = {
  "#": "wall", B: "bed", T: "desk", C: "closet", W: "window", D: "door", S: "stairs", N: "notice",
};

type Nearby = { point: Point } & (
  | { kind: "move"; label: string; destination: string }
  | { kind: "notice" | "talk"; label: string }
);

export function DormAdventure({ location, game, busy, onAction }: {
  location: DormLocation;
  game: CurrentGame;
  busy: boolean;
  onAction(offer: ActionOffer): void;
}) {
  const map = maps[location];
  const inRoom = location === "campus_room207";
  const [player, setPlayer] = useState<Point>(map.spawn);
  const [facing, setFacing] = useState<Facing>("right");
  const [panel, setPanel] = useState<"notice" | "talk" | null>(null);
  const board = useRef<HTMLDivElement>(null);
  const conversation = useRef<HTMLElement>(null);
  const choices = game.offers.filter(offer => offer.action.kind === "meet_kanna" && !offer.blocked);
  const kannaPresent = inRoom && choices.length > 0;
  const meeting = game.kannaMeeting;

  useEffect(() => {
    if (panel) conversation.current?.focus();
    else board.current?.focus();
  }, [panel]);

  function tileAt(point: Point) {
    return map.rows[point.y]?.[point.x];
  }

  function move(dx: number, dy: number) {
    if (busy || panel) return;
    setFacing(dx ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up"));
    setPlayer(previous => {
      const proposed = { x: previous.x + dx, y: previous.y + dy };
      const tile = tileAt(proposed);
      return tile === "." || (tile === "K" && !kannaPresent) ? proposed : previous;
    });
  }

  function nearbyObject(): Nearby | undefined {
    const near = [
      { x: player.x, y: player.y - 1 }, { x: player.x + 1, y: player.y },
      { x: player.x, y: player.y + 1 }, { x: player.x - 1, y: player.y },
    ];
    for (const point of near) {
      switch (tileAt(point)) {
        case "D": return inRoom
          ? { point, kind: "move", label: "回到走廊", destination: "campus_dorm_floor2" }
          : { point, kind: "move", label: "进入 207", destination: "campus_room207" };
        case "S": return { point, kind: "move", label: "走下楼梯", destination: "campus_dorm" };
        case "N": return { point, kind: "notice", label: "查看公告栏" };
        case "K": if (kannaPresent) return { point, kind: "talk", label: "和栞奈说话" };
      }
    }
    return undefined;
  }

  const nearby = nearbyObject();
  const passage = nearby?.kind === "move" ? game.offers.find(offer =>
    offer.action.kind === "move" && offer.action.target === nearby.destination
  ) : undefined;
  const canInteract = Boolean(nearby && (nearby.kind !== "move" || (passage && !passage.blocked)));

  function interact() {
    if (!nearby || !canInteract || busy || panel) return;
    if (nearby.kind === "move") {
      if (passage) onAction(passage);
    } else {
      setPanel(nearby.kind);
    }
  }

  function handleKeys(event: KeyboardEvent<HTMLDivElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey || panel) return;
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (key in directions) {
      event.preventDefault();
      const [dx, dy] = directions[key as keyof typeof directions];
      move(dx, dy);
    } else if (key === "f" || key === "Enter") {
      event.preventDefault();
      if (!event.repeat) interact();
    }
  }

  return (
    <section className="dorm-adventure" aria-label="宿舍探索">
      <div className="dorm-scene-title">
        <h3>{map.title}</h3>
        <span>方向键移动 · F 互动</span>
      </div>
      <div className="dorm-board" aria-label={`${map.title}地图，白川光在第 ${player.x + 1} 列第 ${player.y + 1} 行`}
        aria-describedby="dorm-interaction" tabIndex={0} ref={board} onKeyDown={handleKeys}
        data-position={`${player.x},${player.y}`}>
        {map.rows.flatMap((row, y) => Array.from(row, (tile, x) => {
          const highlighted = !panel && canInteract && !busy
            && nearby?.point.x === x && nearby.point.y === y;
          const occupied = player.x === x && player.y === y;
          return (
            <span key={`${x},${y}`} aria-hidden="true"
              className={`dorm-tile dorm-tile--${tileNames[tile] ?? "floor"}${highlighted ? " dorm-tile--interactive" : ""}${occupied ? " dorm-tile--occupied" : ""}`}>
              {tile === "D" && <span className="dorm-map-sign">{inRoom ? "出口" : "207"}</span>}
              {tile === "S" && <span className="dorm-map-sign">楼梯</span>}
              {tile === "N" && <span className="dorm-map-sign">公告</span>}
              {tile === "K" && kannaPresent && <span className="dorm-person dorm-person--kanna"><b>栞奈</b></span>}
              {occupied && <HikariSprite facing={facing} x={player.x} y={player.y} />}
            </span>
          );
        }))}
      </div>
      {panel ? <section ref={conversation} tabIndex={-1} aria-label={panel === "notice" ? "走廊公告" : "栞奈的对话"}
        className="dorm-dialogue" onKeyDown={event => {
          if (event.key === "Escape" && !busy) setPanel(null);
        }}>
        {panel === "notice" ? <>
          <h4>走廊公告</h4>
          <p>新生入住期间，请把行李带回各自房间，保持走廊畅通。</p>
        </> : <>
          <h4>月岛栞奈</h4>
          {meeting ? <>
            <p><strong>你</strong>　{lines[meeting.choice].player}</p>
            <p><strong>栞奈</strong>　{lines[meeting.choice].kanna}</p>
            <small>初次见面已记入存档</small>
          </> : <>
            <p>窗边的女生把箱子往里挪了挪。她的包上挂着一个游戏角色的小挂件。</p>
            <p>「你也是 207 的？进来吧，走道给你留出来了。」</p>
            <div className="dorm-controls">
              {choices.map(offer => {
                if (offer.action.kind !== "meet_kanna") return null;
                return <Button key={offer.action.target} disabled={busy} onClick={() => onAction(offer)}>
                  {lines[offer.action.target].player}
                </Button>;
              })}
            </div>
          </>}
        </>}
        <Button type="button" disabled={busy} variant="ghost" onClick={() => setPanel(null)}>回到地图</Button>
      </section> : <>
        <p id="dorm-interaction" role="status">
          {canInteract && !busy
            ? <><kbd>F</kbd> · {nearby?.label}</>
            : passage?.blocked ?? nearby?.label ?? (inRoom ? "靠近人物或房门互动。" : "沿走廊往里走，找到 207。")}
        </p>
        <div className="dorm-controls">
          {([
            ["↑", "向上走", 0, -1], ["←", "向左走", -1, 0],
            ["↓", "向下走", 0, 1], ["→", "向右走", 1, 0],
          ] as const).map(([arrow, label, dx, dy]) => (
            <Button key={label} disabled={busy} aria-label={label} onClick={() => move(dx, dy)}>{arrow}</Button>
          ))}
          <Button disabled={!canInteract || busy} variant="primary" aria-keyshortcuts="F Enter" onClick={interact}>
            {nearby?.label ?? "互动"}
          </Button>
          {inRoom && meeting && <Button variant="ghost" onClick={() => setPanel("talk")}>回看初次见面</Button>}
        </div>
      </>}
    </section>
  );
}

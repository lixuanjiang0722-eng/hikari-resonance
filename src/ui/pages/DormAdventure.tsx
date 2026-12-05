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

type KannaOffer = ActionOffer & { action: { kind: "meet_kanna"; target: KannaChoice } };

function KannaEncounter({ meeting, choices, busy, onClose, onAction }: {
  meeting: CurrentGame["kannaMeeting"];
  choices: KannaOffer[];
  busy: boolean;
  onClose(): void;
  onAction(offer: ActionOffer): void;
}) {
  const scene = useRef<HTMLElement>(null);
  const savedLine = meeting ? lines[meeting.choice] : undefined;

  useEffect(() => {
    if (!busy) scene.current?.focus();
  }, [busy, meeting?.choice]);

  return (
    <section className="dorm-encounter" aria-label="栞奈的对话" ref={scene} tabIndex={-1}
      onKeyDown={event => {
        if (event.key === "Escape" && !busy) onClose();
      }}>
      <div className="dorm-encounter-backdrop" aria-hidden="true" />
      <div className="dorm-encounter-dialogue">
        {savedLine ? <>
          <div className="dorm-encounter-line dorm-encounter-line--player">
            <strong>白川光</strong>
            <p>{savedLine.player}</p>
          </div>
          <div className="dorm-encounter-line">
            <strong>月岛栞奈</strong>
            <p>{savedLine.kanna}</p>
          </div>
          <small className="dorm-encounter-status" role="status">初次见面已记入存档</small>
        </> : choices.length > 0 ? <>
          <p className="dorm-encounter-description">窗边的女生把箱子往里挪了挪。她的包上挂着一个游戏角色的小挂件。</p>
          <div className="dorm-encounter-line">
            <strong>窗边的女生</strong>
            <p>「你也是 207 的？进来吧，走道给你留出来了。」</p>
          </div>
          <div className="dorm-encounter-choices" role="group" aria-label="选择白川光的回应" aria-busy={busy}>
            {choices.map(offer => (
              <Button key={offer.action.target} type="button" disabled={busy} onClick={() => onAction(offer)}>
                {lines[offer.action.target].player}
              </Button>
            ))}
          </div>
        </> : <p role="status">当前无法继续这段对话。</p>}
        <div className="dorm-encounter-footer">
          {busy && <p role="status">处理中…</p>}
          <Button type="button" disabled={busy} variant={savedLine ? "primary" : "ghost"} onClick={onClose}>回到地图</Button>
        </div>
      </div>
    </section>
  );
}

const tileNames: Record<string, string> = {
  "#": "wall", B: "bed", T: "desk", C: "closet", W: "window", D: "door", S: "stairs", N: "notice",
};

type Nearby = { point: Point } & (
  | { kind: "move"; label: string; destination: string }
  | { kind: "notice" | "talk"; label: string }
);

export function DormAdventure({ location, game, busy, onAction, onConversationChange }: {
  location: DormLocation;
  game: CurrentGame;
  busy: boolean;
  onAction(offer: ActionOffer): void;
  onConversationChange?(open: boolean): void;
}) {
  const map = maps[location];
  const inRoom = location === "campus_room207";
  const [player, setPlayer] = useState<Point>(map.spawn);
  const [facing, setFacing] = useState<Facing>("right");
  const [panel, setPanel] = useState<"notice" | "talk" | null>(null);
  const board = useRef<HTMLDivElement>(null);
  const notice = useRef<HTMLElement>(null);
  const choices = game.offers.filter((offer): offer is KannaOffer =>
    offer.action.kind === "meet_kanna" && !offer.blocked
  );
  const kannaPresent = inRoom && choices.length > 0;
  const meeting = game.kannaMeeting;

  useEffect(() => {
    if (panel === "notice") notice.current?.focus();
    else if (!panel) board.current?.focus();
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

  function showConversation(open: boolean) {
    setPanel(open ? "talk" : null);
    onConversationChange?.(open);
  }

  function interact() {
    if (!nearby || !canInteract || busy || panel) return;
    if (nearby.kind === "move") {
      if (passage) onAction(passage);
    } else if (nearby.kind === "talk") {
      showConversation(true);
    } else {
      setPanel("notice");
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

  if (panel === "talk") {
    return <KannaEncounter meeting={meeting} choices={choices} busy={busy} onAction={onAction}
      onClose={() => showConversation(false)} />;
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
      {panel === "notice" ? <section ref={notice} tabIndex={-1} aria-label="走廊公告"
        className="dorm-dialogue" onKeyDown={event => {
          if (event.key === "Escape" && !busy) setPanel(null);
        }}>
        <h4>走廊公告</h4>
        <p>新生入住期间，请把行李带回各自房间，保持走廊畅通。</p>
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
          {inRoom && meeting && <Button variant="ghost" disabled={busy} onClick={() => showConversation(true)}>回看初次见面</Button>}
        </div>
      </>}
    </section>
  );
}

import { useEffect, useId, useRef } from "react";
import type { ActionOffer, CurrentGame, WorldAction } from "../../data/gameSaves";
import { Button } from "../components";
import { formatDuration } from "../formatters/duration";
import "./CampusDesk.css";

export type CampusDeskKind = Extract<WorldAction["kind"], "register" | "check_in">;

export function isCampusDesk(action: WorldAction["kind"] | undefined): action is CampusDeskKind {
  return action === "register" || action === "check_in";
}

export function deskIsComplete(game: CurrentGame, desk: CampusDeskKind) {
  return desk === "register" ? game.openingProgress.registered : game.openingProgress.housed;
}

const desks = {
  register: {
    title: "报到柜台",
    line: "你好，新生报到在这里办理。现在方便登记吗？",
    confirm: "确认报到",
    finished: "新生报到已完成。",
  },
  check_in: {
    title: "宿舍服务台",
    line: "你好。完成新生报到后，可以在这里办入住、领钥匙。",
    confirm: "确认入住",
    finished: "宿舍入住已完成。可以从这边上二楼。",
  },
};

export function CampusDesk({ game, desk, busy, onClose, onAction }: {
  game: CurrentGame;
  desk: CampusDeskKind;
  busy: boolean;
  onClose(): void;
  onAction(offer: ActionOffer): void;
}) {
  const titleId = useId();
  const panel = useRef<HTMLElement>(null);
  const copy = desks[desk];
  const offer = game.offers.find(offer => offer.action.kind === desk);
  const completed = deskIsComplete(game, desk);
  const hasKey = desk === "check_in" && game.items.some(item => item.id === "item_room207_key" && item.quantity > 0);
  const unavailable = offer ? offer.blocked : "当前无法办理。";

  useEffect(() => {
    if (!busy) panel.current?.focus();
  }, [desk, completed, busy]);

  return (
    <section className="campus-desk" ref={panel} tabIndex={-1}
      aria-labelledby={titleId} onKeyDown={event => {
        if (event.key === "Escape" && !busy) onClose();
      }}>
      <div className="campus-desk-stage" aria-hidden="true">
        <div className={`campus-desk-art campus-desk-art--${desk}`} />
      </div>
      <div className="campus-desk-dialogue">
        <h3 id={titleId}>{copy.title}</h3>
        {completed ? <p role="status">
          {copy.finished}
          {desk === "register" && !game.openingProgress.housed && "接下来可以去宿舍楼办理入住。"}
          {hasKey && " 207 宿舍钥匙在随身物品里。"}
        </p> : <>
          <p>「{copy.line}」</p>
          {unavailable && <p role="status">{unavailable}</p>}
          {offer && !unavailable && <p className="campus-desk-quote">
            耗时 {formatDuration(offer.seconds)}{offer.costMinor > 0
              ? ` · ${(offer.costMinor / 100).toFixed(2)} ${game.state.currency}`
              : " · 免费"}
          </p>}
        </>}
        <div className="campus-desk-controls">
          {offer && !completed && !unavailable && <Button type="button" variant="primary" loading={busy} onClick={() => onAction(offer)}>
            {copy.confirm}
          </Button>}
          <Button type="button" variant={completed ? "primary" : "ghost"} disabled={busy} onClick={onClose}>回到地图</Button>
        </div>
      </div>
    </section>
  );
}

import { useEffect, useRef, useState } from "react";
import { gameSaves, type ActionOffer, type CurrentGame, type SaveOverview, type SaveSlot } from "../../data/gameSaves";
import { Button, ConfirmDialog, ErrorState, Input, Panel, Select } from "../components";
import { formatTimestamp } from "../formatters/dateTime";
import { formatDuration } from "../formatters/duration";
import { DormAdventure, isDormLocation } from "./DormAdventure";
import { CampusAdventure } from "./CampusAdventure";
import { CampusCityGuide } from "./CampusCityGuide";
import { campusScenes } from "./campusScenes";
import { deskIsComplete, isCampusDesk, type CampusDeskKind } from "./CampusDesk";
import { GameAcademicPlan } from "./GameAcademicPlan";
import "./GameSavesPage.css";

const localTime = (value: string, timezone?: string) =>
  formatTimestamp(value, timezone, "24h", "compact");

function CampusRouteGuide({ game, busy, onAction }: {
  game: CurrentGame;
  busy: boolean;
  onAction(offer: ActionOffer): void;
}) {
  const [destination, setDestination] = useState("");
  const route = game.routes.find(option => option.destinationId === destination);
  const next = route && game.offers.find(offer => offer.id === route.firstOfferId && !offer.blocked);

  if (game.routes.length === 0) {
    return <p>从这里暂时没有可直接步行到达的目的地。</p>;
  }

  return (
    <section className="game-route-guide" aria-label="校园路线">
      <label htmlFor="campus-destination">规划校园路线</label>
      <Select id="campus-destination" disabled={busy} value={route?.destinationId ?? ""}
        onChange={event => setDestination(event.target.value)}>
        <option value="">选择目的地</option>
        {game.routes.map(option => (
          <option value={option.destinationId} key={option.destinationId}>{option.destinationName}</option>
        ))}
      </Select>
      {route && next && <>
        <p aria-live="polite">{route.stops.join(" → ")} · 预计 {formatDuration(route.seconds)}</p>
        <Button type="button" disabled={busy} onClick={() => onAction(next)}>
          下一段 · {next.label}（{formatDuration(next.seconds)}）
        </Button>
      </>}
    </section>
  );
}

function CurrentSave({ game, slot, busy, onAction }: {
  game: CurrentGame;
  slot: SaveSlot;
  busy: boolean;
  onAction(offer: ActionOffer): void;
}) {
  const { state } = game;
  const dormLocation = isDormLocation(state.locationId) ? state.locationId : null;
  const scene = campusScenes[state.locationId];
  const [guideEnabled, setGuideEnabled] = useState(true);
  const [waypoint, setWaypoint] = useState<{ id: string; name?: string }>();
  const [desk, setDesk] = useState<CampusDeskKind>();
  const [dialogueLocation, setDialogueLocation] = useState<string>();
  const dormDialogueOpen = dialogueLocation !== undefined && dialogueLocation === dormLocation;
  const dormRoute = dormLocation && waypoint && game.routes.find(route => route.destinationId === waypoint.id);
  const dormNext = dormRoute && game.offers.find(offer => offer.id === dormRoute.firstOfferId && !offer.blocked);
  const lastLocation = useRef<string | undefined>(undefined);
  const from = lastLocation.current;
  useEffect(() => {
    lastLocation.current = state.locationId;
  }, [state.locationId]);
  const facts = [
    ["角色", `${game.characterName} · ${game.age} 岁（${game.birthDate}）`],
    ["现实时间（读取时）", localTime(game.systemTime)],
    ["天气", state.weather === "cloudy" ? "多云" : state.weather],
    ["宿舍", state.dormId === "campus_room207" ? `207 · ${game.openingProgress.housed ? "已入住" : "已分配"}` : state.dormId],
    ["状态", state.awakening === "not_awakened" ? "未觉醒" : state.awakening],
    ["余额", `${(state.walletMinor / 100).toFixed(2)} 元 ${state.currency}`],
    ["存档版本", `V${slot.version}`],
  ];
  return (
    <Panel className="game-world-panel">
      <h2>{slot.name}</h2>
      <p>{!scene && <><strong>{state.locationName}</strong> · </>}{localTime(state.worldTime, state.timezone)} · {state.timezone}</p>
      {game.pending && <p>待决定：{game.pending.label} · {localTime(
        new Date(game.pending.dueAtEpoch * 1000).toISOString(), state.timezone,
      )}</p>}
      {dormLocation && waypoint && !dormDialogueOpen && <div className="game-dorm-waypoint">
        <p role="status">{dormLocation === waypoint.id
          ? `已到达 ${state.locationName}`
          : `${waypoint.name ?? "标记地点"} · ${dormNext?.label ?? "当前没有开放路线"}`}</p>
        <Button type="button" variant="ghost" disabled={busy} onClick={() => setWaypoint(undefined)}>清除标记</Button>
      </div>}
      {dormLocation && <DormAdventure key={`${game.id}:${dormLocation}`} location={dormLocation}
        game={game} from={from} busy={busy} onAction={onAction}
        onConversationChange={open => setDialogueLocation(open ? dormLocation : undefined)} />}
      {scene && <CampusAdventure key={state.locationId} game={game} scene={scene}
        from={from} busy={busy} onAction={onAction} guideEnabled={guideEnabled} onGuideChange={setGuideEnabled}
        desk={desk} onDeskChange={setDesk} waypointId={waypoint?.id} waypointName={waypoint?.name}
        onWaypointChange={(id, name) => setWaypoint(id ? { id, name } : undefined)} />}
      {!desk && !dormDialogueOpen && <details className="game-play-menu" open={!scene && !dormLocation ? true : undefined}>
        <summary>行动菜单与路线</summary>
        <div className="game-save-actions" aria-label="可选行动">
          {game.offers.filter(offer => offer.action.kind !== "meet_kanna"
            && (!dormLocation || offer.action.kind !== "move")).map(offer => {
            const kind = offer.action.kind;
            const deskAction = scene && isCampusDesk(kind) ? kind : undefined;
            const completed = deskAction && deskIsComplete(game, deskAction);
            return <div className="game-action-option" key={offer.id}>
              <Button disabled={busy || (!deskAction && Boolean(offer.blocked))}
                onClick={() => deskAction ? setDesk(deskAction) : onAction(offer)}>
                {offer.label}{!completed && offer.seconds > 0 && ` · ${formatDuration(offer.seconds)}`}
                {offer.costMinor > 0 && ` · ${(offer.costMinor / 100).toFixed(2)} ${state.currency}`}
              </Button>
              {completed ? <small>已办理</small> : offer.blocked && <small>{offer.blocked}</small>}
            </div>;
          })}
        </div>
        {!dormLocation && <CampusRouteGuide key={game.id} game={game} busy={busy} onAction={onAction} />}
      </details>}
      {!desk && !dormDialogueOpen && <CampusCityGuide />}
      <dl className="game-save-facts">
        {facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
      </dl>
      <h3>待办</h3>
      {game.todos.length === 0 && <p>开局待办已完成。</p>}
      <ul>{game.todos.map(todo => <li key={todo}>{todo} · 未完成</li>)}</ul>
      {game.academicPlan && <GameAcademicPlan plan={game.academicPlan} />}
      <h3>随身物品</h3>
      <ul>{game.items.map(item => <li key={item.id}>{item.name} × {item.quantity}</li>)}</ul>
      <h3>最近事件</h3>
      {game.events.length === 0 ? <p>还没有发生事件。</p> : <ul>
        {game.events.map(event => <li key={event.id}>
          {localTime(event.worldTime, state.timezone)} · {event.label}
          {event.creditMinor > 0 && ` · 入账 ${(event.creditMinor / 100).toFixed(2)} ${state.currency}`}
          {event.costMinor > 0 && ` · 支出 ${(event.costMinor / 100).toFixed(2)} ${state.currency}`}
        </li>)}
      </ul>}
    </Panel>
  );
}

export function GameSavesPage() {
  const [data, setData] = useState<SaveOverview>();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(true);
  const [name, setName] = useState("");
  const [notice, setNotice] = useState("");
  const [confirm, setConfirm] = useState<{ kind: "restart" | "delete"; slot: SaveSlot }>();
  const request = useRef<{ id: string; name: string; source?: string } | null>(null);
  const locked = useRef(true);
  const actionAttempt = useRef<{ signature: string; id: string } | null>(null);

  useEffect(() => {
    let live = true;
    gameSaves.list().then(result => {
      if (live) setData(result);
    }).catch((reason: unknown) => {
      if (live) setError(String(reason));
    }).finally(() => {
      if (live) {
        locked.current = false;
        setBusy(false);
      }
    });
    return () => { live = false; };
  }, []);

  async function act(operation: () => Promise<void>, success: string, onSuccess?: () => void) {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    setError(undefined);
    setNotice("");
    try {
      await operation();
      setData(await gameSaves.list());
      setNotice(success);
      onSuccess?.();
      setConfirm(undefined);
    } catch (reason) {
      setError(String(reason));
      setConfirm(undefined);
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }

  function start(label: string, source?: string) {
    const previous = request.current;
    const id = previous?.name === label && previous.source === source ? previous.id : crypto.randomUUID();
    request.current = { id, name: label, source };
    void act(async () => {
      await gameSaves.create(id, label, source);
    }, source ? "已重新开始，原存档已保留" : "已创建新存档", () => {
      request.current = null;
      if (!source) setName("");
    });
  }

  function perform(game: CurrentGame, offer: ActionOffer) {
    if (locked.current || offer.blocked) return;
    const signature = JSON.stringify([game.id, game.revision, offer.action]);
    const previous = actionAttempt.current;
    const id = previous?.signature === signature ? previous.id : crypto.randomUUID();
    actionAttempt.current = { signature, id };
    void act(() => gameSaves.perform(game.id, id, game.revision, offer.action),
      `已完成：${offer.label}`, () => { actionAttempt.current = null; });
  }

  const current = data?.slots.find(slot => slot.id === data.active?.id);
  const continued = current ?? data?.slots.find(slot => slot.compatible);
  return (
    <div className="game-saves">
      {error && <ErrorState title="存档操作失败" description={error} />}
      {notice && <p role="status">{notice}</p>}
      {data?.active && current && <CurrentSave key={data.active.id} game={data.active} slot={current} busy={busy}
        onAction={offer => { if (data.active) perform(data.active, offer); }} />}
      <Panel className="game-world-panel">
        <form className="game-save-actions" onSubmit={event => {
          event.preventDefault();
          if (name.trim()) start(name.trim());
        }}>
          <label htmlFor="game-save-name">存档名称</label>
          <Input id="game-save-name" value={name} maxLength={60} required disabled={busy}
            onChange={event => { setName(event.target.value); request.current = null; }} />
          <Button type="submit" variant="primary" disabled={busy || !name.trim()}>新游戏</Button>
        </form>
        <div className="game-save-actions">
          {continued && <Button disabled={busy} onClick={() => void act(
            () => gameSaves.load(continued.id), `已继续「${continued.name}」`)}>继续游戏</Button>}
          {current && <>
            <Button disabled={busy} onClick={() => void act(() => gameSaves.save(current.id), "已保存")}>保存游戏</Button>
            <Button disabled={busy} onClick={() => setConfirm({ kind: "restart", slot: current })}>重新开始</Button>
          </>}
        </div>
      </Panel>
      <Panel className="game-world-panel">
        <h2>存档列表</h2>
        {busy && !data && <p role="status">正在读取存档…</p>}
        {data?.slots.length === 0 && <p>还没有新游戏存档。</p>}
        {data?.slots.map(slot => (
          <div className="game-save-slot" key={slot.id}>
            <strong>{slot.name}{slot.id === current?.id ? " · 当前" : ""}</strong>
            <p>V{slot.version} · 游戏时间 {localTime(slot.worldTime, slot.timezone)}</p>
            <p>创建 {localTime(slot.createdAt)} · 保存 {localTime(slot.savedAt)}</p>
            {slot.compatible ? <div className="game-save-actions">
              <Button disabled={busy || slot.id === current?.id}
                onClick={() => void act(() => gameSaves.load(slot.id), `已载入「${slot.name}」`)}>载入</Button>
              <Button variant="danger" disabled={busy}
                onClick={() => setConfirm({ kind: "delete", slot })}>删除</Button>
            </div> : <p>当前应用版本无法载入此存档。</p>}
          </div>
        ))}
        <Button disabled={busy} onClick={() => void act(async () => {}, "列表已刷新")}>刷新列表</Button>
      </Panel>
      {confirm && <ConfirmDialog
        open
        danger={confirm.kind === "delete"}
        title={confirm.kind === "delete" ? "删除存档" : "重新开始"}
        description={confirm.kind === "delete"
          ? `「${confirm.slot.name}」将从存档列表移除。`
          : `从开局建立新档，并保留「${confirm.slot.name}」。`}
        confirmLabel={confirm.kind === "delete" ? "确认删除" : "确认重新开始"}
        busy={busy}
        onCancel={() => { if (!busy) setConfirm(undefined); }}
        onConfirm={() => confirm.kind === "delete"
          ? void act(() => gameSaves.delete(confirm.slot.id), "已删除存档")
          : start(`${Array.from(confirm.slot.name).slice(0, 52).join("")} · 重开`, confirm.slot.id)}
      />}
    </div>
  );
}

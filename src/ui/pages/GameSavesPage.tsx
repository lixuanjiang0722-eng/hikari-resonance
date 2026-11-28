import { useEffect, useRef, useState } from "react";
import { gameSaves, type CurrentGame, type SaveOverview, type SaveSlot } from "../../data/gameSaves";
import { Button, ConfirmDialog, ErrorState, Input, Panel } from "../components";
import { formatTimestamp } from "../formatters/dateTime";
import "./GameSavesPage.css";

const localTime = (value: string, timezone?: string) =>
  formatTimestamp(value, timezone, "24h", "compact");

function CurrentSave({ game, slot }: { game: CurrentGame; slot: SaveSlot }) {
  const { state } = game;
  const facts = [
    ["角色", `${game.characterName} · ${game.age} 岁（${game.birthDate}）`],
    ["游戏时间", `${localTime(state.worldTime, state.timezone)} · ${state.timezone}`],
    ["现实时间（读取时）", localTime(game.systemTime)],
    ["当前位置", state.locationName],
    ["天气", state.weather === "cloudy" ? "多云" : state.weather],
    ["宿舍", state.dormId === "campus_room207" ? "207 · 已分配" : state.dormId],
    ["状态", state.awakening === "not_awakened" ? "未觉醒" : state.awakening],
    ["余额", `${(state.walletMinor / 100).toFixed(2)} 元 ${state.currency}`],
    ["存档版本", `V${slot.version}`],
  ];
  return (
    <Panel>
      <h2>{slot.name}</h2>
      <dl className="game-save-facts">
        {facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
      </dl>
      <h3>待办</h3>
      <ul>{game.todos.map(todo => <li key={todo}>{todo} · 未完成</li>)}</ul>
      <h3>随身物品</h3>
      <ul>{game.items.map(item => <li key={item.id}>{item.name} × {item.quantity}</li>)}</ul>
      <p>游戏停在当前决策点，等待你的行动。</p>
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

  const current = data?.slots.find(slot => slot.id === data.active?.id);
  const continued = current ?? data?.slots.find(slot => slot.compatible);
  return (
    <div className="game-saves">
      {error && <ErrorState title="存档操作失败" description={error} />}
      {notice && <p role="status">{notice}</p>}
      <Panel>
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
      {data?.active && current && <CurrentSave game={data.active} slot={current} />}
      <Panel>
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

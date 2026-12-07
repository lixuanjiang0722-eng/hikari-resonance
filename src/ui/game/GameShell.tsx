import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { App } from "../App";
import { gameSaves, type SaveOverview, type ActionOffer } from "../../data/gameSaves";
import { formatTimestamp } from "../formatters/dateTime";
import { Field } from "./Field";
import "./game.css";

type Screen = "boot" | "title" | "new" | "load" | "settings" | "explore" | "menu" | "developer";
const actions = [
  ["▷", "继续游戏", "CONTINUE"], ["＋", "新游戏", "NEW GAME"], ["▱", "读取存档", "LOAD GAME"],
  ["⚙", "游戏设置", "SETTINGS"], ["⏻", "退出游戏", "EXIT"],
];

export function GameShell() {
  const [screen, go] = useState<Screen>("boot");
  const [data, setData] = useState<SaveOverview>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(false);
  const [name, setName] = useState("");
  const [saved, setSaved] = useState(false);
  const [reduce, setReduce] = useState(() => localStorage.getItem("hr.reduce") === "yes");
  const root = useRef<HTMLElement>(null);
  const lock = useRef(false);
  const attempt = useRef({ signature: "", id: "" });
  const game = data?.active;
  const slot = data?.slots.find(s => s.compatible && s.id === game?.id) ?? data?.slots.find(s => s.compatible);
  const playing = screen === "explore" || screen === "menu";


  useEffect(() => {
    let live = true;
    gameSaves.list().then(value => {
      if (live) setData(value);
    }).catch(() => {
      if (live) setRefresh(true);
    }).finally(() => { if (live) go("title"); });
    return () => { live = false; };
  }, []);

  useLayoutEffect(() => {
    const scope = root.current;
    if (refresh || error) {
      scope?.querySelector<HTMLButtonElement>(".hr-toast button")?.focus();
    } else if (screen === "explore") {
      if (scope?.querySelector(".campus-desk,.dorm-encounter,.campus-inspection,.dorm-dialogue")) {
        scope.querySelector<HTMLElement>(".campus-desk,.dorm-encounter,.campus-inspection,.dorm-dialogue")?.focus();
        return;
      }
      scope?.querySelector<HTMLElement>(".campus-board,.dorm-board")?.focus({preventScroll:true});
    } else if (screen !== "developer") {
      scope?.querySelector<HTMLElement>("[data-page] input,[data-page] button:not(:disabled)")?.focus();
    }
  }, [screen, refresh, error, saved]);

  async function transact(work: () => Promise<void>, next: Screen, checkpoint = false) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    setSaved(false);
    let committed = false;
    try {
      await work();
      committed = true;
      const value = await gameSaves.list();
      setData(value);
      setRefresh(false);
      attempt.current = {signature:"", id:""};
      setSaved(checkpoint);
      go(next === "explore" && !value.active ? "title" : next);
    } catch {
      if (committed) setRefresh(true);
      else setError("操作未能确认，请检查存档后重试。");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  function request(signature: string) {
    if (attempt.current.signature !== signature) attempt.current = {signature, id:crypto.randomUUID()};
    return attempt.current.id;
  }

  function perform(offer: ActionOffer) {
    if (!game || offer.blocked || lock.current || refresh) return;
    const id = request(JSON.stringify([game.id, game.revision, offer.action]));
    void transact(() => gameSaves.perform(game.id, id, game.revision, offer.action), "explore");
  }

  function windowAction(action: "fullscreen" | "maximize" | "close") {
    const win = getCurrentWindow();
    void (action === "fullscreen" ? win.isFullscreen().then(value => win.setFullscreen(!value))
      : action === "maximize" ? win.toggleMaximize() : win.close()).catch(() => setError("窗口操作未完成。"));
  }

  function key(e: KeyboardEvent) {
    if (screen === "explore" && e.target instanceof Element && e.target.closest(".campus-inspection,.campus-desk,.dorm-dialogue,.dorm-encounter") && e.key !== "F11") return;
    if (e.nativeEvent.isComposing || e.defaultPrevented || e.repeat && e.key === "Escape") return;
    if (e.key === "F11") {
      e.preventDefault();
      if (!e.repeat) windowAction("fullscreen");
      return;
    }
    if (busy || refresh || screen === "developer") return;
    if (screen === "title" && e.ctrlKey && e.shiftKey && e.code === "KeyD") {
      e.preventDefault();
      go("developer");
      return;
    }
    if (e.key === "Escape") {
      if (screen === "explore" && root.current?.querySelector(".campus-desk,.dorm-encounter,.campus-inspection,.dorm-dialogue")) return;
      e.preventDefault();
      setError("");
      if (screen === "explore") { setSaved(false); go("menu"); }
      else if (screen === "menu") go("explore");
      else if (screen !== "boot" && screen !== "title") go("title");
    }
    if ((e.key === "ArrowDown" || e.key === "ArrowUp") && screen !== "explore" && !(e.target instanceof HTMLInputElement)) {
      const buttons = Array.from(root.current?.querySelectorAll<HTMLButtonElement>("[data-page] button:not(:disabled)") ?? []);
      e.preventDefault();
      const i = buttons.indexOf(document.activeElement as HTMLButtonElement);
      buttons[(i + (e.key === "ArrowDown" ? 1 : -1) + buttons.length) % buttons.length]?.focus();
    }
  }

  if (screen === "developer") return <><button className="dev-return" disabled={busy} onClick={() => void transact(async()=>{}, "title")}>{refresh ? "重新读取并返回标题" : "返回标题"}</button><App /></>;
  const load = (id: string) => void transact(() => gameSaves.load(id), "explore");
  const settings = <>
    <button onClick={() => windowAction("fullscreen")}>切换全屏　F11</button>
    <button onClick={() => windowAction("maximize")}>最大化 / 还原窗口</button>
    <button aria-pressed={reduce} onClick={() => {
      localStorage.setItem("hr.reduce", reduce ? "no" : "yes");
      setReduce(!reduce);
    }}>减少动态效果　{reduce ? "开" : "关"}</button>
  </>;

  return <main ref={root} className="hr" data-view={screen} data-reduce={reduce} onKeyDown={key}>
    <div className="hr-sky" aria-hidden="true" />
    {screen === "boot" && <p role="status">正在读取存档…</p>}
    {!playing && screen !== "boot" && <div className="hr-title" key={screen} data-page inert={busy || refresh}>
      {screen === "title" ? <>
        <h1 aria-label="Hikari Resonance"><span aria-hidden="true">光</span><i>Hikari<br/>Resonance</i></h1>
        <div className="hr-motto">音乐、校园、少女，以及——<br/>属于我的，仍在延续的日常。</div>
        <nav aria-label="主菜单">{actions.map(([icon,label,en], i) =>
          <button key={label} disabled={i === 0 && !slot} aria-label={label} onClick={() => {
            setError("");
            if (i === 0 && slot) load(slot.id);
            if (i === 1) { setName(""); go("new"); }
            if (i === 2) go("load");
            if (i === 3) go("settings");
            if (i === 4) windowAction("close");
          }}><span aria-hidden="true">{icon}</span><div>{label}<small>{en}</small></div></button>)}</nav>
      </> : <section className="hr-pane">
        <h2>{screen === "new" ? "新游戏" : screen === "load" ? "读取存档" : "游戏设置"}</h2>
        {screen === "new" && <form onSubmit={e => {
          e.preventDefault();
          const title = name.trim();
          if (!title || lock.current) return;
          const id = request("new:" + title);
          void transact(() => gameSaves.create(id,title), "explore");
        }}>
          <label>存档名称<input maxLength={60} value={name} onChange={e => setName(e.target.value)} required /></label>
          <p>新建独立存档，保留已有进度。</p>
          <button disabled={!name.trim()}>开始游戏</button>
        </form>}
        {screen === "load" && <div className="hr-slots">
          {!data?.slots.length && <p>暂无存档</p>}
          {data?.slots.map((s, index) => <button className="hr-slot" key={s.id} disabled={!s.compatible} onClick={() => load(s.id)}>
            {s.locationId === "campus_room207" && <span className="hr-thumb" aria-hidden="true" />}
            <div>{String(index+1).padStart(2,"0")}　{s.name}{s.id === game?.id && " · 当前"}<small>{s.compatible ? [s.locationName,formatTimestamp(s.worldTime,s.timezone,"24h","compact")].filter(Boolean).join(" · ") : "当前版本无法载入"}</small></div>
          </button>)}
        </div>}
        {screen === "settings" && settings}
        <button onClick={() => {setError(""); go("title");}}>返回标题</button>
      </section>}
    </div>}
    {playing && game && <Field refreshGame={() => transact(async()=>{}, "explore")} game={game} busy={busy || refresh} menu={screen === "menu"} onAction={perform}
      openMenu={() => {setSaved(false); go("menu");}} resume={() => go("explore")}
      title={() => {setError(""); go("title");}} saved={saved} settings={settings}
      save={() => void transact(() => gameSaves.save(game.id), "menu", true)} />}
    {busy && <div className="hr-toast" role="status">正在同步存档…</div>}
    {(error || refresh) && <div className="hr-toast" data-page role="alert">
      {refresh ? "需要重新读取存档状态。" : error}
      <button disabled={busy} onClick={() => refresh ? void transact(async()=>{}, playing ? "explore" : "title") : setError("")}>{refresh ? "重新读取" : "关闭"}</button>
    </div>}
  </main>;
}

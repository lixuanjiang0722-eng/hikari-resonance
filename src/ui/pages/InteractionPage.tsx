import { useEffect, useRef, useState } from "react";
import { chatRepository, type ChatClock, type ChatView, type SendInput } from "../../data/chat";
import type { TimeFormat } from "../../domain/settings";
import "./InteractionPage.css";

// Preserve the offset encoded by Rust instead of converting world time into the PC zone.
export function clockText(value: string | undefined, format: TimeFormat) {
  if (!value) return "暂不可用";
  const parts = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2}):(\d{2})/.exec(value);
  if (!parts) return "暂不可用";
  const hour = Number(parts[2]);
  return `${parts[1]} ${format === "12h" ? `${hour < 12 ? "上午" : "下午"} ${hour % 12 || 12}` : parts[2]}:${parts[3]}:${parts[4]}`;
}

export function InteractionPage({ timeFormat }: { timeFormat: TimeFormat }) {
  const [view, setView] = useState<ChatView | null>(null);
  const [clock, setClock] = useState<ChatClock | null>(null);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [phase, setPhase] = useState<"waiting" | "thinking">("waiting");
  const [partial, setPartial] = useState("");
  const [retry, setRetry] = useState<SendInput | null>(null);
  const mounted = useRef(true);
  const sending = useRef(false);
  const composing = useRef(false);
  const bottom = useRef<HTMLDivElement>(null);
  useEffect(() => {
    mounted.current = true;
    void chatRepository.list().then((next) => { if (mounted.current) setView(next); })
      .catch(() => { if (mounted.current) setError("对话读取失败，请重新进入相处页。"); });
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    const tick = async () => {
      try { const next = await chatRepository.clock(); if (!cancelled) setClock(next); }
      catch { if (!cancelled) setClock(null); }
      if (!cancelled) timer = setTimeout(() => void tick(), 1000);
    };
    void tick();
    return () => { mounted.current = false; cancelled = true; clearTimeout(timer); };
  }, []);
  useEffect(() => { bottom.current?.scrollIntoView?.({ block: "nearest" }); }, [view?.messages.length, partial]);
  const pending = view?.messages.find((turn) => turn.actorKind === "player" && !view.messages.some((reply) => reply.replyTo === turn.id));
  const retryInput = retry ?? (pending && view?.npc ? { id: pending.id, npcId: view.npc.id, content: pending.content } : null);
  async function send(input: SendInput) {
    if (sending.current) return;
    sending.current = true; setBusy(true); setPhase("waiting"); setError(""); setPartial(""); setRetry(input);
    try {
      const next = await chatRepository.send(input, (event) => {
        if (!mounted.current) return;
        if (event.type === "delta") setPartial((old) => old + event.text);
        else setPhase(event.type);
      });
      if (mounted.current) { setView(next); setDraft(""); setRetry(null); setPartial(""); }
    } catch (cause) {
      if (mounted.current) setError(typeof cause === "string" ? cause : "回复失败，请重试。未完成回复不会保存。");
      try { const next = await chatRepository.list(); if (mounted.current) setView(next); } catch { /* Keep retry ID until the saved state is available. */ }
    } finally { sending.current = false; if (mounted.current) setBusy(false); }
  }
  const enabled = Boolean(view?.npc && view.providerConfigured && clock);
  function submit() {
    if (!enabled || busy || retryInput || !draft.trim() || !view?.npc) return;
    void send({ id: crypto.randomUUID(), npcId: view.npc.id, content: draft.trim() });
  }
  return <section className="interaction" aria-label="相处空间">
    <header className="interaction-header">
      <div className="interaction-avatar" aria-hidden="true">光</div>
      <div><span className="interaction-kicker">你的身份 · PLAYER</span><h2>白川光</h2><p>Shirakawa Hikari · 你的言语与决定，由你掌握。</p></div>
    </header>
    <div className="interaction-clocks" aria-label="当前时间">
      <div><span>现实当地时间</span><time>{clockText(clock?.realTimestamp, timeFormat)}</time><small>{clock?.realTimestamp.match(/([+-]\d{2}:\d{2}|Z)$/)?.[1] ?? "等待后端时钟"}</small></div>
      <div><span>世界时间 · {clock?.dayPeriod ?? "未知"}</span><time>{clockText(clock?.worldTimestamp, timeFormat)}</time><small>{clock ? `${clock.timezone} · ${clock.clockStatus}` : "时钟不可用，已暂停发送"}</small></div>
    </div>
    <div className="interaction-history" role="log" aria-label="对话记录" aria-busy={busy}>
      {!view ? <p className="interaction-empty">{error ? "无法载入对话" : "正在读取本地对话…"}</p> : !view.npc ? <div className="interaction-empty"><span aria-hidden="true">◌</span><h3>等待下一次相遇</h3><p>尚未配置已批准的 NPC。</p><p>白川光是你的角色。旧版 AI 白川光记录保留在原存档中，不会成为其他角色的记忆。</p></div> : view.messages.length === 0 && !busy ? <div className="interaction-empty"><h3>{view.npc.displayName}</h3><p>还没有对话。第一句话，交给你。</p></div> : null}
      {view?.messages.map((turn) => <article key={turn.id} className={`interaction-message ${turn.actorKind}`}><header><strong>{turn.actorKind === "player" ? "白川光 · 你" : turn.actorKind === "narrator" ? "系统时间" : view.npc?.displayName}</strong><time title={`现实 ${turn.createdAt}`}>{clockText(turn.worldTimestamp, timeFormat)}</time></header><p>{turn.content}</p></article>)}
      {busy && !pending && retry && <article className="interaction-message player"><strong>白川光 · 你</strong><p>{retry.content}</p></article>}
      {(busy || partial) && <article className="interaction-message npc"><strong>{view?.npc?.displayName}</strong><p>{partial || (phase === "thinking" ? "正在思考…" : "正在等待 AI 服务…")}</p><small>{busy ? (partial ? "回复生成中" : phase === "thinking" ? "思考模式" : "服务繁忙时可能需要几分钟，请勿重复发送。") : "未完成 · 未保存"}</small></article>}
      <div ref={bottom} />
    </div>
    <div className="interaction-compose">
      {error && <p role="alert" className="interaction-error">{error}</p>}
      {view && !view.providerConfigured && <p className="interaction-notice">AI Provider 未配置。</p>}
      {retryInput && !busy && <button type="button" className="interaction-send" disabled={!enabled} onClick={() => void send(retryInput)}>重试未完成消息</button>}
      <label htmlFor="interaction-draft">{view?.npc ? `对${view.npc.displayName}说些什么` : "你的下一句话"}</label>
      <textarea id="interaction-draft" value={draft} maxLength={4000} disabled={!enabled || busy || Boolean(retryInput)}
        placeholder={view?.npc ? "输入消息…" : "角色档案确认后，开启对话。"}
        onChange={(event) => setDraft(event.target.value)} onCompositionStart={() => { composing.current = true; }} onCompositionEnd={() => { composing.current = false; }}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.shiftKey && !composing.current && !event.nativeEvent.isComposing && event.keyCode !== 229) { event.preventDefault(); submit(); }
        }} />
      <footer><span>Enter 发送 · Shift + Enter 换行<br />只使用当前对话与批准资料，不读取生活记录。</span><button type="button" className="interaction-send" disabled={!enabled || busy || Boolean(retryInput) || !draft.trim()} onClick={submit}>{busy ? "回复中…" : "发送 ↗"}</button></footer>
    </div>
  </section>;
}

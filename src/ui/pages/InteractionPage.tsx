import { useEffect, useRef, useState, type FormEvent } from "react";
import { chatRepository, type ChatView, type SendInput } from "../../data/chat";
import type { TimeFormat } from "../../domain/settings";
import { Button, EmptyState, ErrorState, LoadingState, Panel, Textarea } from "../components";
import { formatTimestamp } from "../formatters/dateTime";
import "./HikariChatPage.css";

export function InteractionPage({ timeFormat }: { timeFormat: TimeFormat }) {
  const [view, setView] = useState<ChatView | null>(null);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState<SendInput | null>(null);
  const lock = useRef(false);
  const mounted = useRef(false);
  const historyRef = useRef<HTMLDivElement>(null);
  const pending = view?.messages.find((m) => m.role === "player" && !view.messages.some((r) => r.replyTo === m.id));
  const retryInput = retry ?? (pending ? { id: pending.id, content: pending.content } : null);

  async function load() {
    setLoading(true);
    try {
      const next = await chatRepository.list();
      if (mounted.current) { setView(next); setError(null); }
    } catch { if (mounted.current) setError("聊天记录读取失败，请重试加载。"); }
    finally { if (mounted.current) setLoading(false); }
  }
  useEffect(() => {
    mounted.current = true;
    void load();
    return () => { mounted.current = false; };
  }, []);
  useEffect(() => {
    const box = historyRef.current;
    if (box) box.scrollTop = box.scrollHeight;
  }, [view?.messages.length]);

  async function send(input: SendInput) {
    if (lock.current) return;
    lock.current = true;
    setSending(true);
    setError(null);
    setRetry(input);
    try {
      const next = await chatRepository.send(input);
      if (mounted.current) { setView(next); setDraft(""); setRetry(null); }
    } catch (reason) {
      if (mounted.current) setError(typeof reason === "string" ? reason : "发送失败，请重试。不会重复保存你的消息。");
      try {
        const next = await chatRepository.list();
        if (mounted.current) setView(next);
      } catch { /* Keep the retry ID even if the authoritative refresh is unavailable. */ }
    } finally {
      lock.current = false;
      if (mounted.current) setSending(false);
    }
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    if (!view?.providerConfigured || retryInput || !draft.trim() || [...draft.trim()].length > 4000) return;
    void send({ id: crypto.randomUUID(), content: draft.trim() });
  }

  return <Panel className="hikari-chat">
    <div className="hikari-identity">
      <span className="hikari-monogram" aria-hidden="true">光</span>
      <div><h2>{view?.identity.name ?? "白川光"}</h2>
        <p>{view?.identity.romanizedName ?? "Shirakawa Hikari"} · {view?.identity.age ?? 19} 岁 · 音乐学院圆号学生</p>
      </div>
    </div>
    {loading && <LoadingState title="正在读取本地聊天记录…" />}
    {!loading && !view && <Button onClick={() => void load()}>重新加载</Button>}
    {view && !view.providerConfigured && <p className="chat-notice" role="status">AI Provider 未配置。历史仍可查看；请在后端设置有效的 DEEPSEEK_API_KEY 后重启应用。DEEPSEEK_MODEL 可选，默认 deepseek-v4-flash。</p>}
    <div className="chat-history" role="log" aria-label="与白川光的聊天记录" aria-live="polite" tabIndex={0} ref={historyRef}>
      {view?.messages.length === 0 && <EmptyState title="还没有聊天记录" description="发送第一条消息，开始你们的对话。" />}
      {view?.messages.map((message) => <div className={`chat-bubble chat-bubble--${message.role}`} key={message.id}>
        <div className="chat-message-meta"><b>{message.role === "player" ? "你" : view.identity.name}</b>
          <time dateTime={message.createdAt}>{formatTimestamp(message.createdAt, null, timeFormat, "compact")}</time></div>
        <p>{message.content}</p>
      </div>)}
    </div>
    {error && <ErrorState title="聊天暂未完成" description={error} />}
    {retryInput && !sending && <div className="chat-retry"><span>这条消息尚未确认收到回复。</span>
      <Button disabled={!view?.providerConfigured} onClick={() => void send(retryInput)}>重试回复</Button></div>}
    <form className="chat-composer" onSubmit={submit} aria-label="发送消息">
      <label htmlFor="hikari-message">对光说些什么</label>
      <Textarea id="hikari-message" rows={3} maxLength={4000} value={draft}
        onChange={(e) => setDraft(e.target.value)} disabled={loading || sending || !view?.providerConfigured || Boolean(retryInput)}
        placeholder="输入消息…" aria-describedby="chat-privacy" />
      <div className="chat-composer-footer"><small id="chat-privacy">发送时，最近聊天会交给 DeepSeek；不读取你的任务或私密成长记录。</small>
        <Button type="submit" variant="primary" loading={sending}
          disabled={loading || !view?.providerConfigured || !draft.trim() || Boolean(retryInput)}>发送</Button></div>
      {sending && <p role="status">正在等待光的回复…</p>}
    </form>
  </Panel>;
}

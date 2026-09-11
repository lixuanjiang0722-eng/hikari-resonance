import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import type { WorldStatus } from "../../domain/models";
import type { AppPreferences, AppSettings } from "../../domain/settings";
import {
  Button,
  Checkbox,
  ErrorState,
  FormField,
  LoadingState,
  PageHeader,
  Panel,
  SectionHeader,
  Select,
  StatusBadge,
} from "../components";
import { formatOffset, formatTimestamp } from "../formatters/dateTime";
import "./SettingsPage.css";

export interface SettingsPageProps {
  settings: AppSettings | null;
  loading: boolean;
  saving: boolean;
  loadError: string | null;
  world: WorldStatus | null;
  worldError: string | null;
  onReload(): void;
  onSave(input: AppPreferences): Promise<AppSettings>;
}

function preferences(settings: AppSettings): AppPreferences {
  return {
    startupPage: settings.startupPage,
    timeFormat: settings.timeFormat,
    reduceMotion: settings.reduceMotion,
  };
}

function equalPreferences(a: AppPreferences, b: AppPreferences): boolean {
  return a.startupPage === b.startupPage
    && a.timeFormat === b.timeFormat
    && a.reduceMotion === b.reduceMotion;
}

function ReadOnlyValue({ label, children, mono = false }: {
  label: string;
  children: ReactNode;
  mono?: boolean;
}) {
  return (
    <div className="settings-readonly-row">
      <dt>{label}</dt>
      <dd className={mono ? "settings-mono" : undefined}>{children}</dd>
    </div>
  );
}

export function SettingsPage({
  settings, loading, saving, loadError, world, worldError, onReload, onSave,
}: SettingsPageProps) {
  const id = useId();
  const [draft, setDraft] = useState<AppPreferences | null>(() => settings ? preferences(settings) : null);
  const [baseline, setBaseline] = useState<AppPreferences | null>(() => settings ? preferences(settings) : null);
  const [submitting, setSubmitting] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const hasDraft = useRef(false);
  const saveLock = useRef(false);
  const busy = saving || submitting;
  const dirty = Boolean(draft && baseline && !equalPreferences(draft, baseline));
  const timeFormat = settings?.timeFormat ?? "24h";

  useEffect(() => {
    if (!settings) return;
    const authoritative = preferences(settings);
    setBaseline(authoritative);
    // A failed write triggers an authoritative refresh in the parent. Preserve
    // the user's unsaved draft while that refresh updates the active settings.
    if (!hasDraft.current) setDraft(authoritative);
  }, [settings]);

  function change(next: AppPreferences) {
    hasDraft.current = !baseline || !equalPreferences(next, baseline);
    setDraft(next);
    setSaved(false);
    setSaveError(null);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft || !dirty || busy || saveLock.current || loading || loadError) return;
    saveLock.current = true;
    setSubmitting(true);
    setSaveError(null);
    setSaved(false);
    try {
      const authoritative = preferences(await onSave(draft));
      hasDraft.current = false;
      setBaseline(authoritative);
      setDraft(authoritative);
      setSaved(true);
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "无法保存设置，请重试。");
    } finally {
      saveLock.current = false;
      setSubmitting(false);
    }
  }

  return (
    <div className="settings-page">
      <PageHeader
        eyebrow="APPLICATION SETTINGS"
        title="设置"
        description="调整本机应用的使用偏好，查看当前世界与本地数据状态。"
      />

      <div className="settings-grid">
        <Panel className="settings-panel settings-panel--wide" aria-label="应用偏好">
          <SectionHeader eyebrow="APPLICATION" title="应用偏好" description="保存在本机；点击保存后生效。" />
          {loading && <LoadingState title="正在读取设置" />}
          {loadError && <ErrorState title="设置读取失败" description={loadError} action={
            <Button onClick={onReload} disabled={loading || busy}>重新读取设置</Button>
          } />}
          {!loading && !loadError && draft && (
            <form onSubmit={submit} aria-label="应用偏好设置">
              <fieldset className="settings-fields" disabled={busy}>
                <div className="settings-selects">
                  <FormField label="启动页面" htmlFor={`${id}-startup`} description="下次打开应用时进入的页面。">
                    <Select id={`${id}-startup`} value={draft.startupPage} aria-describedby={`${id}-startup-description`}
                      onChange={(event) => change({ ...draft, startupPage: event.target.value as AppPreferences["startupPage"] })}>
                      <option value="home">今日</option>
                      <option value="tasks">任务</option>
                    </Select>
                  </FormField>
                  <FormField label="时间显示" htmlFor={`${id}-time`} description="用于世界状态与任务时间的显示。">
                    <Select id={`${id}-time`} value={draft.timeFormat} aria-describedby={`${id}-time-description`}
                      onChange={(event) => change({ ...draft, timeFormat: event.target.value as AppPreferences["timeFormat"] })}>
                      <option value="24h">24 小时制</option>
                      <option value="12h">12 小时制</option>
                    </Select>
                  </FormField>
                </div>
                <div className="settings-motion">
                  <Checkbox id={`${id}-motion`} checked={draft.reduceMotion} aria-describedby={`${id}-motion-description`}
                    onChange={(event) => change({ ...draft, reduceMotion: event.target.checked })} />
                  <div>
                    <label htmlFor={`${id}-motion`}>减少动态效果</label>
                    <p id={`${id}-motion-description`}>减少界面动画与过渡，仍尊重系统的动态效果偏好。</p>
                  </div>
                </div>
              </fieldset>
              {saveError && <ErrorState title="保存失败" description={`${saveError} 尚未保存的修改已保留，可再次点击“保存设置”重试。`} />}
              <div className="settings-save-row">
                <p className={`settings-save-status ${saved ? "settings-save-status--success" : ""}`} role="status" aria-live="polite">
                  {busy ? "正在保存设置…" : saveError ? "保存失败 · 修改尚未确认生效" : dirty ? "有未保存的修改" : saved ? "设置已保存" : "当前设置已从本地读取"}
                </p>
                <Button type="submit" variant="primary" loading={busy} disabled={!dirty} aria-label="保存设置">保存设置</Button>
              </div>
            </form>
          )}
          {!loading && !loadError && !draft && <LoadingState title="正在等待本地设置" />}
          <dl className="settings-readonly settings-language">
            <ReadOnlyValue label="界面语言">简体中文 <span className="settings-inline-note">当前版本仅支持简体中文。</span></ReadOnlyValue>
          </dl>
        </Panel>

        <Panel className="settings-panel" aria-label="世界状态，只读">
          <SectionHeader eyebrow="WORLD · READ ONLY" title="世界" description="这些属于当前世界状态，不是普通应用偏好。" />
          {worldError && <ErrorState title="世界状态暂不可用" description={worldError} />}
          {!world && !worldError && <LoadingState title="正在读取世界状态" />}
          {world && <dl className="settings-readonly">
            <ReadOnlyValue label="世界名称">{world.worldDisplayName ?? "—"}</ReadOnlyValue>
            <ReadOnlyValue label="Local World ID" mono>{world.worldId}</ReadOnlyValue>
            <ReadOnlyValue label="Canon World ID" mono>{world.canonWorldId ?? "—"}</ReadOnlyValue>
            <ReadOnlyValue label="Canon Version" mono>{world.canonVersion}</ReadOnlyValue>
            <ReadOnlyValue label="Timezone" mono>{world.timezone ?? "—"}</ReadOnlyValue>
            <ReadOnlyValue label="UTC Offset" mono>{formatOffset(world.utcOffsetMinutes)}</ReadOnlyValue>
            <ReadOnlyValue label="Clock Status"><StatusBadge tone={world.clockStatus === "RUNNING" ? "success" : "warning"} dot>{world.clockStatus}</StatusBadge></ReadOnlyValue>
            <ReadOnlyValue label="Clock Rate">{world.clockRate === null ? "—" : `${world.clockRate} ×`}</ReadOnlyValue>
          </dl>}
        </Panel>

        <Panel className="settings-panel" aria-label="本地数据，只读">
          <SectionHeader eyebrow="LOCAL DATA · READ ONLY" title="本地数据" description="当前应用的数据保存在本机。" />
          <dl className="settings-readonly">
            <ReadOnlyValue label="Database Status"><StatusBadge tone={world && !worldError ? "success" : "warning"} dot>{worldError ? "暂不可用" : world?.databaseStatus ?? "正在读取"}</StatusBadge></ReadOnlyValue>
            <ReadOnlyValue label="Local-first">本地优先</ReadOnlyValue>
            <ReadOnlyValue label="Storage Type">SQLite</ReadOnlyValue>
            <ReadOnlyValue label="Local World ID" mono>{world?.worldId ?? "—"}</ReadOnlyValue>
            <ReadOnlyValue label="Canon Version" mono>{world?.canonVersion ?? "—"}</ReadOnlyValue>
            <ReadOnlyValue label="Last Open">{formatTimestamp(world?.lastOpenSystemTimestamp ?? null, undefined, timeFormat, "compact")}</ReadOnlyValue>
            <ReadOnlyValue label="Previous Open">{formatTimestamp(world?.previousOpenSystemTimestamp ?? null, undefined, timeFormat, "compact")}</ReadOnlyValue>
          </dl>
        </Panel>

        <Panel className="settings-panel settings-panel--wide" aria-label="隐私与 AI 状态，只读">
          <SectionHeader eyebrow="PRIVACY · READ ONLY" title="隐私与 AI 状态" />
          <dl className="settings-readonly settings-privacy">
            <ReadOnlyValue label="External AI Provider"><StatusBadge>后端环境配置 · 状态见相处页</StatusBadge></ReadOnlyValue>
            <ReadOnlyValue label="Reality Data">Local by default · 默认本地保存</ReadOnlyValue>
            <ReadOnlyValue label="Sealed Data"><StatusBadge tone="success">Protected · 受保护</StatusBadge></ReadOnlyValue>
            <ReadOnlyValue label="Character Reality Access">Not automatically granted · 不自动授予</ReadOnlyValue>
          </dl>
          <p className="settings-note">相处页仅在你发送或重试消息时，将光的最小身份与最近聊天交给所配置的 AI 服务；不自动读取或发送任务、Reality、Growth 或封存记录。此页不编辑 provider 或密钥。</p>
        </Panel>
      </div>
    </div>
  );
}

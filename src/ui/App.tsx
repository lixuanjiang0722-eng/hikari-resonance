import { useEffect, useRef, useState } from "react";
import type { PageId, WorldStatus } from "../domain/models";
import { worldGateway } from "../data/gateway";
import { Button, ErrorState, PageHeader, Panel, StatusBadge, Toast } from "./components";
import { TasksPage } from "./pages/TasksPage";
import { SettingsPage } from "./pages/SettingsPage";
import { GamePracticePage } from "./pages/GamePracticePage";
import { GameSavesPage } from "./pages/GameSavesPage";
import { CharacterPage } from "./pages/CharacterPage";
import { useAppSettings } from "./useAppSettings";
import type { TimeFormat } from "../domain/settings";
import { formatTimestamp, formatOffset } from "./formatters/dateTime";

const nav: Array<{ id: PageId; label: string; mark: string }> = [
  { id: "home", label: "今日", mark: "✦" },
  { id: "saves", label: "游戏存档", mark: "▣" },
  { id: "chat", label: "对话", mark: "◌" },
  { id: "tasks", label: "任务", mark: "✓" },
  { id: "calendar", label: "日历", mark: "□" },
  { id: "practice", label: "练习", mark: "♪" },
  { id: "character", label: "角色", mark: "◇" },
  { id: "console", label: "控制台", mark: "⌁" },
  { id: "settings", label: "设置", mark: "⚙" },
];

const copy: Record<PageId, { eyebrow: string; title: string; body: string }> = {
  saves: { eyebrow: "HIKARI RESONANCE", title: "游戏存档", body: "开始新游戏或继续已保存的进度。" },
  home: {
    eyebrow: "WORLD STATUS",
    title: "世界正在继续",
    body: "世界身份、Canon 与时间都由本地 World Engine 持有，并在应用关闭后继续保持连续。",
  },
  chat: {
    eyebrow: "CONVERSATION",
    title: "对话",
    body: "角色接入将在人物、记忆与知识边界完成后启用。",
  },
  tasks: {
    eyebrow: "REALITY BRIDGE",
    title: "任务",
    body: "任务是现实记录，不会被兑换为好感度。",
  },
  calendar: {
    eyebrow: "WORLD TIME",
    title: "日历",
    body: "现实时间与角色计划将在这里相遇。",
  },
  practice: {
    eyebrow: "PRACTICE LOG",
    title: "圆号练习",
    body: "查看当前游戏存档中已完成的圆号练习。",
  },
  character: {
    eyebrow: "PERSON ENTITY",
    title: "角色",
    body: "人物不是提示词卡；她拥有独立生活与信息边界。",
  },
  console: {
    eyebrow: "DEVELOPER VIEW",
    title: "控制台",
    body: "诊断只显示问题类别，封存信息默认保持隐藏。",
  },
  settings: {
    eyebrow: "LOCAL FIRST",
    title: "设置",
    body: "调整应用偏好，查看当前世界与本地数据状态。",
  },
};

function clockLabel(status: WorldStatus | null): string {
  if (!status || status.clockStatus === "UNAVAILABLE") return "不可用";
  if (status.clockStatus === "PAUSED") return "已暂停";
  return "流逝中 · " + (status.clockRate?.toFixed(1) ?? "1.0") + ":1";
}

function WorldStatusView({
  status,
  error,
  timeFormat,
}: {
  status: WorldStatus | null;
  error: string | null;
  timeFormat: TimeFormat;
}) {
  const canonError = status && !status.canon.loaded ? status.canon.message : null;
  return (
    <div className="world-status">
      {(error || canonError) && (
        <ErrorState
          title="世界未能安全载入"
          description={error ?? canonError ?? undefined}
        />
      )}

      <div className="status-badges" aria-label="系统状态">
        <StatusBadge tone={status?.databaseStatus === "READY" ? "success" : "warning"} dot>
          Database {status?.databaseStatus === "READY" ? "Ready" : "Connecting"}
        </StatusBadge>
        <StatusBadge tone={status?.canon.loaded ? "success" : "warning"} dot>
          Canon {status?.canon.loaded ? "Loaded" : "Unavailable"}
        </StatusBadge>
        <StatusBadge tone={status?.clockStatus === "RUNNING" ? "success" : "warning"} dot>
          Clock {status?.clockStatus ?? "Connecting"}
        </StatusBadge>
      </div>

      <div className="time-grid">
        <Panel className="time-card real-time">
          <small>REAL / SYSTEM TIME</small>
          <strong>{formatTimestamp(status?.systemTimestamp ?? null, null, timeFormat)}</strong>
          <p>由 Rust 读取的当前系统时间</p>
        </Panel>
        <Panel className="time-card world-time" tone="accent">
          <small>WORLD TIME</small>
          <strong>
            {formatTimestamp(status?.worldTimestamp ?? null, status?.timezone, timeFormat)}
          </strong>
          <p>
            {status?.timezone ?? "等待 Canon"} · {formatOffset(status?.utcOffsetMinutes ?? null)}
          </p>
        </Panel>
      </div>

      <div className="world-grid">
        <Panel className="detail-card identity-card">
          <small>WORLD IDENTITY</small>
          <h2>{status?.worldDisplayName ?? "世界尚未载入"}</h2>
          <dl>
            <div>
              <dt>本地世界 ID</dt>
              <dd>{status?.worldId ?? "—"}</dd>
            </div>
            <div>
              <dt>Canon 世界 ID</dt>
              <dd>{status?.canonWorldId ?? "—"}</dd>
            </div>
          </dl>
        </Panel>

        <Panel className="detail-card">
          <small>CANON</small>
          <h2>{status?.canon.loaded ? "v" + status.canonVersion : "加载失败"}</h2>
          <dl>
            <div>
              <dt>完整性</dt>
              <dd>{status?.canon.loaded ? "已验证" : "不可用"}</dd>
            </div>
            <div>
              <dt>最小实体</dt>
              <dd>{status?.canon.entityCount ?? "—"}</dd>
            </div>
          </dl>
        </Panel>

        <Panel className="detail-card">
          <small>WORLD CLOCK</small>
          <h2>{clockLabel(status)}</h2>
          <dl>
            <div>
              <dt>调试偏移</dt>
              <dd>{status?.debugTimeShiftSeconds ?? 0} 秒</dd>
            </div>
            <div>
              <dt>时钟锚点</dt>
              <dd>{formatTimestamp(status?.anchorWorldTimestamp ?? null, status?.timezone, timeFormat)}</dd>
            </div>
          </dl>
        </Panel>

        <Panel className="detail-card continuity-card">
          <small>PERSISTENT CONTINUITY</small>
          <h2>本地世界已持续存在</h2>
          <dl>
            <div>
              <dt>本次打开</dt>
              <dd>{formatTimestamp(status?.lastOpenSystemTimestamp ?? null, null, timeFormat)}</dd>
            </div>
            <div>
              <dt>上次打开</dt>
              <dd>
                {status?.previousOpenSystemTimestamp
                  ? formatTimestamp(status.previousOpenSystemTimestamp, null, timeFormat)
                  : "首次记录"}
              </dd>
            </div>
            <div>
              <dt>上次模拟时间</dt>
              <dd>
                {formatTimestamp(
                  status?.lastSimulatedWorldTimestamp ?? null,
                  status?.timezone,
                  timeFormat,
                )}
              </dd>
            </div>
            <div>
              <dt>待处理事件</dt>
              <dd>{status?.pendingEvents ?? "—"}</dd>
            </div>
          </dl>
        </Panel>
      </div>
    </div>
  );
}

export function App() {
  const [page, setPage] = useState<PageId>("home");
  const [world, setWorld] = useState<WorldStatus | null>(null);
  const [worldError, setWorldError] = useState<string | null>(null);
  const preferences = useAppSettings();
  const startupHandled = useRef(false);
  const [dismissedSettingsError, setDismissedSettingsError] = useState<string | null>(null);

  useEffect(() => {
    if (!preferences.loading && !startupHandled.current) {
      startupHandled.current = true;
      setPage(preferences.settings?.startupPage === "tasks" ? "tasks" : "home");
    }
  }, [preferences.loading, preferences.settings]);

  useEffect(() => {
    let active = true;
    const refresh = async () => {
      try {
        const status = await worldGateway.status();
        if (active) {
          setWorld(status);
          setWorldError(null);
        }
      } catch (reason) {
        if (active) {
          setWorldError(reason instanceof Error ? reason.message : String(reason));
        }
      }
    };

    void refresh();
    const interval = window.setInterval(() => void refresh(), 1_000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, []);

  const current = copy[page];
  return (
    <main className="shell" data-reduce-motion={String(preferences.preferences.reduceMotion)}>
      <aside>
        <div className="brand">
          <span>H</span>
          <div>
            Hikari<small>RESONANCE</small>
          </div>
        </div>
        <nav>
          {nav.map((item) => (
            <button
              className={page === item.id ? "active" : ""}
              onClick={() => {
                startupHandled.current = true;
                setPage(item.id);
              }}
              key={item.id}
            >
              <i>{item.mark}</i>
              {item.label}
            </button>
          ))}
        </nav>
        <div className="local">
          <b>● 本地世界</b>
          <small>
            {world?.canon.loaded
              ? world.worldDisplayName + " · Canon " + world.canonVersion
              : "正在连接 World Engine…"}
          </small>
        </div>
      </aside>

      <section className="stage">
        <header>
          <span>{current.eyebrow}</span>
          <div className="window-dots">— □ ×</div>
        </header>
        <article className={page === "home" ? "world-home" : ""}>
          <div className="orb">
            <span />
          </div>
          {page !== "settings" && <PageHeader
            eyebrow={current.eyebrow}
            title={current.title}
            description={current.body}
          />}
          {page === "home" && <Button variant="primary" onClick={() => {
            startupHandled.current = true;
            setPage("saves");
          }}>开始或继续游戏</Button>}
          {page === "home" && <WorldStatusView status={world} error={worldError} timeFormat={preferences.preferences.timeFormat} />}
          {page === "tasks" && <TasksPage timeFormat={preferences.preferences.timeFormat} />}
          {page === "saves" && <GameSavesPage />}
          {page === "practice" && <GamePracticePage
            timeFormat={preferences.preferences.timeFormat}
            onOpenSaves={() => setPage("saves")}
          />}
          {page === "character" && <CharacterPage />}
          {page === "settings" && <SettingsPage
            settings={preferences.settings}
            loading={preferences.loading}
            saving={preferences.saving}
            loadError={preferences.loadError}
            onReload={preferences.reload}
            onSave={preferences.save}
            world={world}
            worldError={worldError}
          />}
        </article>
        <footer>HIKARI RESONANCE · PROTOTYPE 0.1</footer>
      </section>
      <Toast
        open={Boolean(preferences.loadError && preferences.loadError !== dismissedSettingsError)}
        title="应用设置暂不可用"
        message={preferences.loadError ?? undefined}
        tone="warning"
        onClose={() => setDismissedSettingsError(preferences.loadError)}
      />
    </main>
  );
}

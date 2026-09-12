import { useEffect, useRef, useState } from "react";
import type { PageId, WorldStatus } from "../domain/models";
import { worldGateway } from "../data/gateway";
import { Button, EmptyState, ErrorState, PageHeader, Panel, StatusBadge, Toast } from "./components";
import { InteractionPage } from "./pages/InteractionPage";
import { TasksPage } from "./pages/TasksPage";
import { SettingsPage } from "./pages/SettingsPage";
import { useAppSettings } from "./useAppSettings";
import type { TimeFormat } from "../domain/settings";
import { formatTimestamp, formatOffset } from "./formatters/dateTime";

const nav: Array<{ id: PageId; label: string; mark: string }> = [
  { id: "home", label: "今日", mark: "✦" },
  { id: "chat", label: "相处", mark: "◌" },
  { id: "tasks", label: "生活", mark: "✓" },
  { id: "growth", label: "成长", mark: "◇" },
  { id: "settings", label: "设置", mark: "⚙" },
  { id: "developer", label: "开发者", mark: "⌁" },
];

const copy: Record<PageId, { eyebrow: string; title: string; body: string }> = {
  home: {
    eyebrow: "WORLD STATUS",
    title: "世界正在继续",
    body: "世界身份、Canon 与时间都由本地 World Engine 持有，并在应用关闭后继续保持连续。",
  },
  chat: {
    eyebrow: "CONVERSATION",
    title: "相处",
    body: "与白川光交谈。聊天记录保存在这一个本地世界中。",
  },
  tasks: {
    eyebrow: "REALITY BRIDGE",
    title: "生活",
    body: "任务是现实记录，不会被兑换为好感度。",
  },
  growth: {
    eyebrow: "GROWTH",
    title: "成长",
    body: "成长功能尚未实现。",
  },
  developer: {
    eyebrow: "DEVELOPER VIEW",
    title: "开发者",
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
        <nav aria-label="主导航">
          {nav.map((item) => (
            <button
              type="button"
              className={`${page === item.id ? "active" : ""} ${item.id === "settings" ? "nav-tools" : ""}`}
              aria-current={page === item.id ? "page" : undefined}
              onClick={() => {
                startupHandled.current = true;
                setPage(item.id);
              }}
              key={item.id}
            >
              <i aria-hidden="true">{item.mark}</i>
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
            actions={page === "home" ? <Button variant="primary" onClick={() => {
              startupHandled.current = true;
              setPage("chat");
            }}>去找白川光</Button> : undefined}
          />}
          {page === "home" && <WorldStatusView status={world} error={worldError} timeFormat={preferences.preferences.timeFormat} />}
          {page === "tasks" && <TasksPage timeFormat={preferences.preferences.timeFormat} />}
          {page === "chat" && <InteractionPage timeFormat={preferences.preferences.timeFormat} />}
          {page === "growth" && <EmptyState title="尚未实现" description="这里还没有成长分析或报告。" />}
          {page === "developer" && <EmptyState title="诊断工具尚未实现" description="可在今日查看公开 World Status，设置页查看本地状态。此处不提供封存数据访问。" />}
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

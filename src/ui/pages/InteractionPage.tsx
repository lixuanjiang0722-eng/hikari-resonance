import { useEffect, useState } from "react";
import { characterRepository } from "../../data/character";
import type { RuntimeFoundation } from "../../domain/character";
import { Button, EmptyState, ErrorState, LoadingState, Panel, Textarea } from "../components";
import "./InteractionPage.css";

export function InteractionPage({ diagnostics = false }: { diagnostics?: boolean }) {
  const [data, setData] = useState<RuntimeFoundation | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setError(false);
    setData(null);
    void characterRepository.load().then(value => { if (active) setData(value); }, () => { if (active) setError(true); });
    return () => { active = false; };
  }, [attempt]);
  return <Panel className="interaction-foundation">
    {error ? <><ErrorState title="无法读取本地运行状态" description="没有使用虚构角色或状态替代读取结果。" /><Button onClick={() => setAttempt(n => n + 1)}>重新加载</Button></>
      : !data ? <LoadingState title="正在读取本地运行状态…" />
      : diagnostics ? <dl className="foundation-diagnostics">
        <div><dt>Current app version</dt><dd>{data.app_version}</dd></div>
        <div><dt>Database status</dt><dd>{data.database_status}</dd></div>
        <div><dt>Current character count</dt><dd>{data.character_count}</dd></div>
      </dl> : <>
        <h2>{data.character.name}</h2>
        <p>{data.character.display_name}</p>
        <p>{data.character.description}</p>
        <EmptyState title="No conversation yet." description="交互基础已就绪，尚未接入 AI。" />
        <label htmlFor="future-interaction">AI interaction will be connected later.</label>
        <Textarea id="future-interaction" disabled placeholder="AI interaction will be connected later." rows={3} />
      </>}
  </Panel>;
}

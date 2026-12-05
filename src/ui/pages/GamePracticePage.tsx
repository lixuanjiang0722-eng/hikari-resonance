import { useEffect, useState } from "react";
import { gameSaves, type GamePracticeLog } from "../../data/gameSaves";
import { Button, EmptyState, ErrorState, LoadingState, Panel } from "../components";
import { formatTimestamp } from "../formatters/dateTime";
import { formatDuration } from "../formatters/duration";
import type { TimeFormat } from "../../domain/settings";

export function GamePracticePage({ onOpenSaves, timeFormat }: {
  onOpenSaves(): void;
  timeFormat: TimeFormat;
}) {
  const [result, setResult] = useState<GamePracticeLog | null>();
  const [error, setError] = useState<string>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    gameSaves.practiceLog().then(log => {
      if (current) setResult(log);
    }).catch((reason: unknown) => {
      if (current) setError(String(reason));
    });
    return () => { current = false; };
  }, [attempt]);

  const openSaves = <Button onClick={onOpenSaves}>前往游戏存档</Button>;
  if (error !== undefined) {
    return <ErrorState title="无法读取练习记录" description={error} action={
      <Button onClick={() => { setError(undefined); setAttempt(value => value + 1); }}>重试</Button>
    } />;
  }
  if (result === undefined) return <LoadingState title="正在读取练习记录" />;
  if (result === null) return <EmptyState title="当前没有载入的存档" action={openSaves} />;
  if (result.sessionCount === 0) {
    return <EmptyState title={`「${result.saveName}」还没有练习记录`}
      description="在游戏中前往琴房楼，完成一次圆号练习后，这里就会出现记录。"
      action={openSaves} />;
  }
  const timestamp = (value: string) => formatTimestamp(value, result.timezone, timeFormat, "compact");
  return (
    <Panel className="game-world-panel">
      <h2>{result.saveName}</h2>
      <p>累计 {result.sessionCount} 次 · {formatDuration(result.totalSeconds)}</p>
      <h3>最近练习</h3>
      <ul>
        {result.sessions.map(session => (
          <li key={session.id}>
            {timestamp(session.startedAt)} — {timestamp(session.endedAt)} · {formatDuration(session.durationSeconds)}
          </li>
        ))}
      </ul>
      {openSaves}
    </Panel>
  );
}

import type { WorldStatus } from "../../domain/models";
import { ageAtWorldTime, hikariPublicProfile as profile } from "../../domain/hikariProfile";
import { Panel, StatusBadge } from "../components";
import { formatTimestamp } from "../formatters/dateTime";

export function CharacterPage({ world }: { world: WorldStatus | null }) {
  const identity = profile.identity;
  const opening = profile.opening;
  const openingAge = ageAtWorldTime(identity.birthDate, opening.time, opening.timezone);
  const worldAge = world?.canon.loaded && world.timezone
    ? ageAtWorldTime(identity.birthDate, world.worldTimestamp, world.timezone)
    : null;
  return (
    <div className="world-status">
      <div className="status-badges">
        <StatusBadge tone="warning">人物资料预览 · 未写入存档</StatusBadge>
        <StatusBadge tone="success">玩家控制主角</StatusBadge>
      </div>
      <div className="world-grid">
        <Panel className="detail-card">
          <small>PLAYER PROFILE · V{profile.version}</small>
          <h2>{identity.name}</h2>
          <p>{identity.romanizedName}</p>
          <dl>
            <div><dt>生日</dt><dd>{identity.birthDate}</dd></div>
            <div><dt>开局年龄</dt><dd>{openingAge ?? "—"} 岁</dd></div>
            <div><dt>按当前世界时钟计算的年龄（参考）</dt><dd>{worldAge === null ? "未知" : worldAge + " 岁"}</dd></div>
            <div><dt>家乡</dt><dd>{identity.hometown}</dd></div>
            <div><dt>学院</dt><dd>{identity.school}</dd></div>
            <div><dt>专业</dt><dd>{identity.major}</dd></div>
            <div><dt>主力乐器</dt><dd>{identity.instrument}</dd></div>
          </dl>
        </Panel>
        <Panel className="detail-card">
          <small>CHARACTER BASELINE</small>
          <h2>人物基线</h2>
          <p>{identity.appearance}</p>
          <p>{identity.personality.join("、")}</p>
          <p>主角的对白、主动行动与决定由玩家控制。</p>
          <dl>{profile.relationships.map(relation => <div key={relation.name}><dt>{relation.name}</dt><dd>{relation.description}</dd></div>)}</dl>
        </Panel>
        <Panel className="detail-card">
          <small>NEW SAVE · PROPOSAL</small>
          <h2>开局配置预览</h2>
          <p>以下是候选新档配置，不代表当前存档或已发生事件。</p>
          <dl>
            <div><dt>开局时刻</dt><dd>{formatTimestamp(opening.time, opening.timezone, "24h", "compact")}（圣栀当地）</dd></div>
            <div><dt>候选地点</dt><dd>{opening.location}</dd></div>
            <div><dt>报到</dt><dd>{opening.registration}</dd></div>
            <div><dt>宿舍</dt><dd>{opening.dorm}</dd></div>
            <div><dt>初始余额候选</dt><dd>{opening.walletMinor / 100} 元（{opening.currency}）</dd></div>
            <div><dt>候选初始物品</dt><dd>{opening.inventory.length} 项</dd></div>
            <div><dt>候选每周课程</dt><dd>{opening.calendar.length} 个时段</dd></div>
          </dl>
        </Panel>
      </div>
    </div>
  );
}

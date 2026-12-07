import { useState } from "react";
import { identity } from "../../data/hikariPublicProfile.json";
import { GameAcademicPlan } from "../pages/GameAcademicPlan";
import { CampusCityGuide } from "../pages/CampusCityGuide";
import { formatTimestamp } from "../formatters/dateTime";
import { formatDuration } from "../formatters/duration";
import type { FieldProps } from "./Field";
import "./menu.css";

const tabs = ["角色状态","背包","任务","日历与课程表","人物关系","地图","日记","行动","游戏设置"];
const marks = ["♙","◇","✓","▦","♡","⌖","✎","▷","⚙"];
const kinds: Record<string,string> = {
  item_hikari_horn:"乐器", item_horn_case:"乐器", item_mouthpiece_main:"乐器",
  item_admission:"证件", item_room207_key:"钥匙"
};
const icons: Record<string,string> = {乐器:"♫", 日用:"◇", 证件:"▤", 钥匙:"⚿"};
interface Props extends FieldProps {
  guide: boolean;
  toggle(): void;
  mark(id?:string): void;
  marker?:string;
}
export function GameMenu(props: Props) {
  const {game,busy} = props;
  const {state,openingProgress,items,events} = game;
  const [page,setPage] = useState(0);
  const [selected,select] = useState(0);
  const item=items[selected];
  const local = (time:string) => formatTimestamp(time,state.timezone,"24h","compact");
  const offers = game.offers.filter(o=>!["meet_kanna","move","register","check_in"].includes(o.action.kind));
  return <section data-page className="hr-menu" aria-label="游戏菜单" onKeyDown={e=>{
    if (e.ctrlKey || e.altKey || e.metaKey || e.nativeEvent.isComposing) return;
    const key=e.key.toLowerCase();
    if (key==="q" || key==="e") {
      e.preventDefault();
      const next=(page+(key==="e"?1:-1)+tabs.length)%tabs.length;
      setPage(next);
      e.currentTarget.querySelectorAll("nav button")[next]?.scrollIntoView?.({block:"nearest"});
      e.currentTarget.querySelectorAll<HTMLButtonElement>("nav button")[next]?.focus();
    }
  }}>
    <nav aria-label="系统菜单">{tabs.map((label,i)=><button key={label} aria-current={page===i} aria-label={label} onClick={()=>setPage(i)}>
      <span aria-hidden="true">{marks[i]}</span>{label}</button>)}
      <button disabled={busy} onClick={props.save}>保存游戏</button>
      <button disabled={busy} onClick={props.title}>返回标题</button>
      <button onClick={props.resume}>返回游戏</button>
    </nav>
    <article className="hr-book" key={page}>
      <header><small>HIKARI　/　{String(page+1).padStart(2,"0")}</small><time>{local(state.worldTime)}</time></header>
      <h2>{page===0 ? game.characterName : tabs[page]}</h2>
      {page===0 && <>
        <i>{identity.romanizedName}</i>
        <p>{game.age} 岁　·　{game.birthDate}</p>
        <p>{identity.school}　│　{identity.major}</p>
        <h3>个人信息</h3>
        <p>所在地点　{state.locationName}</p>
        {state.dormId==="campus_room207" && <p>宿舍　　　207　·　{openingProgress.housed?"已入住":"已分配，尚未入住"}</p>}
        <p>余额　　　{(state.walletMinor/100).toFixed(2)} {state.currency}</p>
        {game.todos.length>0 && <><h3>当前待办</h3><p>{game.todos.join("　·　")}</p></>}
      </>}
      {page===1 && <>
        <div className="hr-items">{items.map((v,i)=><button key={v.id} aria-current={i===selected} onClick={()=>select(i)}>
          {icons[kinds[v.id]??"日用"]}　{v.name} × {v.quantity}</button>)}</div>
        {item ? <><h3>{item.name}</h3><p>{kinds[item.id]??"日用"}　·　持有 {item.quantity} 件</p></> : <p>背包里还没有物品。</p>}
      </>}
      {page===2 && <>
        {game.pending && <p>待决定　{game.pending.label} · {local(new Date(game.pending.dueAtEpoch*1000).toISOString())}</p>}
        {game.todos.map(todo=><p key={todo}>◇　{todo}</p>)}
        <p>{openingProgress.registered?"✓":"○"}　新生报到　　{openingProgress.housed?"✓":"○"}　宿舍入住</p>
        <button aria-pressed={props.guide} onClick={props.toggle}>目标追踪　{props.guide?"开":"关"}</button>
      </>}
      {page===3 && (game.academicPlan ? <GameAcademicPlan plan={game.academicPlan}/> : <p>本存档暂无课程安排。</p>)}
      {page===4 && <>
        <p>琴音　·　好友</p>
        {game.kannaMeeting && <p>月岛栞奈　·　207 室友　／　初遇于 {local(game.kannaMeeting.worldTime)}</p>}
        {!!game.social?.sharedGames && <p>与栞奈一起玩过 {game.social.sharedGames} 次游戏</p>}
      </>}
      {page===5 && <>
        <p>当前位置　{state.locationName}</p>
        {props.marker && <button onClick={()=>props.mark()}>清除标记</button>}
        {game.routes.map(route=><button key={route.destinationId} aria-current={props.marker===route.destinationId} onClick={()=>props.mark(route.destinationId)}>
          ⌖　{route.stops.join(" → ")}　·　{formatDuration(route.seconds)}</button>)}
        <CampusCityGuide/>
      </>}
      {page===6 && (events.length ? events.map(event=><p key={event.id}>
        <time>{local(event.worldTime)}</time>　{event.label}
        {event.costMinor>0 && "　−"+(event.costMinor/100).toFixed(2)+" "+state.currency}
        {event.creditMinor>0 && "　+"+(event.creditMinor/100).toFixed(2)+" "+state.currency}
      </p>) : <p>日记还是空白的。</p>)}
      {page===7 && <>
        <p>前往入口或柜台，请在地图上靠近后按 F。</p>
        {offers.map(o=><button disabled={busy||!!o.blocked} key={o.id} onClick={()=>props.onAction(o)}>
          {o.label}　{formatDuration(o.seconds)}{o.costMinor>0 && "　"+(o.costMinor/100).toFixed(2)+" "+state.currency}{o.blocked && "　"+o.blocked}
        </button>)}
      </>}
      {page===8 && props.settings}
    </article>
    <footer>{props.saved && <strong role="status">进度已保存　✦　</strong>} Q / E　切换分页　　 Esc　返回游戏</footer>
  </section>;
}

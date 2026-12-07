import {useEffect, useRef, useState} from "react";
import {gameSaves,type CurrentGame,type Conversation,type TurnMode} from "../../data/gameSaves";
import {formatTimestamp} from "../formatters/dateTime";
import {NovelLine} from "./NovelLine";
import "./free-scene.css";

interface Props {
  actor:string; portrait:string; game:CurrentGame; social:Conversation;
  onRefresh():Promise<void>; onClose():void;
}
export function FreeScene({actor,portrait,game,social,onRefresh,onClose}:Props){
  const [text,setText]=useState("");
  const [mode,setMode]=useState<TurnMode>("talk");
  const [waiting,setWaiting]=useState(false);
  const [error,setError]=useState("");
  const [log,setLog]=useState(false);
  const lock=useRef(false);
  const attempt=useRef({signature:"",request:""});
  const input=useRef<HTMLTextAreaElement>(null);
  const latest=social.history.at(-1);
  const initial=useRef(latest?.at);
  useEffect(()=>{if(!waiting && !log)input.current?.focus();},[waiting,log]);
  async function send(kind:TurnMode,body:string){
    body=body.trim();
    if(!body || lock.current || !social.available)return;
    const signature=JSON.stringify([game.id,game.revision,kind,body]);
    if(attempt.current.signature!==signature)attempt.current={signature,request:crypto.randomUUID()};
    lock.current=true;
    setWaiting(true);setError("");
    try {
      await gameSaves.interact(game.id,attempt.current.request,game.revision,kind,body);
      await onRefresh();
      setText("");setMode("talk");
    } catch(reason){
      setError(typeof reason==="string"?reason:"本轮未能确认，请重试。");
    } finally {
      setWaiting(false);lock.current=false;
    }
  }
  return <section className="dorm-encounter hr-free" aria-label={actor+" · 自由互动"} onKeyDown={e=>{
    e.stopPropagation();
    if(e.key==="Escape"&&!e.nativeEvent.isComposing&&!lock.current){if(log)setLog(false);else onClose();}
  }}>
    <div className="dorm-encounter-backdrop" aria-hidden="true"/>
    {social.present && <img className="hr-portrait" src={portrait} alt=""/>}
    <div className="dorm-encounter-dialogue">
      <header>{actor}　·　{social.activity}　│　{formatTimestamp(game.state.worldTime,game.state.timezone,"24h","compact")}</header>
      {log ? <div className="hr-history">{social.history.map(line=><div key={line.at}>
        <small>{formatTimestamp(line.at,game.state.timezone,"24h","compact")}</small>
        <p>{game.characterName}　{line.player}</p><p>{actor}　{line.reply}</p>
      </div>)}{!latest&&"还没有自由对话记录。"}</div> : <>
        {latest && <><p className="hr-player-line">{game.characterName}　{latest.player}</p>
          <NovelLine key={latest.at} speaker={actor} text={latest.reply} read={initial.current===latest.at}
            speed={initial.current===latest.at || localStorage.getItem("hr.reduce")==="yes"?0:23} auto={false}/></>}
        {social.available && <fieldset disabled={waiting}>
          {social.invitation && <div>一起玩游戏？
            <button onClick={()=>send("accept","好，一起玩十五分钟吧。")}>接受 · 15 分钟</button>
            <button onClick={()=>send("decline","这次先不玩了，谢谢。")}>婉拒</button></div>}
          <div>{([["talk","对白"],["act","行动"],["observe","观察"]] as const).map(([id,label])=>
            <button key={id} aria-pressed={mode===id} onClick={()=>setMode(id)}>{label}</button>)}
            <button onClick={()=>setText("你最近在玩什么游戏？")}>问问游戏</button>
            <button onClick={()=>send("invite","现在一起玩十五分钟游戏吗？")}>邀请一起玩 · 同意后 15 分钟</button></div>
          <div className="hr-compose">
            <textarea ref={input} maxLength={420} aria-label="自由输入" value={text} rows={2}
              placeholder={mode==="act"?"整理自己的乐谱（10 分钟）或观察宿舍（1 分钟）":mode==="observe"?"想观察房间里的什么？":"说些什么…　Enter 发送 · Shift + Enter 换行"}
              onChange={e=>setText(e.target.value)} onKeyDown={e=>{
                if(e.key==="Enter"&&!e.shiftKey&&!e.nativeEvent.isComposing&&e.keyCode!==229){
                  e.preventDefault();if(!e.repeat)void send(mode,text);
                }
              }}/>
            <button disabled={!text.trim()} onClick={()=>send(mode,text)}>{mode==="act"?"确认行动":"发送"}</button>
          </div>
        </fieldset>}
        {waiting && <p role="status">DeepSeek 正在回应，世界时间暂停中…</p>}
        {error && <p role="alert">{error}</p>}
      </>}
      <footer><small>发送至 DeepSeek V4 Pro · 仅本档双方交流与当前场景</small>
        <button disabled={waiting} onClick={()=>setLog(!log)}>{log?"继续":"对话历史"}</button>
        <button disabled={waiting} onClick={onClose}>回到地图</button></footer>
    </div>
  </section>;
}

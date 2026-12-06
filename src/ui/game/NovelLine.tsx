import { useEffect, useState } from "react";

interface LineProps {
  speaker: string;
  text: string;
  read: boolean;
  speed: number;
  auto: boolean;
  onEnd?: () => void;
}

/** Auto advances display-only beats. Decision lines have no continuation callback. */
export function NovelLine({speaker,text,read,speed,auto,onEnd}: LineProps) {
  const [count,setCount] = useState(0);
  const complete = count >= text.length || speed === 0;
  useEffect(()=>{
    if (complete) {
      if (auto && onEnd) {
        const timeout = setTimeout(onEnd,2200);
        return ()=>clearTimeout(timeout);
      }
      return;
    }
    const timer=setInterval(()=>setCount(n=>n+1),speed);
    return ()=>clearInterval(timer);
  },[text,complete,speed,auto,onEnd]);
  return <div className="dorm-encounter-line">
    <strong>{speaker}</strong>
    <p aria-label={text}><span aria-hidden="true">{complete ? text : text.slice(0,count)}</span></p>
    {!complete && <button type="button" onClick={()=>setCount(text.length)}>{read?"跳过已读":"显示全文"}</button>}
  </div>;
}

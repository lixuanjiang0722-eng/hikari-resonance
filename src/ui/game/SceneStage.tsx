import {useEffect, type ReactNode} from "react";
import {NovelLine} from "./NovelLine";

export interface ActorLayer {
  id:string;
  portrait:string;
  at:"left"|"center"|"right";
  expression?:string;
  expressions?:Record<string,string>;
}
interface Cue {bgm?:string; sound?:string}
interface Stage {
  background?:string;
  actors:ActorLayer[];
  cg?:string;
  cue?:Cue;
  onCue?:(cue:Cue)=>void;
  children:ReactNode;
}

// Scene art and presentation only. A beat can never dispatch an action.
export function SceneStage({background,actors,cg,cue,onCue,children}:Stage){
  useEffect(()=>{if(cue)onCue?.(cue);},[cue,onCue]);
  const image = cg ?? background;
  return <>
    <div className="dorm-encounter-backdrop" aria-hidden="true"
      style={image?{backgroundImage:'url("'+image+'")'}:undefined}/>
    {!cg && actors.map(actor=><img key={actor.id} className="hr-portrait" data-at={actor.at} alt=""
      src={actor.expressions?.[actor.expression??""] ?? actor.portrait}/>)}
    <div className="dorm-encounter-dialogue">{children}</div>
  </>;
}

export interface Beat {id:string; speaker?:string; text:string; read:boolean}
export function SceneBeat({beat,speed,auto=false,onEnd}:{
  beat:Beat; speed:number; auto?:boolean; onEnd?:()=>void;
}){
  return <NovelLine key={beat.id} speaker={beat.speaker??"旁白"} text={beat.text}
    read={beat.read} speed={speed} auto={auto} onEnd={onEnd}/>;
}


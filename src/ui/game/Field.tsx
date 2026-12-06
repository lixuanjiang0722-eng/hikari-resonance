import { useRef, useEffect, useState, type ReactNode } from "react";
import type { CurrentGame, ActionOffer } from "../../data/gameSaves";
import { CampusAdventure } from "../pages/CampusAdventure";
import { campusScenes } from "../pages/campusScenes";
import { DormAdventure, isDormLocation } from "../pages/DormAdventure";
import "./stage.css";
import type { CampusDeskKind } from "../pages/CampusDesk";
import { formatTimestamp } from "../formatters/dateTime";

export interface FieldProps {
  game: CurrentGame;
  busy: boolean;
  menu: boolean;
  onAction(offer: ActionOffer): void;
  openMenu(): void;
  resume(): void;
  title(): void;
  saved: boolean;
  settings: ReactNode;
  save(): void;
}

export function Field(props: FieldProps) {
  const {game, busy, menu, onAction} = props;
  const {state} = game;
  const id = state.locationId;
  const scene = campusScenes[id];
  const last = useRef<string | undefined>(undefined);
  const [desk,setDesk] = useState<CampusDeskKind>();
  const [guide,setGuide] = useState(true);
  const [talk,setTalk] = useState(false);
  useEffect(() => {last.current = id;}, [id]);
  return <>
    <div className="hr-stage" inert={menu} data-location={id} onMouseDown={e => {
      if (e.target instanceof Element && !e.target.closest("button,input,select")) {
        e.currentTarget.querySelector<HTMLElement>(".campus-board,.dorm-board")?.focus();
      }
    }}>
      {scene && <CampusAdventure key={id} game={game} scene={scene} from={last.current} busy={busy || menu}
        onAction={onAction} guideEnabled={guide} onGuideChange={setGuide} desk={desk} onDeskChange={setDesk}/>}
      {isDormLocation(id) && <DormAdventure key={id} location={id} from={last.current} game={game}
        busy={busy || menu} onAction={onAction} onConversationChange={setTalk}/>}
      {!desk && !talk && <>
        {(game.pending || guide && game.openingGoal) && <div className="hr-objective">
          <small>✦　{game.pending ? "待决定" : "当前目标"}</small>
          {game.pending?.label ?? (game.openingGoal === "register" ? "办理新生报到" : "办理宿舍入住")}
        </div>}
        <div className="hr-hud">{formatTimestamp(state.worldTime,state.timezone,"24h","compact")}　│　{state.weather === "cloudy" ? "多云" : state.weather}　│　{state.locationName}</div>
        <button className="hr-open" onClick={props.openMenu} disabled={busy}>Esc　菜单</button>
      </>}
    </div>
    {menu && <section data-page className="hr-pane hr-pause">
      <button onClick={props.resume}>返回游戏</button>
      <button onClick={() => setGuide(!guide)}>目标追踪　{guide ? "开" : "关"}</button>
      <button disabled={busy} onClick={props.save}>{props.saved ? "已保存" : "保存游戏"}</button>
      {props.settings}
      <button disabled={busy} onClick={props.title}>返回标题</button>
    </section>}
  </>;
}

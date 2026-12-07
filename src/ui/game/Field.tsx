import { useRef, useEffect, useState, type ReactNode } from "react";
import type { CurrentGame, ActionOffer } from "../../data/gameSaves";
import { CampusAdventure } from "../pages/CampusAdventure";
import { campusScenes } from "../pages/campusScenes";
import { DormAdventure, isDormLocation } from "../pages/DormAdventure";
import "./stage.css";
import { GameMenu } from "./GameMenu";
import type { CampusDeskKind } from "../pages/CampusDesk";
import { formatTimestamp } from "../formatters/dateTime";

export interface FieldProps {
  game: CurrentGame;
  refreshGame(): Promise<void>;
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
  const [guide,setGuide] = useState(() => localStorage.getItem("hr.guide") !== "off");
  const [marker,mark] = useState<string>();
  const route = game.routes.find(option => option.destinationId === marker);
  const next = game.offers.find(o => o.id === route?.firstOfferId);
  const [talk,setTalk] = useState(false);
  useEffect(() => {last.current = id;}, [id]);
  return <>
    <div className="hr-stage" inert={menu} data-location={id} onMouseDown={e => {
      if (e.target instanceof Element && !e.target.closest("button,input,select,textarea,.dorm-encounter")) {
        e.currentTarget.querySelector<HTMLElement>(".campus-board,.dorm-board")?.focus();
      }
    }}>
      {scene && <CampusAdventure rememberPose key={id} game={game} scene={scene} waypointId={marker} from={last.current} busy={busy || menu}
        onAction={onAction} guideEnabled={guide} onGuideChange={setGuide} desk={desk} onDeskChange={setDesk}/>}
      {isDormLocation(id) && <DormAdventure key={id} location={id} from={last.current} game={game}
        busy={busy || menu} onAction={onAction} refreshGame={props.refreshGame} onConversationChange={setTalk}/>}
      {!desk && !talk && <>
        {(game.pending || marker || guide && game.openingGoal) && <div className="hr-objective">
          <small>✦　{game.pending ? "待决定" : "当前目标"}</small>
          {game.pending?.label ?? (marker ? marker === id ? "已到达标记地点" : next?.label ?? "当前路线不可用" : game.openingGoal === "register" ? "办理新生报到" : "办理宿舍入住")}
        </div>}
        <div className="hr-hud">{formatTimestamp(state.worldTime,state.timezone,"24h","compact")}　│　{state.weather === "cloudy" ? "多云" : state.weather}　│　{state.locationName}</div>
        <button className="hr-open" onClick={props.openMenu} disabled={busy}>Esc　菜单</button>
      </>}
    </div>
    {menu && <GameMenu {...props} marker={marker} mark={target=>{mark(target); props.resume();}} guide={guide}
      toggle={()=>{localStorage.setItem("hr.guide",guide?"off":"on"); setGuide(!guide);}}/>}
  </>;
}

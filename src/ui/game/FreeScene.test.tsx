import {fireEvent,render,screen,waitFor} from "@testing-library/react";
import {it,expect,vi,afterEach} from "vitest";
import {gameSaves,type CurrentGame,type Conversation} from "../../data/gameSaves";
import {FreeScene} from "./FreeScene";
import {SceneStage} from "./SceneStage";
import {useMapPose} from "./useMapPose";
import {renderHook,act} from "@testing-library/react";

vi.mock("../../data/gameSaves",()=>({gameSaves:{interact:vi.fn()}}));
const game={id:"demo",revision:9,characterName:"白川光",state:{timezone:"Asia/Shanghai",locationId:"campus_room207",worldTime:"2025-09-05T10:05:00+08:00"}} as CurrentGame;
const social:Conversation={sharedGames:0,present:true,activity:"整理行李",available:true,invitation:false,history:[]};
const props={actor:"月岛栞奈",portrait:"portrait.png",game,social,onRefresh:vi.fn(),onClose:vi.fn()};
afterEach(()=>{vi.clearAllMocks();localStorage.clear();});
it("isolates composition and shift-enter, retains failed text and reuses one request id",async()=>{
  const api=vi.mocked(gameSaves.interact).mockRejectedValueOnce("未结算").mockResolvedValueOnce(undefined);
  const outer=vi.fn();
  render(<main onKeyDown={outer}><FreeScene {...props}/></main>);
  const input=screen.getByRole("textbox");
  fireEvent.change(input,{target:{value:"话题一"}});
  for(const extra of [{isComposing:true},{repeat:true},{shiftKey:true},{keyCode:229}])fireEvent.keyDown(input,{key:"Enter",...extra});
  expect(api).not.toHaveBeenCalled();
  fireEvent.keyDown(input,{key:"Enter"});
  fireEvent.keyDown(input,{key:"Enter"});
  expect(await screen.findByRole("alert")).toHaveTextContent("未结算");
  expect(input).toHaveValue("话题一");
  expect(props.onRefresh).not.toHaveBeenCalled();
  expect(api).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByText("发送"));
  await waitFor(()=>expect(input).toHaveValue(""));
  expect(api.mock.calls[0]).toEqual(["demo",expect.any(String),9,"talk","话题一"]);
  expect(api.mock.calls[1]).toEqual(api.mock.calls[0]);
  expect(outer).not.toHaveBeenCalled();
  expect(props.onRefresh).toHaveBeenCalledOnce();
});
it("replays committed speakers without an action or extra turn",()=>{
  render(<FreeScene {...props} social={{...social,history:[{at:game.state.worldTime,player:"问",reply:"答",mode:"talk",intent:"talk",elapsedMs:5,tokens:null,model:"test"}]}}/>);
  for(const name of ["对话历史","回放对话","下一句","结束回放","继续"])fireEvent.click(screen.getByText(name));
  expect(gameSaves.interact).not.toHaveBeenCalled();
  expect(screen.getByRole("textbox")).toHaveFocus();
});
it("layers distinct actors, resolves expression and hides portraits for a CG",()=>{
  const actors=[{id:"a",portrait:"a.png",at:"left" as const,expression:"happy",expressions:{happy:"a2.png"}},
    {id:"b",portrait:"b.png",at:"right" as const}];
  const {container,rerender}=render(<SceneStage actors={actors}>line</SceneStage>);
  expect(container.querySelector("[data-at=left]")).toHaveAttribute("src","a2.png");
  expect(container.querySelectorAll("img")).toHaveLength(2);
  rerender(<SceneStage actors={actors} cg="cg.png">line</SceneStage>);
  expect(container.querySelector("img")).toBeNull();
});
it("restores exact walkable pose only for the same save and revision",()=>{
  const usePose=(g:CurrentGame)=>useMapPose(g,true,undefined,{x:1,y:1},"down",p=>p.x<5);
  const first=renderHook(()=>usePose(game));
  act(()=>{first.result.current.setPosition({x:2,y:3});first.result.current.setFacing("left");});
  first.unmount();
  expect(renderHook(()=>usePose({...game,id:"other"})).result.current.position.x).toBe(1);
  const next=renderHook(()=>usePose(game));
  expect(next.result.current.position).toEqual({x:2,y:3});
  expect(next.result.current.facing).toBe("left");
  expect(renderHook(()=>usePose({...game,revision:10})).result.current.position.x).toBe(1);
});

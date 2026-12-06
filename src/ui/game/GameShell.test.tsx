import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { it, expect, vi } from "vitest";
import { gameSaves, type SaveOverview } from "../../data/gameSaves";
import { GameShell } from "./GameShell";

vi.mock("../../data/gameSaves", () => ({gameSaves:{
  list:vi.fn(), create:vi.fn(), load:vi.fn(), perform:vi.fn(), save:vi.fn()
}}));
const worldTime = "2025-09-05T09:00:00+08:00", timezone = "Asia/Shanghai";
const slot = {id:"one", name:"秋日", compatible:true, version:3, createdAt:worldTime, savedAt:worldTime,
  worldTime, timezone, locationId:"campus_gate", locationName:"学院正门"};
const data: SaveOverview = {slots:[slot],active:{
  id:"one", revision:0, characterName:"白川光", age:18, birthDate:"2007-07-22", systemTime:"2026-12-06T10:00:00Z",
  state:{worldTime,timezone,locationId:"campus_gate",locationName:"学院正门",weather:"cloudy",
    dormId:"campus_room207",awakening:"not_awakened",walletMinor:240000,currency:"SGY"},
  items:[{id:"item_phone",name:"手机",quantity:1}], todos:["新生报到"], openingGoal:"register",
  openingProgress:{registered:false,housed:false}, kannaMeeting:null, academicPlan:null, routes:[], offers:[], pending:null, events:[]
}};
const button = (name:string) => screen.getByRole("button",{name});
it("starts at title and creates only on explicit confirmation",async()=>{
  const user=userEvent.setup();
  vi.mocked(gameSaves.list).mockResolvedValueOnce({slots:[], active:null}).mockResolvedValue(data);
  render(<GameShell/>);
  expect(await screen.findByRole("button",{name:"继续游戏"})).toBeDisabled();
  expect(button("新游戏")).toHaveFocus();
  await user.keyboard("{Enter}");
  await user.type(screen.getByLabelText("存档名称"),"秋日{Enter}");
  expect(gameSaves.create).toHaveBeenCalledTimes(1);
  expect(await screen.findByLabelText(/校园步行地图/)).toHaveFocus();
});
it("loads by id, isolates Esc, preserves map position and checkpoints the active slot",async()=>{
  const user=userEvent.setup();
  vi.mocked(gameSaves.list).mockResolvedValue(data);
  render(<GameShell/>);
  await user.click(await screen.findByRole("button",{name:"读取存档"}));
  await user.click(screen.getByRole("button",{name:/秋日.*学院正门/}));
  expect(gameSaves.load).toHaveBeenCalledWith("one");
  const map=await screen.findByLabelText(/校园步行地图/);
  await user.keyboard("d");
  const pos=map.dataset.position;
  await user.keyboard("{Escape}a");
  expect(map.closest("[inert]")).toBeTruthy();
  expect(screen.getByText(/管弦系法国圆号专业/)).toBeVisible();
  await user.keyboard("e");
  expect(screen.getByText(/手机 × 1/)).toBeVisible();
  await user.click(button("人物关系"));
  expect(screen.queryByText(/栞奈/)).toBeNull();
  await user.click(button("日历与课程表"));
  expect(screen.getByText(/暂无课程安排/)).toBeVisible();
  await user.click(button("任务"));
  await user.click(screen.getByRole("button",{name:/目标追踪/}));
  await user.click(button("保存游戏"));
  await waitFor(()=>expect(gameSaves.save).toHaveBeenCalledWith("one"));
  await user.keyboard("{Escape}");
  expect(map).toHaveFocus();
  expect(map.dataset.position).toBe(pos);
  expect(gameSaves.perform).not.toHaveBeenCalled();
});

it("marks the active slot and keeps conflicting versions unavailable",async()=>{
  const user=userEvent.setup();
  vi.mocked(gameSaves.list).mockResolvedValue({...data,slots:[slot,{...slot,id:"two",compatible:false}]});
  render(<GameShell/>);
  await user.click(await screen.findByRole("button",{name:"读取存档"}));
  expect(screen.getByRole("button",{name:/秋日.*当前.*学院正门/})).toBeEnabled();
  expect(screen.getByRole("button",{name:/当前版本无法载入/})).toBeDisabled();
});

it("refreshes after a committed create without creating twice",async()=>{
  const user=userEvent.setup();
  vi.mocked(gameSaves.create).mockClear();
  vi.mocked(gameSaves.list).mockResolvedValueOnce({slots:[],active:null})
    .mockRejectedValueOnce(new Error("unavailable")).mockResolvedValue(data);
  render(<GameShell/>);
  await user.click(await screen.findByRole("button",{name:"新游戏"}));
  await user.type(screen.getByLabelText("存档名称"),"秋日{Enter}");
  const refresh=await screen.findByRole("button",{name:"重新读取"});
  expect(refresh).toHaveFocus();
  await user.click(refresh);
  expect(await screen.findByRole("button",{name:"继续游戏"})).toBeEnabled();
  expect(gameSaves.create).toHaveBeenCalledTimes(1);
});

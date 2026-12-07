import {useEffect, useState} from "react";
import type {Facing} from "../pages/HikariSprite";
import type {CurrentGame} from "../../data/gameSaves";

type Point = {x:number;y:number};
interface Pose {point:Point; facing:Facing; location:string; revision:number}

// The in-cell pose is a local presentation hint, never an authority on location or travel.
export function useMapPose(game:CurrentGame, enabled:boolean, from:string|undefined, spawn:Point,
  face:Facing, walkable:(p:Point)=>boolean) {
  const key="hr.pose.v1."+game.id;
  const location=game.state.locationId;
  const [initial]=useState(()=>{
    if (enabled && !from) {
      try {
        const p:Pose=JSON.parse(localStorage.getItem(key)??"null");
        if (p?.location===location && p.revision===game.revision && p.point &&
          Number.isInteger(p.point.x) && Number.isInteger(p.point.y) &&
          ["up","down","left","right"].includes(p.facing) && walkable(p.point)) return p;
      } catch { /* Invalid or unavailable cache uses the authored spawn. */ }
    }
    return {point:spawn,facing:face};
  });
  const [position,setPosition]=useState(initial.point);
  const [facing,setFacing]=useState(initial.facing);
  useEffect(()=>{
    if(!enabled)return;
    try {localStorage.setItem(key,JSON.stringify({point:position,facing,location,revision:game.revision}));}
    catch { /* SQLite remains authoritative if WebView storage is unavailable. */ }
  },[enabled,key,position,facing,location,game.revision]);
  return {position,setPosition,facing,setFacing};
}


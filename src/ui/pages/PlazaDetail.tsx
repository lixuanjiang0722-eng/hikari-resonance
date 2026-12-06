import { useLayoutEffect, useRef } from "react";
import type { CampusScene } from "./campusScenes";

const size = 48;
const illustrated = new Set(["planter","terracePlanter","fountain","gate","entrance"]);

// Deterministic material detail. Coordinates stay in the existing collision grid.
export function PlazaDetail({scene}: {scene:CampusScene}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const columns=scene.rows[0].length, rows=scene.rows.length;
  useLayoutEffect(()=>{
    const ctx=canvas.current?.getContext("2d");
    if (!ctx) return;
    let seed=417;
    const random=()=> (seed=seed*16807%2147483647)/2147483647;
    const rect=(color:string,x:number,y:number,w:number,h:number)=>{
      ctx.fillStyle=color;
      ctx.fillRect(Math.floor(x),Math.floor(y),w,h);
    };
    scene.rows.forEach((row,j)=>Array.from(row).forEach((tile,i)=>{
      const x=i*size,y=j*size;
      const foliage=tile==="Y" || tile==="#";
      if (foliage) {
        rect(tile==="#"?"#405848":"#849756",x,y,size,size);
        for(let n=0;n<145;n++){
          const u=x+random()*46,v=y+random()*46;
          rect(random()<.6?"#243a352e":"#f9e08238",u,v,2,2);
          if(n%23===0 && tile==="Y"){
            rect("#62703f",u,v,1,3);
            rect(n%2?"#fee0b8":"#f49d9c",u,v,2,1);
          }
        }
        if(tile==="#") {
          for(let n=0;n<42;n++){
            const u=x+random()*42,v=y+random()*44;
            rect("#203949",u,v,7,5);
            rect("#346055",u,v-2,6,5);
            rect(random()>.5?"#658355":"#879152",u,v-2,4,2);
          }
        }
      } else if (".@FgIRTPSEKC".includes(tile)) {
        rect("#a98480",x,y,size,size);
        for(let b=0;b<2;b++) for(let a=0;a<2;a++){
          const l=x+24*a, t=y+24*b;
          rect("#efc8ac",l,t,23,23);
          rect(["#dcb39e","#d2a99a","#dfbaa1","#d5ae9c"][Math.floor(random()*4)],l+1,t+1,22,22);
          for(let n=0;n<24;n++) rect(random()>.5?"#ffedd329":"#774a5620",l+1+random()*20,t+1+random()*21,2,1);
          if (random()>.8) rect("#ffe5d5",l+random()*20,t+random()*20,2,1);
        }
      }
    }));
    // Leave the original pavilion, bench and sign readable above the paving.
    for (const o of scene.scenery??[]) {
      if(!illustrated.has(o.art)) ctx.clearRect?.(Math.round(o.x*size),Math.round(o.y*size),Math.round(o.columns*size),Math.round(o.rows*size));
    }
    // Dappled shade cast in the same direction across tile seams.
    for(let i=0;i<columns*size;i+=3) for(let j=0;j<rows*size;j+=3){
      const d=Math.sin((i+j*.4)/48)+Math.cos((j-i*.45)/37)+.48*Math.sin(i/13+j/9);
      if(d+random()*.8>1.55) rect("#43376130",i,j,3,3);
      else if(d< -1.2) rect("#ffdf9d39",i,j,3,3);
    }
  },[scene,columns,rows]);
  return <>
    <canvas className="hr-paving" aria-hidden="true" ref={canvas} width={columns*size} height={rows*size}/>
    {scene.scenery?.filter(o=>illustrated.has(o.art)).map(o=><span aria-hidden="true" key={o.x+":"+o.y}
      className={"campus-scenery campus-scenery--"+o.art} style={{
        left:100*o.x/columns+"%",top:100*o.y/rows+"%",width:100*o.columns/columns+"%",height:100*o.rows/rows+"%"
      }}/>)}
  </>;
}

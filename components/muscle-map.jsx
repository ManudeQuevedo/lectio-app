"use client";
import {useEffect,useRef,useState} from "react";
import {RotateCcw,RotateCw} from "lucide-react";
import {MUSCLES} from "@/lib/muscles";
const shape=(group,x,y,z,rx,ry,rz,tilt=0)=>({group,x,y,z,rx,ry,rz,tilt});
const bilateral=(g,x,y,z,rx,ry,rz,tilt=0)=>[shape(g,x,y,z,rx,ry,rz,tilt),shape(g,-x,y,z,rx,ry,rz,-tilt)];
// Original low-poly anatomical illustration: front/back muscles have separate
// 3D surfaces. It is schematic, not a medical-grade anatomical scan.
const parts=[
 shape(null,0,3.0,0,.43,.55,.39),shape(null,0,2.42,0,.28,.27,.26),
 shape(null,0,1.62,0,.88,1.05,.43),shape(null,0,.62,0,.61,.63,.36),
 shape(null,0,-.12,0,.68,.45,.4),
 ...bilateral(null,1.0,1.42,0,.27,.67,.26,.15),...bilateral(null,1.24,.50,0,.19,.62,.20,.14),...bilateral(null,1.30,-.05,.02,.16,.30,.12),
 ...bilateral(null,.42,-.96,0,.36,.96,.32,-.06),...bilateral(null,.47,-2.25,0,.24,.72,.23,.025),...bilateral(null,.47,-2.98,.13,.27,.18,.40),
 ...bilateral("chest",.41,1.91,.32,.44,.40,.21,-.09),
 ...bilateral("shoulders",.88,2.00,.01,.35,.39,.34,.22),
 ...bilateral("arms",1.06,1.39,.18,.25,.46,.19,.17),...bilateral("arms",1.06,1.39,-.18,.23,.47,.19,.17),
 ...bilateral("arms",1.25,.64,.06,.18,.44,.22,.12),
 ...bilateral("core",.20,1.17,.35,.20,.52,.14),...bilateral("core",.43,.83,.22,.22,.45,.16,.15),
 ...bilateral("back",.42,1.68,-.32,.40,.70,.20,-.20),...bilateral("back",.26,2.19,-.28,.28,.31,.17),
 ...bilateral("glutes",.35,-.12,-.32,.38,.41,.27,-.09),
 ...bilateral("thighs",.43,-.91,.25,.31,.80,.19,-.06),...bilateral("thighs",.43,-.91,-.25,.30,.79,.19,-.06),
 ...bilateral("calves",.47,-2.10,-.17,.23,.56,.22,.03)
];
function vertex(p,u,v){
 const px=p.rx*Math.sin(u)*Math.cos(v),py=p.ry*Math.cos(u),pz=p.rz*Math.sin(u)*Math.sin(v);
 return [p.x+px*Math.cos(p.tilt)-py*Math.sin(p.tilt),p.y+px*Math.sin(p.tilt)+py*Math.cos(p.tilt),p.z+pz];
}
const mesh=parts.flatMap(p=>Array.from({length:10},(_,i)=>Array.from({length:16},(_,j)=>{
 const u=i*Math.PI/10,v=j*Math.PI/8,du=Math.PI/10,dv=Math.PI/8;
 return {p,vertices:[vertex(p,u,v),vertex(p,u+du,v),vertex(p,u+du,v+dv),vertex(p,u,v+dv)]}
})).flat());
function project(x,y,z,a){const c=Math.cos(a),s=Math.sin(a);return [220+(x*c-z*s)*57,207-y*57,x*s+z*c]}
function inside(x,y,p){let yes=false;for(let i=0,j=p.length-1;i<p.length;j=i++){if((p[i][1]>y)!==(p[j][1]>y)&&x<(p[j][0]-p[i][0])*(y-p[i][1])/(p[j][1]-p[i][1])+p[i][0])yes=!yes}return yes}
export default function MuscleMap({group,onGroup,language}){
 const es=language==="es",canvas=useRef(null),faces=useRef([]),drag=useRef(null),[angle,setAngle]=useState(0),[dark,setDark]=useState(false);
 useEffect(()=>{const root=document.documentElement;const sync=()=>setDark(root.dataset.theme==="dark");sync();const o=new MutationObserver(sync);o.observe(root,{attributes:true,attributeFilter:["data-theme"]});return()=>o.disconnect()},[]);
 useEffect(()=>{
  const ctx=canvas.current?.getContext("2d");if(!ctx)return;let raf=requestAnimationFrame(()=>{
   ctx.clearRect(0,0,440,410);const a=angle*Math.PI/180;
   const projected=mesh.map(({p,vertices})=>{const pts=vertices.map(v=>project(...v,a));return {p,pts,depth:pts.reduce((n,v)=>n+v[2],0)/4}}).sort((a,b)=>a.depth-b.depth);
   for(const f of projected){const {p,pts,depth}=f;const [, ,cz]=project(p.x,p.y,p.z,a);const shade=Math.max(0,Math.min(1,.45+(depth-cz)*1.15));const base=p.group===group?[58,157,140]:p.group?[151,102,95]:dark?[76,91,96]:[186,202,199];const rgb=base.map(n=>Math.round(n*(.70+.35*shade)+(dark?0:10)*shade));
    ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle="rgb("+rgb.join(",")+")";ctx.fill();ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=.65;ctx.stroke();
   }faces.current=projected;
  });return()=>cancelAnimationFrame(raf)
 },[angle,group,dark]);
 function pick(e){const c=canvas.current,r=c.getBoundingClientRect(),x=(e.clientX-r.left)*440/r.width,y=(e.clientY-r.top)*410/r.height;for(let i=faces.current.length-1;i>=0;i--){const f=faces.current[i];if(inside(x,y,f.pts)){if(f.p.group)onGroup(f.p.group);return}}}
 return <div className="muscle-map"><canvas ref={canvas} width={440} height={410} role="img" aria-label={es?"Modelo muscular tridimensional esquemático, selecciona una zona mediante los controles.":"Schematic three-dimensional muscle model, select a region using the controls."} onPointerDown={e=>{drag.current={x:e.clientX,angle,moved:false};e.currentTarget.setPointerCapture(e.pointerId)}} onPointerMove={e=>{if(!drag.current)return;const delta=e.clientX-drag.current.x;if(Math.abs(delta)>5)drag.current.moved=true;if(drag.current.moved)setAngle((drag.current.angle+delta*1.2+3600)%360)}} onPointerUp={e=>{if(drag.current&&!drag.current.moved)pick(e);drag.current=null}} onPointerCancel={()=>drag.current=null}/>
 <div className="muscle-rotation"><button type="button" aria-label={es?"Girar a la izquierda":"Rotate left"} onClick={()=>setAngle(a=>(a+330)%360)}><RotateCcw size={17}/></button><input type="range" min="0" max="360" value={angle} onChange={e=>setAngle(Number(e.target.value))} aria-label={es?"Rotación del cuerpo":"Body rotation"}/><button type="button" aria-label={es?"Girar a la derecha":"Rotate right"} onClick={()=>setAngle(a=>(a+30)%360)}><RotateCw size={17}/></button></div>
 <div className="muscle-views"><button type="button" onClick={()=>setAngle(0)}>{es?"Frente":"Front"}</button><button type="button" onClick={()=>setAngle(180)}>{es?"Espalda":"Back"}</button></div>
 <div className="muscle-groups">{Object.entries(MUSCLES).map(([id,m])=><button key={id} type="button" aria-pressed={group===id} onClick={()=>{onGroup(id);if(["back","glutes","calves"].includes(id))setAngle(180);else setAngle(0)}}>{m.name[es?1:0]}</button>)}</div></div>
}

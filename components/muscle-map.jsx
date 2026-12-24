"use client";
import {useEffect,useRef,useState} from "react";
import {RotateCcw,RotateCw} from "@/components/icons";
import {MUSCLES} from "@/lib/muscles";
const shape=(group,x,y,z,rx,ry,rz,tilt=0)=>({group,x,y,z,rx,ry,rz,tilt});
const bilateral=(g,x,y,z,rx,ry,rz,tilt=0)=>[shape(g,x,y,z,rx,ry,rz,tilt),shape(g,-x,y,z,rx,ry,rz,-tilt)];
// Original low-poly anatomical illustration: front/back muscles have separate
// 3D surfaces. It is schematic, not a medical-grade anatomical scan.
const parts=[
 shape(null,0,3.0,0,.36,.53,.33),shape(null,0,2.42,0,.28,.27,.26),
 shape(null,0,1.70,0,.80,.87,.37),shape(null,0,.73,0,.59,.78,.34),
 shape(null,0,-.12,0,.68,.45,.4),
 ...bilateral(null,1.0,1.42,0,.27,.67,.26,.15),...bilateral(null,1.24,.50,0,.19,.62,.20,.14),...bilateral(null,1.30,-.05,.02,.16,.30,.12),
 ...bilateral(null,.42,-.96,0,.36,.96,.32,-.06),...bilateral(null,.47,-2.25,0,.24,.72,.23,.025),...bilateral(null,.47,-2.98,.13,.27,.18,.40),
 ...bilateral("chest",.39,1.91,.32,.42,.28,.17,-.13),
 ...bilateral("shoulders",.88,2.00,.01,.35,.39,.34,.22),
 ...bilateral("arms",1.06,1.39,.18,.25,.46,.19,.17),...bilateral("arms",1.06,1.39,-.18,.23,.47,.19,.17),
 ...bilateral("arms",1.25,.64,.06,.18,.44,.22,.12),
 ...bilateral("core",.16,1.40,.34,.16,.22,.12),...bilateral("core",.16,1.06,.34,.15,.21,.12),...bilateral("core",.16,.71,.32,.14,.21,.10),...bilateral("core",.43,.83,.22,.22,.45,.16,.15),
 ...bilateral("back",.42,1.68,-.32,.40,.70,.20,-.20),...bilateral("back",.26,2.19,-.28,.28,.31,.17),
 ...bilateral("glutes",.35,-.12,-.32,.38,.41,.27,-.09),
 ...bilateral("thighs",.33,-.88,.24,.18,.75,.18,-.06),...bilateral("thighs",.53,-.84,.22,.18,.74,.17,.06),...bilateral("thighs",.43,-.91,-.25,.30,.79,.19,-.06),
 ...bilateral("calves",.47,-2.10,-.17,.23,.56,.22,.03)
];
function vertex(p,u,v){
 const px=p.rx*Math.sin(u)*Math.cos(v),py=p.ry*Math.cos(u),pz=p.rz*Math.sin(u)*Math.sin(v);
 return [p.x+px*Math.cos(p.tilt)-py*Math.sin(p.tilt),p.y+px*Math.sin(p.tilt)+py*Math.cos(p.tilt),p.z+pz];
}
const mesh=parts.flatMap(p=>Array.from({length:12},(_,i)=>Array.from({length:20},(_,j)=>{
 const u=i*Math.PI/12,v=j*Math.PI/10,du=Math.PI/12,dv=Math.PI/10;
 return {p,vertices:[vertex(p,u,v),vertex(p,u+du,v),vertex(p,u+du,v+dv),vertex(p,u,v+dv)]}
})).flat());
const DETAIL={
 chest:[0,0,1.88,108],shoulders:[0,0,1.95,88],arms:[0,1.05,1.12,114],core:[0,0,1.05,112],
 back:[180,0,1.65,92],glutes:[180,0,-.15,121],thighs:[0,0,-.92,99],calves:[180,0,-2.12,116]
};
const FRAME={w:440,h:450,x:220,y:225,scale:60};
function project(x,y,z,a,frame){
 const c=Math.cos(a),s=Math.sin(a);return [frame.x+(x*c-z*s)*frame.scale,frame.y-y*frame.scale,x*s+z*c]
}
function renderBlueprint(ctx,angle,group,frame,detail=false){
 const {w,h}=frame,a=angle*Math.PI/180;
 ctx.clearRect(0,0,w,h);
 const gradient=ctx.createLinearGradient(0,0,w,h);gradient.addColorStop(0,"#183d50");gradient.addColorStop(1,"#0c2537");ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h);
 ctx.lineWidth=.5;ctx.strokeStyle="#9bd6ea17";
 for(let x=0;x<w;x+=20){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke()}
 for(let y=0;y<h;y+=20){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke()}
 ctx.strokeStyle="#a1d8e53d";ctx.lineWidth=1;ctx.strokeRect(11.5,11.5,w-23,h-23);
 ctx.setLineDash([4,5]);ctx.beginPath();ctx.moveTo(frame.x,12);ctx.lineTo(frame.x,h-12);ctx.stroke();ctx.setLineDash([]);
 const projected=mesh.map(({p,vertices})=>{const pts=vertices.map(v=>project(...v,a,frame));return {p,pts,depth:pts.reduce((n,v)=>n+v[2],0)/4}}).sort((a,b)=>a.depth-b.depth);
 for(const {p,pts,depth} of projected){
  const [, ,cz]=project(p.x,p.y,p.z,a,frame),shade=Math.max(0,Math.min(1,.5+(depth-cz)*1.1)),selected=p.group===group;
  const base=selected?[24,113,111]:p.group?[24,61,80]:[20,47,66];
  const rgb=base.map((n,i)=>Math.round(n+(selected?[40,55,45][i]:[12,20,27][i])*shade));
  ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle="rgb("+rgb.join(",")+")";ctx.fill();
  ctx.lineWidth=selected ? .65 : .45;ctx.strokeStyle=selected?"#b1f2dcad":p.group?"#7ebbd173":"#669bb158";ctx.stroke();
 }
 if(!detail){
  ctx.strokeStyle="#9bd6ea70";ctx.fillStyle="#a9cfde";ctx.font="10px monospace";
  for(let y=38;y<h-25;y+=30){ctx.beginPath();ctx.moveTo(18,y);ctx.lineTo(25,y);ctx.stroke();if((y-38)%60===0)ctx.fillText(String(Math.round((h-y)/4)).padStart(2,"0"),30,y+3)}
  ctx.fillStyle="#b4dbe6";ctx.fillText(String(Math.round(angle)%360).padStart(3,"0")+"°",w-52,h-24);
  ctx.strokeStyle="#b1f2dc80";ctx.beginPath();ctx.ellipse(w/2,h-24,53,7,0,0,Math.PI*2);ctx.stroke();
 }
 return projected;
}
export function MuscleDetail({group,language}){
 const canvas=useRef(null),es=language==="es",m=MUSCLES[group];
 useEffect(()=>{const c=canvas.current,ctx=c?.getContext("2d");if(!ctx||!DETAIL[group])return;const [angle,x,y,scale]=DETAIL[group];ctx.setTransform(2,0,0,2,0,0);
 renderBlueprint(ctx,angle,group,{w:360,h:220,x:180-x*scale,y:110+y*scale,scale},true);
 },[group]);
 return <figure className="muscle-detail-figure" ><canvas ref={canvas} width={720} height={440} role="img" aria-label={(es?"Ilustración esquemática ampliada de ":"Enlarged schematic illustration of ")+m.anatomy[es?1:0]}/><figcaption><span>{es?"Vista ampliada":"Magnified view"}</span><span>{DETAIL[group][0]===180?(es?"Posterior":"Posterior"):(es?"Anterior":"Anterior")}</span></figcaption></figure>
}
function inside(x,y,p){let yes=false;for(let i=0,j=p.length-1;i<p.length;j=i++){if((p[i][1]>y)!==(p[j][1]>y)&&x<(p[j][0]-p[i][0])*(y-p[i][1])/(p[j][1]-p[i][1])+p[i][0])yes=!yes}return yes}
export default function MuscleMap({group,onGroup,language}){
 const es=language==="es",canvas=useRef(null),faces=useRef([]),drag=useRef(null),[angle,setAngle]=useState(0);
 useEffect(()=>{
  const ctx=canvas.current?.getContext("2d");if(!ctx)return;const raf=requestAnimationFrame(()=>{
   ctx.setTransform(2,0,0,2,0,0);faces.current=renderBlueprint(ctx,angle,group,FRAME);
  });return()=>cancelAnimationFrame(raf)
 },[angle,group]);
 function pick(e){const c=canvas.current,r=c.getBoundingClientRect(),scale=Math.min(r.width/440,r.height/450),x=(e.clientX-r.left-(r.width-440*scale)/2)/scale,y=(e.clientY-r.top-(r.height-450*scale)/2)/scale;for(let i=faces.current.length-1;i>=0;i--){const f=faces.current[i];if(inside(x,y,f.pts)){if(f.p.group)onGroup(f.p.group);return}}}
 return <div className="muscle-map"><div className="muscle-blueprint"><canvas ref={canvas} width={880} height={900} role="img" aria-label={es?"Modelo muscular tridimensional esquemático, selecciona una zona mediante los controles.":"Schematic three-dimensional muscle model, select a region using the controls."} onPointerDown={e=>{drag.current={x:e.clientX,angle,moved:false};e.currentTarget.setPointerCapture(e.pointerId)}} onPointerMove={e=>{if(!drag.current)return;const delta=e.clientX-drag.current.x;if(Math.abs(delta)>5)drag.current.moved=true;if(drag.current.moved)setAngle((drag.current.angle+delta*1.2+3600)%360)}} onPointerUp={e=>{if(drag.current&&!drag.current.moved)pick(e);drag.current=null}} onPointerCancel={()=>drag.current=null}/><div className="blueprint-caption"><span><i/>{es?"Zona seleccionada":"Selected area"}</span><span>{es?"Arrastra para girar":"Drag to rotate"}</span></div></div>
 <div className="muscle-rotation"><button type="button" aria-label={es?"Girar a la izquierda":"Rotate left"} onClick={()=>setAngle(a=>(a+330)%360)}><RotateCcw size={17}/></button><input type="range" min="0" max="360" value={angle} onChange={e=>setAngle(Number(e.target.value))} aria-label={es?"Rotación del cuerpo":"Body rotation"}/><button type="button" aria-label={es?"Girar a la derecha":"Rotate right"} onClick={()=>setAngle(a=>(a+30)%360)}><RotateCw size={17}/></button></div>
 <div className="muscle-views"><button type="button" aria-pressed={angle===0} onClick={()=>setAngle(0)}>{es?"Frente":"Front"}</button><button type="button" aria-pressed={angle===180} onClick={()=>setAngle(180)}>{es?"Espalda":"Back"}</button></div>
 <div className="muscle-groups">{Object.entries(MUSCLES).map(([id,m])=><button key={id} type="button" aria-pressed={group===id} onClick={()=>{onGroup(id);if(["back","glutes","calves"].includes(id))setAngle(180);else setAngle(0)}}>{m.name[es?1:0]}</button>)}</div></div>
}

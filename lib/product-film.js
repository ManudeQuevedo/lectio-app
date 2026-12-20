// A deterministic vector-style film, authored at 1920×1080 and scalable to native UHD.
import {FILM_SECONDS,FILM_BPM} from "./film-audio.js";
export {FILM_SECONDS,FILM_BPM};
const SCENE_SECONDS=5;
export const SCENES=[
 {section:["Today","Hoy"],headline:["Give today\na direction.","Dale sentido\na tu día."],benefit:["One clear focus reduces the friction of getting started.","Una prioridad clara facilita dar el primer paso."],accent:"#208a75",cards:[["What matters most today?","¿Qué importa más hoy?"],["One small action","Una pequeña acción"],["Read 2 pages","Leer 2 páginas"],["Today's practice","Práctica de hoy"]]},
 {section:["Commitments","Compromisos"],headline:["Small steps.\nReal momentum.","Pequeños pasos.\nImpulso real."],benefit:["Make habits manageable, track consistency and keep showing up.","Crea hábitos manejables, registra tu constancia y vuelve cada día."],accent:"#268675",cards:[["Practice today","Practicar hoy"],["Read for two minutes","Leer dos minutos"],["Take a mindful pause","Hacer una pausa consciente"],["Spend time without your phone","Dedicar tiempo sin el celular"]]},
 {section:["Knowledge","Conocimiento"],headline:["Turn ideas\ninto action.","Convierte ideas\nen acciones."],benefit:["Read, reflect, and put one useful insight into practice.","Lee, reflexiona y pon en práctica una idea útil."],accent:"#367ea5",cards:[["Continue learning","Sigue aprendiendo"],["Atomic Habits","Atomic Habits"],["James Clear","James Clear"],["What can I apply today?","¿Qué puedo aplicar hoy?"]]},
 {section:["Journal","Diario"],headline:["Notice. Reflect.\nBegin again.","Observa. Reflexiona.\nVuelve a empezar."],benefit:["Practice gratitude, learn from setbacks and return without guilt.","Practica gratitud, aprende de las dificultades y retoma sin culpa."],accent:"#aa7255",cards:[["Gratitude","Gratitud"],["A meaningful conversation","Una conversación significativa"],["A setback","Una dificultad"],["My next small step","Mi siguiente pequeño paso"]]},
 {section:["Live your values","Vive tus valores"],headline:["Be present.\nStay true.","Sé presente.\nSé tú."],benefit:["Practice boundaries and make more room for meaningful relationships.","Practica límites y crea más espacio para relaciones significativas."],accent:"#a36e80",cards:[["The Pause","La pausa"],["Decide without seeking approval","Decide sin buscar aprobación"],["Presence","Presencia"],["Give someone your full attention","Da a alguien toda tu atención"]]},
 {section:["Movement","Movimiento"],headline:["Care for\nyour body.","Cuida\ntu cuerpo."],benefit:["Record movement, explore exercises and keep track of your drinks.","Registra movimiento, explora ejercicios y lleva un registro de tus bebidas."],accent:"#50825b",cards:[["This week","Esta semana"],["Workouts and steps","Ejercicio y pasos"],["Your drinks","Tus bebidas"],["Explore movement","Explora el movimiento"]]},
 {section:["Personal reset","Reinicio personal"],headline:["Choose a\nnew direction.","Elige un\nnuevo rumbo."],benefit:["Create life areas and adapt your next steps to what matters to you.","Crea áreas de vida y adapta tus próximos pasos a lo que te importa."],accent:"#148b82",cards:[["My life areas","Mis áreas de vida"],["My next step","Mi próximo paso"],["Make time for reflection","Dedicar tiempo a reflexionar"],["Pause or adapt","Pausar o adaptar"]]},
 {section:["Growth","Crecimiento"],headline:["See how far\nyou've come.","Observa cuánto\nhas avanzado."],benefit:["Find patterns in your habits, reading, learning and recovery.","Encuentra patrones en tus hábitos, lectura, aprendizaje y recuperación."],accent:"#367ea5",cards:[["Your progress","Tu progreso"],["Weekly activity","Actividad semanal"],["Reading","Lectura"],["Habits","Hábitos"]]}
];
const clamp=(v,min=0,max=1)=>Math.min(max,Math.max(min,v));
const ease=x=>1-Math.pow(1-clamp(x),3);
function box(ctx,x,y,w,h,r,fill,stroke){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1.5;ctx.stroke()}}
function txt(ctx,value,x,y,size,color="#183e45",font="sans-serif",weight=400){ctx.font=weight+" "+size+"px "+font;ctx.fillStyle=color;ctx.fillText(value,x,y)}
function lines(ctx,value,x,y,size,maxWidth,lineHeight,color,font="sans-serif"){ctx.font="400 "+size+"px "+font;ctx.fillStyle=color;let row="";for(const word of value.split(" ")){const next=row?row+" "+word:word;if(ctx.measureText(next).width>maxWidth&&row){ctx.fillText(row,x,y);y+=lineHeight;row=word}else row=next}if(row)ctx.fillText(row,x,y)}
function glow(ctx,x,y,r,c){const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,c);g.addColorStop(1,"#ffffff00");ctx.fillStyle=g;ctx.fillRect(0,0,1920,1080)}
function bars(ctx,x,y,values,accent,progress){values.forEach((v,i)=>{const h=v*progress;box(ctx,x+i*66,y-h,42,h||1,9,accent);})}
export function drawFilm(ctx,time,language="en"){
 const w=ctx.canvas.width,h=ctx.canvas.height,p=((time%FILM_SECONDS)+FILM_SECONDS)%FILM_SECONDS,index=Math.min(SCENES.length-1,Math.floor(p/SCENE_SECONDS)),local=p-index*SCENE_SECONDS,scene=SCENES[index],l=language==="es"?1:0;
 ctx.save();ctx.scale(w/1920,h/1080);
 ctx.fillStyle="#e9f5ee";ctx.fillRect(0,0,1920,1080);
 glow(ctx,230+Math.sin(p*.3)*180,130,1050,"#a8edd7");glow(ctx,1750,120+Math.cos(p*.32)*130,1000,"#9bd6eb");glow(ctx,990,1120,900,"#ffde94");glow(ctx,1920,1050,780,"#efaeaa");
 txt(ctx,"melior",85,104,57,"#183e45","Georgia",700);txt(ctx,l?"EL ARTE DE CONVERTIRTE":"THE ART OF BECOMING",86,147,17,"#365b60","monospace",500);
 const opacity=clamp(local/.45)*clamp((SCENE_SECONDS-local)/.35),progress=ease(local/1.2);
 ctx.globalAlpha=opacity;ctx.save();ctx.translate(0,36*(1-progress));
 txt(ctx,scene.section[l].toUpperCase(),86,328,26,scene.accent,"monospace",600);
 ctx.font="400 81px Georgia";ctx.fillStyle="#183e45";let yy=442;
 for(const line of scene.headline[l].split("\n")){ctx.fillText(line,86,yy,650);yy+=95}
 lines(ctx,scene.benefit[l],88,yy+30,34,600,46,"#30565c");
 ctx.restore();
 // A faithful, illustrative rendering of Melior's dashboard surfaces, not live account data.
 ctx.save();ctx.translate(742+70*(1-progress),190);ctx.shadowColor="#183e4538";ctx.shadowBlur=60;ctx.shadowOffsetY=25;box(ctx,0,0,1100,720,32,"#f9fffee0","#ffffffc0");ctx.shadowBlur=0;ctx.shadowOffsetY=0;
 box(ctx,15,15,205,690,23,"#d2eae4a0");txt(ctx,"melior",40,83,40,"#183e45","Georgia",700);
 const nav=l?["Hoy","Conocimiento","Compromisos","Diario","Movimiento","Reinicio personal","Crecimiento"]:["Today","Knowledge","Commitments","Journal","Movement","Personal reset","Growth"];
 const active=[0,2,1,3,3,4,5,6][index];
 nav.forEach((n,i)=>{if(i===active)box(ctx,29,127+i*61,175,48,11,"#ffffffb5");txt(ctx,n,43,159+i*61,20,i===active?scene.accent:"#42656a","sans-serif",i===active?700:400)});
 txt(ctx,scene.section[l],252,83,46,"#183e45","Georgia");txt(ctx,l?"Vista de ejemplo":"Illustrative demo",252,119,18,"#52777a","monospace");
 const card=(x,y,w,h)=>box(ctx,x,y,w,h,20,"#ffffffbf","#d0e4df");
 if(scene.section[0]==="Growth"){
  card(252,148,816,510);txt(ctx,scene.cards[0][l],279,201,32,"#183e45","Georgia");txt(ctx,scene.cards[1][l],279,249,22,"#42656a");const days=l?["L","M","X","J","V","S","D"]:["M","T","W","T","F","S","S"];for(let g=0;g<4;g++){ctx.strokeStyle="#dce9e5";ctx.beginPath();ctx.moveTo(290,335+g*76);ctx.lineTo(1026,335+g*76);ctx.stroke()}bars(ctx,305,565,[100,185,130,230,165,240,208],scene.accent,progress);bars(ctx,338,565,[55,100,70,130,100,155,180],"#e9b16b",progress);days.forEach((d,i)=>txt(ctx,d,321+i*66,604,19,"#52777a"));txt(ctx,scene.cards[2][l],810,328,20,scene.accent);txt(ctx,scene.cards[3][l],810,365,20,"#926629");
 }else if(scene.section[0]==="Movement"){
  card(252,148,397,235);card(670,148,398,235);
  txt(ctx,scene.cards[0][l],280,200,29,"#183e45","Georgia");txt(ctx,l?"3 sesiones":"3 sessions",280,253,35,scene.accent,"Georgia");txt(ctx,l?"95 minutos":"95 minutes",280,295,21,"#42656a");
  txt(ctx,scene.cards[2][l],697,200,29,"#183e45","Georgia");txt(ctx,"1,250 ml",697,253,35,scene.accent,"Georgia");txt(ctx,l?"Agua registrada":"Water logged",697,295,21,"#42656a");
  card(252,405,816,253);txt(ctx,scene.cards[3][l],280,464,32,"#183e45","Georgia");
  const moves=l?["Pecho","Espalda","Piernas"]:["Chest","Back","Legs"];moves.forEach((name,i)=>{box(ctx,280+i*252,501,231,59,12,i===1?"#cce9dd":"#e7f1ed");txt(ctx,name,300+i*252,538,24,"#183e45")});
  txt(ctx,l?"Con o sin pesas · Según tu tiempo":"With or without weights · At your pace",280,611,22,"#42656a");
 }else if(scene.section[0]==="Personal reset"){
  card(252,148,816,248);txt(ctx,scene.cards[0][l],280,198,32,"#183e45","Georgia");
  const areas=l?["Trabajo","Relaciones","Vida personal","Bienestar","Aprendizaje","Finanzas"]:["Work","Relationships","Personal life","Wellbeing","Learning","Finances"],colors=["#397aa9","#b88a31","#148b82","#50825b","#8b7bb5","#ba6d76"];
  areas.forEach((name,i)=>{const x=280+(i%3)*252,y=222+Math.floor(i/3)*72;box(ctx,x,y,235,59,10,"#eff5f2");box(ctx,x+14,y+22,15,15,8,colors[i]);txt(ctx,name,x+39,y+37,21,"#183e45")});
  card(252,415,816,243);txt(ctx,scene.cards[1][l],280,472,32,"#183e45","Georgia");txt(ctx,scene.cards[2][l],280,520,27,"#42656a");box(ctx,280,553,280,60,12,scene.accent);txt(ctx,scene.cards[3][l],300,590,22,"#fff","sans-serif",600);
 }else if(index===2){
  card(252,148,816,300);txt(ctx,scene.cards[0][l],280,201,32,"#183e45","Georgia");box(ctx,280,229,122,174,9,"#e4d5b5");txt(ctx,"Atomic",294,290,23,"#715b3f","Georgia",700);txt(ctx,"Habits",294,320,23,"#715b3f","Georgia",700);txt(ctx,scene.cards[1][l],427,275,37,"#183e45","Georgia");txt(ctx,scene.cards[2][l],427,316,25,"#42656a");box(ctx,427,348,600,13,6,"#d7e5e1");box(ctx,427,348,220*progress,13,6,scene.accent);
  card(252,470,816,188);txt(ctx,scene.cards[3][l],280,527,30,"#183e45","Georgia");box(ctx,280,551,755,64,12,"#e7f1f0");
 }else{
  card(252,148,816,235);txt(ctx,scene.cards[0][l],280,209,33,"#183e45","Georgia");lines(ctx,scene.cards[1][l],280,260,28,740,34,"#42656a");box(ctx,280,301,236,48,12,scene.accent);txt(ctx,index===0?(l?"Elegir enfoque":"Set focus"):(l?"Registrar":"Log practice"),300,332,22,"#fff","sans-serif",600);
  card(252,405,816,253);txt(ctx,scene.cards[2][l],280,464,32,"#183e45","Georgia");lines(ctx,scene.cards[3][l],280,513,27,740,32,"#42656a");box(ctx,280,552,740,12,6,"#dbe9e5");box(ctx,280,552,(index===1?495:295)*progress,12,6,scene.accent);
 }
 ctx.restore();ctx.globalAlpha=1;
 box(ctx,85,993,1750,5,3,"#ffffffab");box(ctx,85,993,1750*p/FILM_SECONDS,5,3,"#2c826e");txt(ctx,String(index+1).padStart(2,"0")+" / "+String(SCENES.length).padStart(2,"0"),85,1040,21,"#365b60","monospace");txt(ctx,l?"MELIOR · UN DÍA A LA VEZ":"MELIOR · ONE DAY AT A TIME",1190,1040,22,"#365b60","monospace");
 ctx.restore();
}
export {makeSoundtrack} from "./film-audio.js";

// The landing film: four different lives under strain, four real features, and the same people feeling better.
// Authored at 1920×1080 and scalable to native UHD. The narration clock drives every frame.
export const FILM_SECONDS=52;
export const filmAudio=language=>"/audio/film/"+(language==="es"?"es":"en")+"-v3.mp3";
export const FILM_LOGO="/film/logo-v1.svg";
// `at` is [en, es]: the second each scene starts in the matching recording (taken from its pauses).
// `line` is the narration word for word. `section`, `cards`, `nav` describe the illustrative dashboard.
export const SCENES=[
 {id:"mom",at:[0,0],image:"/film/mom-before-v1.webp",edge:true,kicker:["7:15 a.m.","7:15 a. m."],headline:["Late.\nAgain.","Tarde.\nOtra vez."],line:["Some mornings, everything spills before eight.","Hay mañanas en que todo se derrama antes de las ocho."]},
 {id:"work",at:[4.19,4.07],image:"/film/work-before-v1.webp",video:"/film/work-v1.mp4",edge:true,kicker:["2:00 a.m.","2:00 a. m."],headline:["Work\nnever stops.","El trabajo\nno para."],line:["Nights when the work never ends.","Noches en que el trabajo no se acaba."]},
 {id:"newplace",at:[7.79,7.67],image:"/film/newplace-before-v1.webp",edge:true,kicker:["A new address","Una dirección nueva"],headline:["Starting\nover.","Empezar\nde nuevo."],line:["New places that don't feel like yours yet.","Casas nuevas que todavía no se sienten tuyas."]},
 {id:"chair",at:[11.34,11.47],image:"/film/chair-before-v1.webp",edge:true,kicker:["Sunday","Domingo"],headline:["One chair\nstays empty.","Una silla\nvacía."],line:["And chairs that stay empty.","Y sillas que se quedan vacías."]},
 {id:"breathe",at:[14.54,14.67],calm:true,kicker:["Pause","Pausa"],headline:["One thing\nat a time.","Una cosa\na la vez."],line:["Breathe. Start with just one thing.","Respira. Empieza por una sola cosa."]},
 {id:"today",at:[18.25,18.28],section:["Today","Hoy"],nav:0,accent:"#208a75",headline:["Give today\na direction.","Dale sentido\na tu día."],line:["In Melior, your day gets one clear priority.","En Melior, tu día tiene una prioridad clara."],cards:[["What matters most today?","¿Qué importa más hoy?"],["One small action","Una pequeña acción"],["Read 2 pages","Leer 2 páginas"],["Today's practice","Práctica de hoy"]]},
 {id:"habits",at:[22.17,22.36],section:["Commitments","Compromisos"],nav:2,accent:"#268675",headline:["Small steps.\nReal momentum.","Pequeños pasos.\nImpulso real."],line:["Habits you can keep, for mind and body.","Hábitos que sí puedes sostener, de mente y cuerpo."],cards:[["Practice today","Practicar hoy"],["Read for two minutes","Leer dos minutos"],["Move your body","Mover el cuerpo"],["Your commitment: walk, even 10 minutes","Tu compromiso: caminar, aunque sean 10 minutos"]]},
 {id:"journal",at:[25.47,26.04],section:["Journal","Diario"],nav:3,accent:"#aa7255",headline:["Notice. Reflect.\nKeep going.","Observa. Reflexiona.\nSigue desde aquí."],line:["A private journal, to understand what you feel.","Un diario privado, para entender lo que sientes."],cards:[["Gratitude","Gratitud"],["A meaningful conversation","Una conversación significativa"],["A setback","Una dificultad"],["My next small step","Mi siguiente pequeño paso"]]},
 {id:"growth",at:[29.1,29.99],section:["Growth","Crecimiento"],nav:6,accent:"#367ea5",headline:["See how far\nyou've come.","Observa cuánto\nhas avanzado."],line:["And you see how far you've come, without guilt.","Y ves cuánto has avanzado, sin culpa."],cards:[["Your progress","Tu progreso"],["Weekly activity","Actividad semanal"],["Reading","Lectura"],["Habits","Hábitos"]]},
 {id:"better",at:[32.99,33.45],grid:["/film/mom-after-v1.webp","/film/work-after-v1.webp","/film/newplace-after-v1.webp","/film/chair-after-v1.webp"],line:["Not everything gets fixed. But each day can feel a little more yours.","No todo se arregla. Pero cada día puede sentirse un poco más tuyo."]},
 {id:"together",at:[39.59,40.05],image:"/film/family-v1.webp",video:"/film/family-v1.mp4",kicker:["A new morning","Otra mañana"],headline:["Back to what\nmatters.","Volver a lo\nimportante."],line:["It isn't about doing it all. It's about coming back to yourself, and to what matters.","No se trata de hacerlo todo. Se trata de volver a ti, y a lo que te importa."]},
 {id:"end",at:[45.56,45.65],end:true,headline:["Start exactly\nwhere you are.","Empieza exactamente\ndonde estás."],line:["Melior. Start where you are. Come try it.","Melior. Empieza donde estás. Pruébala."]}
];
export function sceneAt(seconds,language){
 const l=language==="es"?1:0,time=Math.min(FILM_SECONDS,Math.max(0,Number.isFinite(seconds)?seconds:0));
 const index=Math.max(0,SCENES.findLastIndex(s=>time>=s.at[l])),scene=SCENES[index],start=scene.at[l],end=index<SCENES.length-1?SCENES[index+1].at[l]:FILM_SECONDS;
 return {scene,index,start,local:time-start,length:end-start};
}
// Same point of the film in the other recording: same scene, same fraction of it.
export function filmPositionIn(seconds,from,to){
 if(seconds>=FILM_SECONDS)return FILM_SECONDS;
 const {index,local,length}=sceneAt(seconds,from),l=to==="es"?1:0,start=SCENES[index].at[l],end=index<SCENES.length-1?SCENES[index+1].at[l]:FILM_SECONDS;
 return start+local/length*(end-start);
}
// The page passes the brand typefaces; system ones stand in anywhere else.
let SERIF="Georgia",SANS="sans-serif";
const clamp=(v,min=0,max=1)=>Math.min(max,Math.max(min,v));
const ease=x=>1-Math.pow(1-clamp(x),3);
function box(ctx,x,y,w,h,r,fill,stroke){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1.5;ctx.stroke()}}
function txt(ctx,value,x,y,size,color="#183e45",font=SANS,weight=400){ctx.font=weight+" "+size+"px "+font;ctx.fillStyle=color;ctx.fillText(value,x,y)}
function lines(ctx,value,x,y,size,maxWidth,lineHeight,color,font=SANS){ctx.font="400 "+size+"px "+font;ctx.fillStyle=color;let row="";for(const word of value.split(" ")){const next=row?row+" "+word:word;if(ctx.measureText(next).width>maxWidth&&row){ctx.fillText(row,x,y);y+=lineHeight;row=word}else row=next}if(row)ctx.fillText(row,x,y)}
function glow(ctx,x,y,r,c){const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,c);g.addColorStop(1,"#ffffff00");ctx.fillStyle=g;ctx.fillRect(0,0,1920,1080)}
function bars(ctx,x,y,values,accent,progress){values.forEach((v,i)=>{const h=v*progress;box(ctx,x+i*66,y-h,42,h||1,9,accent);})}
function dashboard(ctx,scene,l,progress,p){
 ctx.fillStyle="#e9f5ee";ctx.fillRect(0,0,1920,1080);
 glow(ctx,230+Math.sin(p*.3)*180,130,1050,"#a8edd7");glow(ctx,1750,120+Math.cos(p*.32)*130,1000,"#9bd6eb");glow(ctx,990,1120,900,"#ffde94");glow(ctx,1920,1050,780,"#efaeaa");
 txt(ctx,"melior",85,104,57,"#183e45",SERIF,700);
 txt(ctx,scene.section[l].toUpperCase(),86,430,28,scene.accent,"monospace",600);
 headline(ctx,scene.headline[l],86,540,"#183e45",74,620);
 // A faithful, illustrative rendering of Melior's dashboard surfaces, not live account data.
 ctx.save();ctx.translate(742+70*(1-progress),190);ctx.shadowColor="#183e4538";ctx.shadowBlur=60;ctx.shadowOffsetY=25;box(ctx,0,0,1100,720,32,"#f9fffee0","#ffffffc0");ctx.shadowBlur=0;ctx.shadowOffsetY=0;
 box(ctx,15,15,205,690,23,"#d2eae4a0");txt(ctx,"melior",40,83,40,"#183e45",SERIF,700);
 const nav=l?["Hoy","Conocimiento","Compromisos","Diario","Movimiento","Reinicio personal","Crecimiento"]:["Today","Knowledge","Commitments","Journal","Movement","Personal reset","Growth"];
 const active=scene.nav;
 nav.forEach((n,i)=>{if(i===active)box(ctx,29,127+i*61,175,48,11,"#ffffffb5");txt(ctx,n,43,159+i*61,20,i===active?scene.accent:"#42656a",SANS,i===active?700:400)});
 txt(ctx,scene.section[l],252,83,46,"#183e45",SERIF);txt(ctx,l?"Vista de ejemplo":"Illustrative demo",252,119,18,"#52777a","monospace");
 const card=(x,y,w,h)=>box(ctx,x,y,w,h,20,"#ffffffbf","#d0e4df");
 if(scene.section[0]==="Growth"){
  card(252,148,816,510);txt(ctx,scene.cards[0][l],279,201,32,"#183e45",SERIF);txt(ctx,scene.cards[1][l],279,249,22,"#42656a");const days=l?["L","M","X","J","V","S","D"]:["M","T","W","T","F","S","S"];for(let g=0;g<4;g++){ctx.strokeStyle="#dce9e5";ctx.beginPath();ctx.moveTo(290,335+g*76);ctx.lineTo(1026,335+g*76);ctx.stroke()}bars(ctx,305,565,[100,185,130,230,165,240,208],scene.accent,progress);bars(ctx,338,565,[55,100,70,130,100,155,180],"#e9b16b",progress);days.forEach((d,i)=>txt(ctx,d,321+i*66,604,19,"#52777a"));txt(ctx,scene.cards[2][l],810,328,20,scene.accent);txt(ctx,scene.cards[3][l],810,365,20,"#926629");
  }else{
  card(252,148,816,235);txt(ctx,scene.cards[0][l],280,209,33,"#183e45",SERIF);lines(ctx,scene.cards[1][l],280,260,28,740,34,"#42656a");box(ctx,280,301,236,48,12,scene.accent);txt(ctx,scene.nav===0?(l?"Elegir enfoque":"Set focus"):(l?"Registrar":"Log practice"),300,332,22,"#fff",SANS,600);
  card(252,405,816,253);txt(ctx,scene.cards[2][l],280,464,32,"#183e45",SERIF);lines(ctx,scene.cards[3][l],280,513,27,740,32,"#42656a");box(ctx,280,552,740,12,6,"#dbe9e5");box(ctx,280,552,(scene.nav===2?495:295)*progress,12,6,scene.accent);
 }
 ctx.restore();
}
const ready=m=>m&&(m.videoWidth?m.readyState>=2:m.complete&&m.naturalWidth>0);
function cover(ctx,m,scale){const w=1920*scale,h=1080*scale;ctx.drawImage(m,(1920-w)*.75,(1080-h)*.5,w,h)}
function headline(ctx,value,x,y,color,size=92,maxWidth=760){ctx.font="400 "+size+"px "+SERIF;ctx.fillStyle=color;for(const line of value.split("\n")){ctx.fillText(line,x,y,maxWidth);y+=size*1.17}return y}
function art(ctx,scene,l,local,length,media,still){
 ctx.fillStyle="#102c30";ctx.fillRect(0,0,1920,1080);
 const video=!still&&media.videos?.[scene.video],picture=ready(video)?video:media.images?.[scene.image];
 if(ready(picture))cover(ctx,picture,still||picture===video?1:1+.06*clamp(local/length));
 const shade=ctx.createLinearGradient(0,0,1920,0);// The illustrations with a flat left side need their seam covered; animations push in towards the people, so their shade stops earlier.
 const [mid,clear,tone]=scene.edge?[.46,.62,"ee"]:scene.video?[.3,.5,"99"]:[.4,.66,"99"];shade.addColorStop(0,"#0b2229"+(scene.edge?"ff":"e6"));shade.addColorStop(mid,"#0b2229"+tone);shade.addColorStop(clear,"#0b222900");ctx.fillStyle=shade;ctx.fillRect(0,0,1920,1080);
 txt(ctx,"melior",85,104,57,"#f8f7f2",SERIF,700);
 txt(ctx,scene.kicker[l].toUpperCase(),86,430,28,"#86e5ca","monospace",600);
 headline(ctx,scene.headline[l],86,545,"#f8f7f2");
}
function backdrop(ctx){
 ctx.fillStyle="#e9f5ee";ctx.fillRect(0,0,1920,1080);
 glow(ctx,300,180,1050,"#a8edd7");glow(ctx,1650,180,1000,"#9bd6eb");glow(ctx,960,1150,900,"#ffde94");glow(ctx,1920,1050,780,"#efaeaa");
}
function calm(ctx,scene,l,progress){
 backdrop(ctx);ctx.save();ctx.translate(0,30*(1-progress));ctx.textAlign="center";
 txt(ctx,scene.kicker[l].toUpperCase(),960,400,28,"#0e6b64","monospace",600);headline(ctx,scene.headline[l],960,530,"#183e45",100,1500);
 ctx.textAlign="left";ctx.restore();
}
// The same four people, one window each, arriving one after another.
function together(ctx,scene,local,media,still){
 ctx.fillStyle="#102c30";ctx.fillRect(0,0,1920,1080);
 scene.grid.forEach((src,i)=>{
  const picture=media.images?.[src];if(!ready(picture))return;
  const x=(i%2)*964,y=Math.floor(i/2)*544,zoom=still?1:1+.004*Math.min(local,8),w=956*zoom,h=536*zoom;
  ctx.save();ctx.globalAlpha=still?1:clamp((local-i*.45)/.5);ctx.beginPath();ctx.roundRect(x,y,956,536,28);ctx.clip();ctx.drawImage(picture,x-(w-956)/2,y-(h-536)/2,w,h);ctx.restore();
 });
}
function ending(ctx,l,progress,media,cta){
 backdrop(ctx);
 ctx.save();ctx.translate(0,30*(1-progress));
 const logo=media.images?.[FILM_LOGO];if(ready(logo))ctx.drawImage(logo,560,170,800,247);else{ctx.textAlign="center";txt(ctx,"melior",960,340,150,"#183e45",SERIF,700);ctx.textAlign="left"}
 ctx.textAlign="center";const y=headline(ctx,SCENES.at(-1).headline[l],960,555,"#183e45",78,1500);
 if(cta){box(ctx,560,y,800,112,56,"#0e6b64");txt(ctx,l?"Pruébala en melior.live":"Try it at melior.live",960,y+70,40,"#fff",SANS,600)}
 ctx.textAlign="left";ctx.restore();
}
// Options: `captions` and `cta` burn text into exported videos (the page shows them as HTML); `still` removes motion.
export function drawFilm(ctx,time,language="en",media={},{captions=false,cta=false,still=false,fonts={}}={}){
 SERIF=fonts.serif||"Georgia";SANS=fonts.sans||"sans-serif";
 const l=language==="es"?1:0,{scene,index,local,length}=sceneAt(time,language),progress=still?1:ease(local/1.1),fade=still?1:clamp(local/.45);
 ctx.save();ctx.scale(ctx.canvas.width/1920,ctx.canvas.height/1080);
 if(scene.end)ending(ctx,l,progress,media,cta);
 else if(scene.calm)calm(ctx,scene,l,progress);
 else if(scene.grid)together(ctx,scene,local,media,still);
 else if(scene.image)art(ctx,scene,l,local,length,media,still);
 else dashboard(ctx,scene,l,progress,time);
 // Dip between scenes so the change of place and mood reads clearly.
 if(index>0&&fade<1){ctx.globalAlpha=1-fade;ctx.fillStyle="#102c30";ctx.fillRect(0,0,1920,1080);ctx.globalAlpha=1}
 if(captions&&scene.line[l]&&!scene.end){ctx.font="400 36px "+SANS;const width=Math.min(1740,ctx.measureText(scene.line[l]).width);box(ctx,960-width/2-30,960,width+60,76,18,"#0b2229d9");ctx.textAlign="center";ctx.fillStyle="#ffffff";ctx.fillText(scene.line[l],960,1010,1740);ctx.textAlign="left"}
 ctx.restore();
}

// The landing film: a story in illustrations, four real features, and the same people feeling better.
// Authored at 1920×1080 and scalable to native UHD. The narration clock drives every frame.
export const FILM_SECONDS=48;
export const filmAudio=language=>"/audio/film/"+(language==="es"?"es":"en")+"-v1.mp3";
export const FILM_LOGO="/film/logo-v1.svg";
// `at` is [en, es]: the second each scene starts in the matching recording (taken from its pauses).
// `line` is the narration word for word. `section`, `cards`, `nav` describe the illustrative dashboard.
export const SCENES=[
 {id:"night",at:[0,0],image:"/welcome/scene-1-v1.webp",kicker:["11:00 p.m.","11:00 p. m."],headline:["Your mind\nwon't switch off.","La mente\nno se apaga."],line:["Eleven at night, and your mind is still on.","Once de la noche, y tu cabeza sigue encendida."]},
 {id:"morning",at:[4.9,4.8],image:"/welcome/scene-2-v1.webp",kicker:["7:15 a.m.","7:15 a. m."],headline:["Late.\nAgain.","Tarde.\nOtra vez."],line:["You wake up rushing, the coffee spills, and you're already late.","Amaneces corriendo, se derrama el café, y ya vas tarde."]},
 {id:"overload",at:[9.5,9.9],image:"/film/office-v1.webp",video:"/film/office-v1.mp4",kicker:["4:30 p.m.","4:30 p. m."],headline:["Everything,\nall at once.","Todo al\nmismo tiempo."],line:["Deadlines, messages, everything at once. Where do you even start?","Pendientes, mensajes, todo a la vez. ¿Por dónde empiezas?"]},
 {id:"breathe",at:[15,15.2],image:"/welcome/scene-3-v1.webp",kicker:["Pause","Pausa"],headline:["One thing\nat a time.","Una cosa\na la vez."],line:["Breathe. Start with just one thing.","Respira. Empieza por una sola cosa."]},
 {id:"today",at:[19.6,20.3],section:["Today","Hoy"],nav:0,accent:"#208a75",headline:["Give today\na direction.","Dale sentido\na tu día."],line:["In Melior, your day gets one clear priority.","En Melior, tu día tiene una prioridad clara."],cards:[["What matters most today?","¿Qué importa más hoy?"],["One small action","Una pequeña acción"],["Read 2 pages","Leer 2 páginas"],["Today's practice","Práctica de hoy"]]},
 {id:"habits",at:[23.5,23.8],section:["Commitments","Compromisos"],nav:2,accent:"#268675",headline:["Small steps.\nReal momentum.","Pequeños pasos.\nImpulso real."],line:["Small habits you can actually keep.","Hábitos pequeños que sí puedes sostener."],cards:[["Practice today","Practicar hoy"],["Read for two minutes","Leer dos minutos"],["Take a mindful pause","Hacer una pausa consciente"],["Spend time without your phone","Dedicar tiempo sin el celular"]]},
 {id:"journal",at:[26.2,27.3],section:["Journal","Diario"],nav:3,accent:"#aa7255",headline:["Notice. Reflect.\nBegin again.","Observa. Reflexiona.\nVuelve a empezar."],line:["A private journal, to understand what you feel.","Un diario privado, para entender lo que sientes."],cards:[["Gratitude","Gratitud"],["A meaningful conversation","Una conversación significativa"],["A setback","Una dificultad"],["My next small step","Mi siguiente pequeño paso"]]},
 {id:"growth",at:[29.4,30.8],section:["Growth","Crecimiento"],nav:6,accent:"#367ea5",headline:["See how far\nyou've come.","Observa cuánto\nhas avanzado."],line:["And you see how far you've come, without guilt.","Y ves cuánto has avanzado, sin culpa."],cards:[["Your progress","Tu progreso"],["Weekly activity","Actividad semanal"],["Reading","Lectura"],["Habits","Hábitos"]]},
 {id:"rest",at:[32.8,34.2],image:"/film/bed-v1.webp",kicker:["11:00 p.m., weeks later","11:00 p. m., semanas después"],headline:["Rest,\nfor real.","Descansar\nde verdad."],line:["",""]},
 {id:"together",at:[35.7,37.1],image:"/film/family-v1.webp",video:"/film/family-v1.mp4",kicker:["A new morning","Otra mañana"],headline:["Back to what\nmatters.","Volver a lo\nimportante."],line:["It isn't about doing it all. It's about coming back to yourself, and your people.","No se trata de hacerlo todo. Se trata de volver a ti, y a los tuyos."]},
 {id:"end",at:[42.4,43.1],end:true,headline:["Start exactly\nwhere you are.","Empieza exactamente\ndonde estás."],line:["Melior. Start where you are. Come try it.","Melior. Empieza donde estás. Pruébala."]}
];
export function sceneAt(seconds,language){
 const l=language==="es"?1:0,time=Math.min(FILM_SECONDS,Math.max(0,Number.isFinite(seconds)?seconds:0));
 const index=Math.max(0,SCENES.findLastIndex(s=>time>=s.at[l])),scene=SCENES[index],start=scene.at[l],end=index<SCENES.length-1?SCENES[index+1].at[l]:FILM_SECONDS;
 return {scene,index,start,local:time-start,length:end-start};
}
const clamp=(v,min=0,max=1)=>Math.min(max,Math.max(min,v));
const ease=x=>1-Math.pow(1-clamp(x),3);
function box(ctx,x,y,w,h,r,fill,stroke){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1.5;ctx.stroke()}}
function txt(ctx,value,x,y,size,color="#183e45",font="sans-serif",weight=400){ctx.font=weight+" "+size+"px "+font;ctx.fillStyle=color;ctx.fillText(value,x,y)}
function lines(ctx,value,x,y,size,maxWidth,lineHeight,color,font="sans-serif"){ctx.font="400 "+size+"px "+font;ctx.fillStyle=color;let row="";for(const word of value.split(" ")){const next=row?row+" "+word:word;if(ctx.measureText(next).width>maxWidth&&row){ctx.fillText(row,x,y);y+=lineHeight;row=word}else row=next}if(row)ctx.fillText(row,x,y)}
function glow(ctx,x,y,r,c){const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,c);g.addColorStop(1,"#ffffff00");ctx.fillStyle=g;ctx.fillRect(0,0,1920,1080)}
function bars(ctx,x,y,values,accent,progress){values.forEach((v,i)=>{const h=v*progress;box(ctx,x+i*66,y-h,42,h||1,9,accent);})}
function dashboard(ctx,scene,l,progress,p){
 ctx.fillStyle="#e9f5ee";ctx.fillRect(0,0,1920,1080);
 glow(ctx,230+Math.sin(p*.3)*180,130,1050,"#a8edd7");glow(ctx,1750,120+Math.cos(p*.32)*130,1000,"#9bd6eb");glow(ctx,990,1120,900,"#ffde94");glow(ctx,1920,1050,780,"#efaeaa");
 txt(ctx,"melior",85,104,57,"#183e45","Georgia",700);
 txt(ctx,scene.section[l].toUpperCase(),86,430,28,scene.accent,"monospace",600);
 headline(ctx,scene.headline[l],86,540,"#183e45",74,620);
 // A faithful, illustrative rendering of Melior's dashboard surfaces, not live account data.
 ctx.save();ctx.translate(742+70*(1-progress),190);ctx.shadowColor="#183e4538";ctx.shadowBlur=60;ctx.shadowOffsetY=25;box(ctx,0,0,1100,720,32,"#f9fffee0","#ffffffc0");ctx.shadowBlur=0;ctx.shadowOffsetY=0;
 box(ctx,15,15,205,690,23,"#d2eae4a0");txt(ctx,"melior",40,83,40,"#183e45","Georgia",700);
 const nav=l?["Hoy","Conocimiento","Compromisos","Diario","Movimiento","Reinicio personal","Crecimiento"]:["Today","Knowledge","Commitments","Journal","Movement","Personal reset","Growth"];
 const active=scene.nav;
 nav.forEach((n,i)=>{if(i===active)box(ctx,29,127+i*61,175,48,11,"#ffffffb5");txt(ctx,n,43,159+i*61,20,i===active?scene.accent:"#42656a","sans-serif",i===active?700:400)});
 txt(ctx,scene.section[l],252,83,46,"#183e45","Georgia");txt(ctx,l?"Vista de ejemplo":"Illustrative demo",252,119,18,"#52777a","monospace");
 const card=(x,y,w,h)=>box(ctx,x,y,w,h,20,"#ffffffbf","#d0e4df");
 if(scene.section[0]==="Growth"){
  card(252,148,816,510);txt(ctx,scene.cards[0][l],279,201,32,"#183e45","Georgia");txt(ctx,scene.cards[1][l],279,249,22,"#42656a");const days=l?["L","M","X","J","V","S","D"]:["M","T","W","T","F","S","S"];for(let g=0;g<4;g++){ctx.strokeStyle="#dce9e5";ctx.beginPath();ctx.moveTo(290,335+g*76);ctx.lineTo(1026,335+g*76);ctx.stroke()}bars(ctx,305,565,[100,185,130,230,165,240,208],scene.accent,progress);bars(ctx,338,565,[55,100,70,130,100,155,180],"#e9b16b",progress);days.forEach((d,i)=>txt(ctx,d,321+i*66,604,19,"#52777a"));txt(ctx,scene.cards[2][l],810,328,20,scene.accent);txt(ctx,scene.cards[3][l],810,365,20,"#926629");
  }else{
  card(252,148,816,235);txt(ctx,scene.cards[0][l],280,209,33,"#183e45","Georgia");lines(ctx,scene.cards[1][l],280,260,28,740,34,"#42656a");box(ctx,280,301,236,48,12,scene.accent);txt(ctx,scene.nav===0?(l?"Elegir enfoque":"Set focus"):(l?"Registrar":"Log practice"),300,332,22,"#fff","sans-serif",600);
  card(252,405,816,253);txt(ctx,scene.cards[2][l],280,464,32,"#183e45","Georgia");lines(ctx,scene.cards[3][l],280,513,27,740,32,"#42656a");box(ctx,280,552,740,12,6,"#dbe9e5");box(ctx,280,552,(scene.nav===2?495:295)*progress,12,6,scene.accent);
 }
 ctx.restore();
}
const ready=m=>m&&(m.videoWidth?m.readyState>=2:m.complete&&m.naturalWidth>0);
function cover(ctx,m,scale){const w=1920*scale,h=1080*scale;ctx.drawImage(m,(1920-w)*.75,(1080-h)*.5,w,h)}
function headline(ctx,value,x,y,color,size=92,maxWidth=760){ctx.font="400 "+size+"px Georgia";ctx.fillStyle=color;for(const line of value.split("\n")){ctx.fillText(line,x,y,maxWidth);y+=size*1.17}return y}
function art(ctx,scene,l,local,length,media,still){
 ctx.fillStyle="#102c30";ctx.fillRect(0,0,1920,1080);
 const video=!still&&media.videos?.[scene.video],picture=ready(video)?video:media.images?.[scene.image];
 if(ready(picture))cover(ctx,picture,still||picture===video?1:1+.06*clamp(local/length));
 const shade=ctx.createLinearGradient(0,0,1920,0);// The animation pushes in towards the people, so its shade stops earlier.
 const [mid,clear]=scene.video?[.3,.5]:[.4,.66];shade.addColorStop(0,"#0b2229e6");shade.addColorStop(mid,"#0b222999");shade.addColorStop(clear,"#0b222900");ctx.fillStyle=shade;ctx.fillRect(0,0,1920,1080);
 txt(ctx,"melior",85,104,57,"#f8f7f2","Georgia",700);
 txt(ctx,scene.kicker[l].toUpperCase(),86,430,28,"#86e5ca","monospace",600);
 headline(ctx,scene.headline[l],86,545,"#f8f7f2");
}
function ending(ctx,l,progress,media,cta){
 ctx.fillStyle="#e9f5ee";ctx.fillRect(0,0,1920,1080);
 glow(ctx,300,180,1050,"#a8edd7");glow(ctx,1650,180,1000,"#9bd6eb");glow(ctx,960,1150,900,"#ffde94");glow(ctx,1920,1050,780,"#efaeaa");
 ctx.save();ctx.translate(0,30*(1-progress));
 const logo=media.images?.[FILM_LOGO];if(ready(logo))ctx.drawImage(logo,560,170,800,247);else{ctx.textAlign="center";txt(ctx,"melior",960,340,150,"#183e45","Georgia",700);ctx.textAlign="left"}
 ctx.textAlign="center";const y=headline(ctx,SCENES.at(-1).headline[l],960,555,"#183e45",78,1500);
 if(cta){box(ctx,560,y,800,112,56,"#0e6b64");txt(ctx,l?"Pruébala en melior.live":"Try it at melior.live",960,y+70,40,"#fff","sans-serif",600)}
 ctx.textAlign="left";ctx.restore();
}
// Options: `captions` and `cta` burn text into exported videos (the page shows them as HTML); `still` removes motion.
export function drawFilm(ctx,time,language="en",media={},{captions=false,cta=false,still=false}={}){
 const l=language==="es"?1:0,{scene,index,local,length}=sceneAt(time,language),progress=still?1:ease(local/1.1),fade=still?1:clamp(local/.45);
 ctx.save();ctx.scale(ctx.canvas.width/1920,ctx.canvas.height/1080);
 if(scene.end)ending(ctx,l,progress,media,cta);
 else if(scene.image)art(ctx,scene,l,local,length,media,still);
 else dashboard(ctx,scene,l,progress,time);
 // Dip between scenes so the change of place and mood reads clearly.
 if(index>0&&fade<1){ctx.globalAlpha=1-fade;ctx.fillStyle="#102c30";ctx.fillRect(0,0,1920,1080);ctx.globalAlpha=1}
 if(captions&&scene.line[l]&&!scene.end){ctx.font="400 36px sans-serif";const width=Math.min(1740,ctx.measureText(scene.line[l]).width);box(ctx,960-width/2-30,960,width+60,76,18,"#0b2229d9");ctx.textAlign="center";ctx.fillStyle="#ffffff";ctx.fillText(scene.line[l],960,1010,1740);ctx.textAlign="left"}
 ctx.restore();
}

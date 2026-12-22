// First-habit suggestions for the plan chosen in onboarding. Each one is a complete,
// two-minute habit (cue + minimum + target) that saveHabit accepts as is, so someone can
// start with one tap and edit it later. Nothing here assumes partner, children or family.
export const STARTER_PLANS=["consistency","learning","resilience","boundaries","connection","gratitude"];
const h=(id,title,identity,identityText,cue,minimum,target,virtue="")=>({id,title,identity,identityText,cue,minimum,target,virtue});
export const STARTERS={
 consistency:[
  h("stretch",["Stretch for two minutes","Estirarme dos minutos"],"disciplined",["Looks after my body","Cuida de su cuerpo"],["After I brush my teeth","Después de cepillarme los dientes"],["Stretch for two minutes","Estirarme dos minutos"],["Stretch for ten minutes","Estirarme diez minutos"],"temperance"),
  h("page",["Read one page","Leer una página"],"reader",["Learns every day","Aprende cada día"],["After I pour my morning coffee or tea","Después de servirme mi café o té de la mañana"],["Read one page","Leer una página"],["Read for fifteen minutes","Leer quince minutos"],"wisdom"),
  h("line",["Write one sentence","Escribir una frase"],"thinker",["Makes sense of their days","Da sentido a sus días"],["Before I go to sleep","Antes de dormir"],["Write one sentence about my day","Escribir una frase sobre mi día"],["Write a short paragraph","Escribir un párrafo breve"],"wisdom")
 ],
 learning:[
  h("page",["Read one page","Leer una página"],"reader",["Learns every day","Aprende cada día"],["After I sit down with my first drink of the day","Después de sentarme con mi primera bebida del día"],["Read one page","Leer una página"],["Read for fifteen minutes","Leer quince minutos"],"wisdom"),
  h("idea",["Note one idea","Anotar una idea"],"thinker",["Turns ideas into action","Convierte ideas en acción"],["After I finish reading","Después de terminar de leer"],["Write one idea in my own words","Escribir una idea con mis palabras"],["Write the idea and one way to apply it","Escribir la idea y una forma de aplicarla"],"wisdom"),
  h("apply",["Try one idea","Probar una idea"],"custom",["Learns by doing","Aprende haciendo"],["After lunch","Después de comer"],["Choose one idea to try today","Elegir una idea para probar hoy"],["Try it and note what happened","Probarla y anotar qué pasó"],"courage")
 ],
 resilience:[
  h("control",["Name what is in my control","Nombrar lo que depende de mí"],"stoic",["Focuses on what they can control","Se enfoca en lo que puede controlar"],["When I notice I feel stuck","Cuando noto que me siento atascado/a"],["Name one thing in my control","Nombrar una cosa que depende de mí"],["Write it and choose the next step","Escribirla y elegir el siguiente paso"],"wisdom"),
  h("breath",["Three slow breaths","Tres respiraciones lentas"],"stoic",["Pauses before reacting","Hace una pausa antes de reaccionar"],["Before I open my messages","Antes de abrir mis mensajes"],["Take three slow breaths","Hacer tres respiraciones lentas"],["Pause for two minutes","Hacer una pausa de dos minutos"],"temperance"),
  h("step",["Choose the next smallest step","Elegir el paso más pequeño"],"disciplined",["Begins again without drama","Empieza de nuevo sin dramatismo"],["After my evening meal","Después de cenar"],["Write the next smallest step","Escribir el siguiente paso más pequeño"],["Do that step","Hacer ese paso"],"courage")
 ],
 boundaries:[
  h("pause",["Pause before saying yes","Pausar antes de decir sí"],"custom",["Chooses with intention","Elige con intención"],["When someone asks me for something","Cuando alguien me pide algo"],["Take one breath before I answer","Respirar una vez antes de responder"],["Ask myself: do I really want this?","Preguntarme: ¿realmente quiero esto?"],"courage"),
  h("need",["Name what I need","Nombrar lo que necesito"],"custom",["Knows what they need","Sabe lo que necesita"],["After my morning routine","Después de mi rutina de la mañana"],["Write one thing I need today","Escribir una cosa que necesito hoy"],["Say it out loud to someone I trust","Decírselo a alguien de confianza"],"justice"),
  h("response",["Practice one honest answer","Practicar una respuesta honesta"],"custom",["Speaks kindly and clearly","Habla con amabilidad y claridad"],["On my commute or a walk","Durante un trayecto o un paseo"],["Say one honest sentence out loud","Decir en voz alta una frase honesta"],["Rehearse a conversation that matters","Ensayar una conversación importante"],"courage")
 ],
 connection:[
  h("message",["Send one kind message","Enviar un mensaje amable"],"custom",["Stays in touch","Mantiene el contacto"],["After lunch","Después de comer"],["Send one kind message to someone","Enviar un mensaje amable a alguien"],["Call or meet someone I care about","Llamar o ver a alguien que me importa"],"justice"),
  h("present",["One conversation without my phone","Una conversación sin celular"],"custom",["Is present with people","Está presente con las personas"],["When I sit down with someone","Cuando me siento con alguien"],["Put my phone away for two minutes","Guardar mi celular dos minutos"],["Give the whole conversation my attention","Dar toda mi atención a la conversación"],"temperance"),
  h("listen",["Listen without interrupting","Escuchar sin interrumpir"],"custom",["Listens before answering","Escucha antes de responder"],["In my next conversation","En mi próxima conversación"],["Listen for two minutes without interrupting","Escuchar dos minutos sin interrumpir"],["Ask one question before I answer","Hacer una pregunta antes de responder"],"wisdom")
 ],
 gratitude:[
  h("thing",["Name one thing I appreciate","Nombrar algo que agradezco"],"custom",["Notices what is good","Nota lo que es bueno"],["When I sit down to eat","Al sentarme a comer"],["Name one thing I appreciate","Nombrar algo que agradezco"],["Write three things","Escribir tres cosas"],"temperance"),
  h("thanks",["Say thank you to someone","Dar las gracias a alguien"],"custom",["Shows appreciation","Expresa aprecio"],["After my first message of the day","Después de mi primer mensaje del día"],["Say thank you to one person","Dar las gracias a una persona"],["Tell them why it mattered","Decirle por qué fue importante"],"justice"),
  h("why",["Write why it matters","Escribir por qué importa"],"thinker",["Remembers what matters","Recuerda lo que importa"],["Before I go to sleep","Antes de dormir"],["Write one moment I want to remember","Escribir un momento que quiero recordar"],["Write why it mattered to me","Escribir por qué me importó"],"wisdom")
 ]
};
export const starterHabits=plan=>STARTERS[plan]||STARTERS.consistency;
export function habitFromStarter(starter,language="en"){
 const i=language==="es"?1:0;
 return {title:starter.title[i],identity:starter.identity,identityText:starter.identityText[i],cue:starter.cue[i],minimum:starter.minimum[i],target:starter.target[i],virtue:starter.virtue};
}

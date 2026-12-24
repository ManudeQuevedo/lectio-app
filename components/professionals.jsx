"use client";
import {usePreferences} from "@/components/preferences";
import {LaunchNav,LaunchFooter} from "@/components/launch-nav";
import {CARE_LIMIT} from "@/lib/care";

// For psychologists and psychiatrists. Only describes what the app does today; it claims no clinical effect.
const sections=[
 [["What it is for","Para qué sirve"],[
  ["Melior helps a person build small habits, return to them after dropping them and notice what got in the way. It is a personal organization aid for day-to-day life between sessions.","Melior ayuda a una persona a construir hábitos pequeños, retomarlos cuando los deja y notar qué se interpuso. Es un apoyo de organización personal para el día a día entre sesiones."]]],
 [["What your patient can do","Qué puede hacer tu paciente"],[],[
  ["Keep up to three active habits, each with a minimum version for hard days.","Tener hasta tres hábitos activos, cada uno con una versión mínima para los días difíciles."],
  ["Reflect after a miss: what got in the way (including family, grief, stress, anger or loneliness), what was within their control and one small next step.","Reflexionar cuando falla: qué se interpuso (familia, duelo, estrés, enojo o soledad, entre otros), qué dependía de la persona y un pequeño paso siguiente."],
  ["Rest on purpose. There is no streak counter to lose.","Descansar a propósito. No hay un contador de rachas que perder."],
  ["Write in a private journal: intention, gratitude, evening reflection and a space to let things out.","Escribir en un diario privado: intención, gratitud, reflexión de la noche y un espacio para desahogarse."],
  ["Review the week and see which reasons come up most often.","Revisar la semana y ver qué motivos se repiten más."],
  ["Set reminders. Reading, wellbeing and agenda sections are optional.","Poner recordatorios. Las secciones de lectura, bienestar y agenda son opcionales."]]],
 [["Ideas to use it alongside therapy","Ideas para usarla junto a la terapia"],[
  ["These are suggestions, not a clinical protocol. You decide what fits each person.","Son sugerencias, no un protocolo clínico. Tú decides qué le sirve a cada persona."]],[
  ["Agree on one habit and its minimum version together, ideally one small enough for a bad day.","Acuerden un solo hábito y su versión mínima, de preferencia tan pequeña que se pueda en un mal día."],
  ["At the start of a session, your patient can open their progress or weekly reflection and choose what to show you.","Al inicio de la sesión, tu paciente puede abrir su progreso o su reflexión semanal y elegir qué mostrarte."],
  ["Use “What got in your way?” as a starting point for conversation, not as a measure of compliance.","Usen “¿Qué se interpuso?” como punto de partida para conversar, no como medida de cumplimiento."],
  ["When a habit keeps failing, make it smaller or pause it before adding another.","Si un hábito falla una y otra vez, háganlo más pequeño o póngalo en pausa antes de agregar otro."],
  ["The journal stays private unless your patient chooses to read something to you.","El diario sigue siendo privado, salvo que tu paciente decida leerte algo."]]],
 [["Limits you should know","Límites que conviene saber"],[],[
  ["It is not a medical device and has not been clinically evaluated. It does not diagnose or treat.","No es un dispositivo médico ni ha sido evaluada clínicamente. No diagnostica ni trata."],
  ["It does not monitor risk. Nobody reads the entries or receives alerts, and it is not an emergency service.","No vigila riesgos. Nadie lee lo que se escribe ni recibe alertas, y no es un servicio de emergencia."],
  ["There is no therapist access or dashboard. You only see what your patient shows you.","No hay acceso ni panel para terapeutas. Solo ves lo que tu paciente te enseña."],
  ["Journal and personal records are encrypted on the patient’s device before cloud storage. Exported backup files are not encrypted.","El diario y los registros personales se cifran en el dispositivo del paciente antes de guardarse en la nube. Los respaldos exportados no van cifrados."],
  ["If tracking feeds anxiety, perfectionism or compulsive checking in someone, suggest pausing it.","Si llevar registro le alimenta ansiedad, perfeccionismo o revisiones compulsivas, sugiere dejarlo en pausa."]]]
];
export default function Professionals(){
 const {language}=usePreferences(),es=language==="es",s=(a,b)=>es?b:a;
 const subject=encodeURIComponent(s("Suggestions from a mental health professional","Sugerencias de un profesional de salud mental"));
 return <div id="top" className="launch-page landing-page"><a className="skip-link" href="#main-content">{s("Skip to main content","Saltar al contenido principal")}</a><LaunchNav localized kind="professionals"/>
 <main id="main-content" tabIndex={-1}><article className="legal-content">
  <a href={"/"+language} className="landing-text-link">{s("← Back to Melior","← Volver a Melior")}</a>
  <h1>{s("For psychologists and psychiatrists","Para psicólogos y psiquiatras")}</h1>
  <p className="legal-intro"><strong>{s(...CARE_LIMIT)}</strong> {s("This page explains what it does, so you can judge whether it helps your work with someone.","Aquí te explicamos qué hace, para que valores si le sirve a tu trabajo con alguien.")}</p>
  {sections.map(([title,paragraphs,items=[]])=><section key={title[0]}><h2>{s(...title)}</h2>{paragraphs.map(p=><p key={p[0]}>{s(...p)}</p>)}{items.length>0&&<ul>{items.map(i=><li key={i[0]}>{s(...i)}</li>)}</ul>}</section>)}
  <section><h2>{s("Tell us what you see","Cuéntanos lo que ves")}</h2>
   <p>{s("If you try it with patients, we want your suggestions: what helps, what gets in the way and what we should change or remove.","Si la pruebas con pacientes, queremos tus sugerencias: qué ayuda, qué estorba y qué deberíamos cambiar o quitar.")} <a className="underline" href={"mailto:support@melior.live?subject="+subject}>support@melior.live</a></p>
   <p>{s("Please never send names or any detail that could identify a patient.","Por favor no envíes nombres ni ningún dato que permita identificar a un paciente.")}</p>
  </section>
 </article></main>
 <LaunchFooter/></div>
}

// Improvements shown on the /changes page, linked from the footer. Newest first. Each one is [platform, name, what it does],
// where platform is "both", "web" or "ios". Say what it does for the person, never how it is built,
// and leave out changes nobody can use. Dates come from git.
export const PLATFORM_LABELS={both:["Web and iOS","Web e iOS"],web:["Web","Web"],ios:["iOS","iOS"]};
// Status follows the platform: the web is what people can use; the iPhone app is not released yet.
// Change STATUS when the iPhone app ships.
export const STATUS={
 both:["Available on web · iOS in development","Disponible en web · iOS en desarrollo"],
 web:["Available","Disponible"],
 ios:["In development","En desarrollo"]
};
export const CHANGELOG=[
 {date:"2026-12-26",items:[
  ["both",["FitnessOS","FitnessOS"],["Movement now has Today, Progress and Goals: log food, training, steps and sleep in seconds, and see your week and weight against your own goal, with an optional body mass index, one commitment of your own and a weekly review.","Movimiento ahora tiene Hoy, Progreso y Objetivos: registras comida, entreno, pasos y sueño en segundos, y ves tu semana y tu peso frente a tu propio objetivo, con un índice de masa corporal opcional, un compromiso propio y una revisión semanal."]]
 ]},
 {date:"2026-12-24",items:[
  ["both",["How are you feeling?","¿Cómo te sientes?"],["Pick your mood and get one small action to steady yourself. You can keep a private history.","Eliges tu ánimo y recibes una acción pequeña para estabilizarte. Puedes guardar un historial privado."]],
  ["both",["Daily reading goal","Meta diaria de lectura"],["Set a time or pages for each book and read with a countdown.","Pones tiempo o páginas a cada libro y lees con cuenta regresiva."]],
  ["both",["Restart without guilt","Retomar sin culpa"],["Say what got in the way and get an easier step or a reminder.","Dices qué se interpuso y recibes un paso más fácil o un aviso."]],
  ["both",["Write on paper","Escribir en papel"],["Short guides to think and let go away from the screen.","Guías cortas para pensar y soltar lejos de la pantalla."]],
  ["web",["Profile photo","Foto de perfil"],["Make your space yours. The photo stays on your device.","Haz tuyo el espacio. La foto se queda en tu dispositivo."]],
  ["ios",["Your library","Tu biblioteca"],["Edit, delete, sort and filter your books.","Editas, borras, ordenas y filtras tus libros."]],
  ["ios",["Journal and knowledge","Diario y conocimiento"],["A place to let things out, rituals, and ideas you can turn into action and review.","Un lugar para desahogarte, rituales e ideas que puedes llevar a la acción y repasar."]],
  ["ios",["Wellbeing and movement","Bienestar y movimiento"],["Plan your care, explore exercises by muscle and see your activity.","Planeas tu cuidado, exploras ejercicios por músculo y ves tu actividad."]],
  ["ios",["Your account on iPhone","Tu cuenta en el iPhone"],["Create and manage your account, keep backups and send feedback.","Creas y administras tu cuenta, guardas respaldos y envías comentarios."]],
  ["ios",["Make it yours","A tu manera"],["Adjust Today, choose colors and music, start with a welcome plan and look back on your year.","Ajustas la pantalla Hoy, eliges colores y música, empiezas con un plan y repasas tu año."]]
 ]},
 {date:"2026-12-23",items:[
  ["both",["A simpler Today","Un Hoy más simple"],["One habit and one action when you open the app.","Un hábito y una acción al abrir la app."]],
  ["both",["Commitments","Compromisos"],["See what you committed to in one list.","Ves en una sola lista a qué te comprometiste."]],
  ["both",["Book covers","Portadas de libros"],["Recognize your books at a glance.","Reconoces tus libros de un vistazo."]]
 ]}
];

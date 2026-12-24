// What changed, shown on the landing. Newest first. "platform" says where the change landed:
// "both", "web" or "ios". Add a line here with each change people can notice. Dates come from git.
export const PLATFORM_LABELS={both:["Web and iOS","Web e iOS"],web:["Web","Web"],ios:["iOS","iOS"]};
// Status follows the platform: the web is what people can use; the iPhone app is not released yet.
// Change STATUS when the iPhone app ships.
export const STATUS={
 both:["Available on web · iOS in development","Disponible en web · iOS en desarrollo"],
 web:["Available","Disponible"],
 ios:["In development","En desarrollo"]
};
export const CHANGELOG=[
 {date:"2026-12-24",items:[
  ["both","How are you feeling: one action for your mood and, if you agree, a private history.","Cómo te sientes: una acción según tu ánimo y, si aceptas, un historial privado."],
  ["web","Daily reading goal per book, by time or pages, with a countdown.","Meta diaria de lectura por libro, por tiempo o páginas, con cuenta regresiva."],
  ["web","Profile photo that stays on your device.","Foto de perfil que se queda en tu dispositivo."],
  ["ios","Manage your library: edit, delete, categories and filters.","Administra tu biblioteca: editar, borrar, categorías y filtros."],
  ["ios","Let it out, rituals, ideas, actions, recall and learning sources.","Desahogo, rituales, ideas, acciones, repasos y fuentes de aprendizaje."],
  ["ios","Wellbeing plan, movement catalogue with muscle map and activity history.","Plan de bienestar, catálogo de movimiento con mapa muscular e historial de actividad."],
  ["ios","Create and manage your account and vault from the iPhone.","Crea y administra tu cuenta y tu bóveda desde el iPhone."],
  ["ios","Export and import backups, and send feedback from the app.","Exporta e importa respaldos y envía comentarios desde la app."],
  ["ios","Year recap, adjustable Today, color palettes, ambient music and a welcome plan.","Resumen del año, pantalla Hoy ajustable, paletas de color, música ambiente y plan de bienvenida."],
  ["both","When you stop, choose what got in the way and get an easier step or a reminder.","Cuando paras, eliges qué se interpuso y recibes un paso más fácil o un aviso."],
  ["both","Short guides to try writing on paper.","Guías cortas para probar escribir en papel."],
  ["both","Clearer care limits: Melior does not replace therapy.","Límites más claros: Melior no sustituye la terapia."],
  ["both","Melior's own icons and a sunrise loader.","Iconos propios de Melior y un indicador de carga con amanecer."]
 ]},
 {date:"2026-12-23",items:[
  ["both","A simpler Today: one habit, one action and a guilt-free way back.","Una pantalla Hoy más simple: un hábito, una acción y un regreso sin culpa."],
  ["both","Commitments together in one list.","Compromisos reunidos en una sola lista."],
  ["both","Book covers saved privately with your library.","Portadas guardadas de forma privada con tu biblioteca."],
  ["web","A short film that shows how Melior works.","Un video corto que muestra cómo funciona Melior."]
 ]}
];

// Four destinations in the menu. Optional sections are reached from Today; settings from its own button.
export const PRIMARY_NAV=[
 {id:"inicio",label:"Hoy"},
 {id:"compromisos",label:"Hábitos"},
 {id:"conocimiento",label:"Conocimiento"},
 {id:"actividad",label:"Bienestar"},
 {id:"diario",label:"Diario"},
 {id:"progreso",label:"Progreso"},
 {id:"reset",label:"Reinicio personal"},
 {id:"ajustes",label:"Configuraciones"}
];
export const LIBRARY_NAV=[
 {id:"biblioteca",label:"Todos los libros"},
 {id:"por-leer",label:"Quiero leer",status:"want"},
 {id:"leyendo",label:"Leyendo",status:"reading"},
 {id:"leidos",label:"Leídos",status:"done"},
 {id:"categorias",label:"Categorías"}
];
export const LIBRARY_VIEWS=["biblioteca","por-leer","leyendo","leidos"];
export const SCOPE=Object.fromEntries(LIBRARY_NAV.filter(x=>x.status).map(x=>[x.id,x.status]));
export function uniqueRoutes(items){const seen=new Set();return items.filter(item=>{if(!item||seen.has(item.id))return false;seen.add(item.id);return true})}
export const MENU=["inicio","compromisos","diario","progreso"];
export const DESKTOP_NAV=MENU.map(id=>PRIMARY_NAV.find(x=>x.id===id));
export const MOBILE_NAV=DESKTOP_NAV;
export function activeRoute(view,items){
 if(items.some(x=>x.id===view))return view;
 if(view==="reset"&&items.some(x=>x.id==="compromisos"))return "compromisos";
 // Optional sections open from Today.
 if((["actividad","conocimiento","categorias","editor"].includes(view)||LIBRARY_VIEWS.includes(view))&&items.some(x=>x.id==="inicio"))return "inicio";
 return null;
}
export const routeLabel=(view,fallback="Biblioteca")=>[...PRIMARY_NAV,...LIBRARY_NAV].find(x=>x.id===view)?.label||fallback;

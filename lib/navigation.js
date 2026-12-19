// Single source of truth for app routes. Icons are attached in the UI layer so
// this module stays framework-free and testable with `node --test`.
export const PRIMARY_NAV=[
 {id:"inicio",label:"Inicio"},
 {id:"biblioteca",label:"Biblioteca"},
 {id:"diario",label:"Diario"},
 {id:"conocimiento",label:"Conocimiento"},
 {id:"progreso",label:"Progreso"},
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

/** Keeps the first entry for each route id so a destination can never render twice. */
export function uniqueRoutes(items){const seen=new Set();return items.filter(item=>{if(!item||seen.has(item.id))return false;seen.add(item.id);return true})}

const primary=id=>PRIMARY_NAV.find(x=>x.id===id);
// Desktop rail: Home, the library shelves, Journal and a single Progress entry.
// Settings lives in the account footer of the rail, never in this list.
export const DESKTOP_NAV=uniqueRoutes([primary("inicio"),...LIBRARY_NAV,primary("diario"),primary("conocimiento"),primary("progreso")]);
export const MOBILE_NAV=uniqueRoutes(PRIMARY_NAV.filter(x=>x.id!=="conocimiento"));

/** Exactly one destination is active for a given view. */
export function activeRoute(view,items){
 if(items.some(x=>x.id===view))return view;
 if(view==="conocimiento"&&items.some(x=>x.id==="diario"))return "diario";
 if(items.some(x=>x.id==="biblioteca")&&(LIBRARY_VIEWS.includes(view)||view==="categorias"))return "biblioteca";
 return null;
}
export const routeLabel=(view,fallback="Biblioteca")=>DESKTOP_NAV.find(x=>x.id===view)?.label||fallback;


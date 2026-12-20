// Life-system destinations; library shelves remain accessible within Knowledge.
export const PRIMARY_NAV=[
 {id:"inicio",label:"Hoy"},
 {id:"conocimiento",label:"Conocimiento"},
 {id:"compromisos",label:"Compromisos"},
 {id:"diario",label:"Diario"},
 {id:"actividad",label:"Movimiento"},
 {id:"progreso",label:"Crecimiento"},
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
export const DESKTOP_NAV=PRIMARY_NAV.filter(x=>x.id!=="ajustes");
export const MOBILE_NAV=DESKTOP_NAV.filter(x=>x.id!=="actividad"&&x.id!=="reset");
export function activeRoute(view,items){
 if(items.some(x=>x.id===view))return view;
 if(view==="reset"&&items.some(x=>x.id==="progreso"))return "progreso";
 if(view==="actividad"&&items.some(x=>x.id==="inicio"))return "inicio";
 if((LIBRARY_VIEWS.includes(view)||["categorias","editor"].includes(view))&&items.some(x=>x.id==="conocimiento"))return "conocimiento";
 return null;
}
export const routeLabel=(view,fallback="Biblioteca")=>[...PRIMARY_NAV,...LIBRARY_NAV].find(x=>x.id===view)?.label||fallback;

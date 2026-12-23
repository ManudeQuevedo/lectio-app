import {PRIMARY_NAV,LIBRARY_NAV} from "./navigation.js";

export const WORKSPACE_VIEWS=["inicio","compromisos","conocimiento","actividad","diario","progreso","reset","editor","biblioteca","por-leer","leyendo","leidos","categorias"];

const TITLE={
 inicio:["Today","Hoy"],
 compromisos:["Habits","Hábitos"],
 conocimiento:["Knowledge","Conocimiento"],
 actividad:["Wellbeing","Bienestar"],
 diario:["Journal","Diario"],
 progreso:["Progress","Progreso"],
 reset:["Personal reset","Reinicio personal"],
 editor:["Chapter reflection","Reflexión de capítulo"],
 biblioteca:["All books","Todos los libros"],
 "por-leer":["Want to read","Quiero leer"],
 leyendo:["Reading","Leyendo"],
 leidos:["Read","Leídos"],
 categorias:["Categories","Categorías"]
};

export function isWorkspaceView(view){return WORKSPACE_VIEWS.includes(view)}

export function viewFromSearch(search=""){
 const params=new URLSearchParams(String(search).replace(/^\?/,""));
 const view=params.get("view")||"inicio";
 return isWorkspaceView(view)?view:"inicio";
}

export function workspacePath(view="inicio"){
 if(!view||view==="inicio")return "/";
 return "/?view="+encodeURIComponent(view);
}

export function workspaceTitle(view,language="en"){
 const pair=TITLE[view]||TITLE.inicio;
 const label=language==="es"?pair[1]:pair[0];
 return label+" | Melior";
}

export function stripAuthQuery(href){
 const url=new URL(href,"https://melior.live");
 url.searchParams.delete("auth");
 const search=url.searchParams.toString();
 return url.pathname+(search?"?"+search:"")+url.hash;
}

export function sectionLabel(view,language="en"){
 const item=[...PRIMARY_NAV,...LIBRARY_NAV].find(x=>x.id===view);
 if(!item)return language==="es"?"Hoy":"Today";
 return language==="es"?item.label:({Hoy:"Today",Hábitos:"Habits",Conocimiento:"Knowledge",Bienestar:"Wellbeing",Diario:"Journal",Progreso:"Progress","Reinicio personal":"Personal reset","Todos los libros":"All books","Quiero leer":"Want to read",Leyendo:"Reading",Leídos:"Read",Categorías:"Categories"}[item.label]||item.label);
}

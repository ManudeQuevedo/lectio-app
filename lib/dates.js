export function localeFor(language){return language==="es"?"es-MX":"en-US"}

export function formatLocalDate(value,language="en",options={day:"2-digit",month:"2-digit",year:"numeric"}){
 const date=typeof value==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(value)?new Date(value+"T12:00:00"):value instanceof Date?value:new Date(value);
 if(Number.isNaN(date.getTime()))return "";
 return date.toLocaleDateString(localeFor(language),options);
}

export function monthAbbreviation(monthIndex,language="en"){
 const es=["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"];
 const en=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
 return (language==="es"?es:en)[monthIndex]||"";
}

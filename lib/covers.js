// Book covers are fetched by our server and kept inside the encrypted workspace,
// so the browser never tells Open Library which book someone is reading.
export const MAX_COVER_CHARS=60000;
export const validCoverData=v=>typeof v==="string"&&v.length<=MAX_COVER_CHARS&&/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(v);
export const coverId=v=>Number.isInteger(Number(v))&&Number(v)>0&&Number(v)<1e12?Number(v):0;
export function normalizeIsbn(v){const s=String(v||"").replace(/[\s-]/g,"").toUpperCase();return /^(?:\d{9}[\dX]|97[89]\d{10})$/.test(s)?s:""}
/** Cover id or ISBN behind a catalogue URL saved by earlier versions. */
export function coverReference(url){
 const m=/^https:\/\/covers\.openlibrary\.org\/b\/(id|isbn)\/([0-9Xx-]+)-[SML]\.jpg/.exec(String(url||""));
 if(!m)return null;
 if(m[1]==="id")return coverId(m[2])?{coverId:coverId(m[2])}:null;
 return normalizeIsbn(m[2])?{isbn:normalizeIsbn(m[2])}:null;
}
export const coverUrl=id=>"https://covers.openlibrary.org/b/id/"+id+"-L.jpg?default=false";

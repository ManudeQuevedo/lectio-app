// Server side of the catalogue. Nothing here logs a query, an ISBN or who asked.
import {searchBooks} from "./reading.js";
import {coverId,normalizeIsbn,validCoverData,MAX_COVER_CHARS} from "./covers.js";

const AGENT={"User-Agent":"Melior book catalogue (+https://melior.live)"};
const text=(v,max)=>typeof v==="string"?v.slice(0,max):"";

export async function bookEditions(work,fetcher=fetch){
 const match=/^(?:\/works\/)?(OL\d+W)$/.exec(String(work||""));
 if(!match)throw Error("invalid_work");
 const response=await fetcher("https://openlibrary.org/works/"+match[1]+"/editions.json?limit=50",{headers:AGENT,signal:AbortSignal.timeout(10000)});
 if(!response.ok)throw Error("catalogue_unavailable");
 const data=await response.json();
 return (Array.isArray(data.entries)?data.entries:[]).map(e=>({
  key:text(e.key,40),title:text(e.title,200),
  isbn:normalizeIsbn(e.isbn_13?.[0]||e.isbn_10?.[0]),
  coverId:coverId(e.covers?.find(c=>c>0)),
  publisher:text(e.publishers?.[0],120),published:text(e.publish_date,40),
  pages:Number.isInteger(e.number_of_pages)&&e.number_of_pages>0?e.number_of_pages:"",
  language:text(e.languages?.[0]?.key,30).replace("/languages/","")
 })).filter(e=>e.key&&(e.isbn||e.coverId))
  // Editions with a cover come first; the order within each group is the catalogue's.
  .sort((a,b)=>Boolean(b.coverId)-Boolean(a.coverId)).slice(0,20);
}

/** Returns the image as a data URL, or "" when the catalogue has none. */
export async function coverImage({coverId:id,isbn},fetcher=fetch){
 const paths=[coverId(id)&&"id/"+coverId(id),normalizeIsbn(isbn)&&"isbn/"+normalizeIsbn(isbn)].filter(Boolean);
 if(!paths.length)throw Error("invalid_cover");
 // Medium first choice: the whole workspace is re-encrypted on every save.
 for(const path of paths){
  for(const size of ["M","S"]){
   const response=await fetcher("https://covers.openlibrary.org/b/"+path+"-"+size+".jpg?default=false",{headers:AGENT,signal:AbortSignal.timeout(10000)});
   if(response.status===404)break;
   if(!response.ok)throw Error("catalogue_unavailable");
   const type=(response.headers.get("content-type")||"").split(";")[0];
   const bytes=Buffer.from(await response.arrayBuffer());
   const data="data:"+type+";base64,"+bytes.toString("base64");
   if(data.length<=MAX_COVER_CHARS&&validCoverData(data))return data;
  }
 }
 return "";
}

export async function catalogueRequest(body,fetcher){
 if(body?.action==="search"){
  const q=text(body.q,200).trim();
  if(q.length<3)throw Error("invalid_query");
  return {results:await searchBooks(q,AbortSignal.timeout(10000),fetcher)};
 }
 if(body?.action==="editions")return {editions:await bookEditions(body.work,fetcher)};
 if(body?.action==="cover")return {data:await coverImage(body,fetcher)};
 throw Error("invalid_action");
}

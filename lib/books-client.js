async function call(token,body,signal){
 const response=await fetch("/api/books",{method:"POST",signal,headers:{"Content-Type":"application/json",...(token?{Authorization:"Bearer "+token}:{})},body:JSON.stringify(body)});
 if(!response.ok)throw Error("No se pudo consultar Open Library.");
 return response.json();
}
export const findBooks=async(token,q,signal)=>(await call(token,{action:"search",q},signal)).results;
export const findEditions=async(token,work,signal)=>(await call(token,{action:"editions",work},signal)).editions;
export const fetchCover=async(token,ref,signal)=>(await call(token,{action:"cover",...ref},signal)).data;

/** Shrinks a picture chosen by the person so it fits inside the vault. */
export async function imageFileToCover(file,maxChars){
 const bitmap=await createImageBitmap(file);
 for(const [width,quality] of [[360,.82],[240,.75],[180,.65]]){
  const scale=Math.min(1,width/bitmap.width),canvas=document.createElement("canvas");
  canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
  canvas.getContext("2d").drawImage(bitmap,0,0,canvas.width,canvas.height);
  const data=canvas.toDataURL("image/jpeg",quality);
  if(data.length<=maxChars)return data;
 }
 throw Error("too_large");
}

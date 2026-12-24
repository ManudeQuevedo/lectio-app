// The profile photo stays on this device, per account, as on iPhone. It is never uploaded.
export const photoKey=userId=>"melior-avatar:"+userId;
export const PHOTO_EVENT="melior-avatar";
export function readPhoto(userId){
 try{const value=localStorage.getItem(photoKey(userId));return value?.startsWith("data:image/jpeg;base64,")?value:""}catch{return ""}
}
export function writePhoto(userId,data){
 if(data)localStorage.setItem(photoKey(userId),data);else localStorage.removeItem(photoKey(userId));
 window.dispatchEvent(new Event(PHOTO_EVENT));
}
// Centered square, 600 px at most.
export function squareCrop(width,height){
 const source=Math.min(width,height);
 return {sx:(width-source)/2,sy:(height-source)/2,source,size:Math.min(600,source)};
}
export async function photoFromFile(file){
 if(!file?.type.startsWith("image/")||file.size>20*1024*1024)throw Error("invalid image");
 const bitmap=await createImageBitmap(file,{imageOrientation:"from-image"});
 const {sx,sy,source,size}=squareCrop(bitmap.width,bitmap.height);
 const canvas=document.createElement("canvas");canvas.width=canvas.height=size;
 canvas.getContext("2d").drawImage(bitmap,sx,sy,source,source,0,0,size,size);
 bitmap.close();
 return canvas.toDataURL("image/jpeg",.85);
}

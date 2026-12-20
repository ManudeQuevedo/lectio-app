import {validState} from "./reading.js";
import {isEncryptedState} from "./crypto.js";
const TABLE="lectio_account_state";
export const draftKey=id=>"lectio-cloud-draft-v1:"+id;
async function open(state,cipher){
  if(isEncryptedState(state)){if(!cipher)throw Error("Tu biblioteca está cifrada. Desbloquéala para continuar.");try{return await cipher.decryptState(state)}catch{throw Error("No se pudo descifrar tu biblioteca con esta clave.")}}
  return state;
}
export async function readState(client,id,cipher){
  const {data,error}=await client.from(TABLE).select("user_id,state,revision").eq("user_id",id).maybeSingle();
  if(error)throw error;
  if(!data)return data;
  if(data.user_id!==id)throw Error("El estado remoto no pertenece a esta cuenta.");
  const state=await open(data.state,cipher);
  if(!validState(state))throw Error("El estado remoto no tiene un formato compatible.");
  return {...data,state,encrypted:isEncryptedState(data.state)};
}
export async function initializeState(client,id,state,cipher){
  const payload=cipher?await cipher.encryptState(state):state;
  const {data,error}=await client.from(TABLE).insert({user_id:id,state:payload}).select("user_id,state,revision").single();
  if(error?.code==="23505")return readState(client,id,cipher);
  if(error)throw error;
  if(data?.user_id!==id)throw Error("El estado remoto no pertenece a esta cuenta.");
  const opened=await open(data.state,cipher);
  if(!validState(opened))throw Error("El estado remoto no tiene un formato compatible.");
  return {...data,state:opened,encrypted:Boolean(cipher)};
}
export async function saveState(client,id,state,revision,cipher){
  if(!validState(state))throw Error("Estado no válido.");
  const payload=cipher?await cipher.encryptState(state):state;
  const {data,error}=await client.from(TABLE).update({state:payload}).eq("user_id",id).eq("revision",revision).select("user_id,revision").maybeSingle();
  if(error)throw error;
  if(!data){const e=Error("Hay una versión más reciente en otro dispositivo.");e.code="CONFLICT";throw e;}
  if(data.user_id!==id)throw Error("El estado remoto no pertenece a esta cuenta.");
  return data.revision;
}
export function readDraft(id){try{const d=JSON.parse(localStorage.getItem(draftKey(id)));return d&&validState(d.state)&&Number.isInteger(d.revision)?d:null}catch{return null}}
export function storeDraft(id,state,revision){localStorage.setItem(draftKey(id),JSON.stringify({state,revision}))}
export function clearDraft(id){localStorage.removeItem(draftKey(id))}

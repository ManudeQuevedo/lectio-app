import {validState} from "./reading.js";
const TABLE="lectio_account_state";
export const draftKey=id=>"lectio-cloud-draft-v1:"+id;
export async function readState(client,id){
  const {data,error}=await client.from(TABLE).select("user_id,state,revision").eq("user_id",id).maybeSingle();
  if(error)throw error;
  if(data&&(data.user_id!==id||!validState(data.state)))throw Error("El estado remoto no tiene un formato compatible.");
  return data;
}
export async function initializeState(client,id,state){
  const {data,error}=await client.from(TABLE).insert({user_id:id,state}).select("user_id,state,revision").single();
  if(error?.code==="23505")return readState(client,id);
  if(error)throw error;
  if(data?.user_id!==id||!validState(data.state))throw Error("El estado remoto no tiene un formato compatible.");
  return data;
}
export async function saveState(client,id,state,revision){
  if(!validState(state))throw Error("Estado no válido.");
  const {data,error}=await client.from(TABLE).update({state}).eq("user_id",id).eq("revision",revision).select("user_id,revision").maybeSingle();
  if(error)throw error;
  if(!data){const e=Error("Hay una versión más reciente en otro dispositivo.");e.code="CONFLICT";throw e;}
  if(data.user_id!==id)throw Error("El estado remoto no pertenece a esta cuenta.");
  return data.revision;
}
export function readDraft(id){try{const d=JSON.parse(localStorage.getItem(draftKey(id)));return d&&validState(d.state)&&Number.isInteger(d.revision)?d:null}catch{return null}}
export function storeDraft(id,state,revision){localStorage.setItem(draftKey(id),JSON.stringify({state,revision}))}
export function clearDraft(id){localStorage.removeItem(draftKey(id))}

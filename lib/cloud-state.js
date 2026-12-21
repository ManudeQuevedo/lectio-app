import {validState} from "./reading.js";
import {isEncryptedState} from "./crypto.js";
const TABLE="lectio_account_state";
export const draftKey=id=>"lectio-cloud-draft-v1:"+id;
function requireCipher(cipher){
  if(!cipher||typeof cipher.encryptState!=="function"||typeof cipher.decryptState!=="function")throw Error("Desbloquea tu bóveda cifrada para continuar.");
}
async function open(state,cipher){
  if(isEncryptedState(state)){try{return await cipher.decryptState(state)}catch{throw Error("No se pudo descifrar tu biblioteca con esta clave.")}}
  // Only legacy snapshots may be read unencrypted. The caller must persist
  // their encrypted replacement before making the workspace available.
  if(state?.enc!==undefined||!validState(state))throw Error("El estado remoto no tiene un formato compatible.");
  return state;
}
export async function readState(client,id,cipher){
  requireCipher(cipher);
  const {data,error}=await client.from(TABLE).select("user_id,state,revision").eq("user_id",id).maybeSingle();
  if(error)throw error;
  if(!data)return data;
  if(data.user_id!==id)throw Error("El estado remoto no pertenece a esta cuenta.");
  const state=await open(data.state,cipher);
  if(!validState(state))throw Error("El estado remoto no tiene un formato compatible.");
  return {...data,state,encrypted:isEncryptedState(data.state)};
}
export async function initializeState(client,id,state,cipher){
  requireCipher(cipher);
  if(!validState(state))throw Error("Estado no válido.");
  const payload=await cipher.encryptState(state);
  if(!isEncryptedState(payload))throw Error("No se pudo cifrar tu biblioteca.");
  const {data,error}=await client.from(TABLE).insert({user_id:id,state:payload}).select("user_id,state,revision").single();
  if(error?.code==="23505")return readState(client,id,cipher);
  if(error)throw error;
  if(data?.user_id!==id)throw Error("El estado remoto no pertenece a esta cuenta.");
  if(!isEncryptedState(data.state))throw Error("El estado remoto no tiene un formato compatible.");
  const opened=await open(data.state,cipher);
  if(!validState(opened))throw Error("El estado remoto no tiene un formato compatible.");
  return {...data,state:opened,encrypted:true};
}
export async function saveState(client,id,state,revision,cipher){
  requireCipher(cipher);
  if(!validState(state))throw Error("Estado no válido.");
  const payload=await cipher.encryptState(state);
  if(!isEncryptedState(payload))throw Error("No se pudo cifrar tu biblioteca.");
  const {data,error}=await client.from(TABLE).update({state:payload}).eq("user_id",id).eq("revision",revision).select("user_id,revision").maybeSingle();
  if(error)throw error;
  if(!data){const e=Error("Hay una versión más reciente en otro dispositivo.");e.code="CONFLICT";throw e;}
  if(data.user_id!==id)throw Error("El estado remoto no pertenece a esta cuenta.");
  return data.revision;
}
// Ciphertext-only drafts are bound to the account id and base revision *inside*
// the authenticated ciphertext. A legacy draft is migrated in place and never
// removed until the encrypted replacement has been written successfully.
export async function readDraft(id,cipher){
  requireCipher(cipher);
  const raw=localStorage.getItem(draftKey(id));
  if(!raw)return null;
  try{
    const d=JSON.parse(raw);
    if(isEncryptedState(d)){
      const opened=await cipher.decryptState(d);
      if(opened?.userId!==id||!validState(opened.state)||!Number.isInteger(opened.revision))throw Error();
      return {state:opened.state,revision:opened.revision};
    }
    if(!d||d.enc!==undefined||!validState(d.state)||!Number.isInteger(d.revision))throw Error();
    await storeDraft(id,d.state,d.revision,cipher);
    return {state:d.state,revision:d.revision};
  }catch{
    const error=Error("No se pudo abrir o cifrar el borrador local. Conservamos los datos para evitar pérdidas.");
    error.code="DRAFT";
    throw error;
  }
}
export async function storeDraft(id,state,revision,cipher){
  requireCipher(cipher);
  if(!validState(state)||!Number.isInteger(revision))throw Error("Estado no válido.");
  const encrypted=await cipher.encryptState({userId:id,state,revision});
  if(!isEncryptedState(encrypted))throw Error("No se pudo cifrar tu biblioteca.");
  localStorage.setItem(draftKey(id),JSON.stringify(encrypted));
}
export function clearDraft(id){localStorage.removeItem(draftKey(id))}

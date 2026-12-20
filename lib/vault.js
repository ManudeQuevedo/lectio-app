import {encryptJSON,decryptJSON,encryptText,decryptText,isEncryptedState,isEncryptedText} from "./crypto.js";
const TABLE="lectio_vault";
const COLUMNS="version,kdf_salt,kdf_iterations,wrapped_key,recovery_salt,recovery_iterations,recovery_wrapped_key";
export async function readVault(client,userId){const {data,error}=await client.from(TABLE).select(COLUMNS).eq("user_id",userId).maybeSingle();if(error)throw error;return data}
export async function createVaultRecord(client,userId,record){const {error}=await client.from(TABLE).insert({user_id:userId,...record});if(error)throw error}
export async function updateVaultRecord(client,userId,record){const {version,kdf_salt,kdf_iterations,wrapped_key,recovery_salt,recovery_iterations,recovery_wrapped_key}=record;const {error}=await client.from(TABLE).update({version,kdf_salt,kdf_iterations,wrapped_key,recovery_salt,recovery_iterations,recovery_wrapped_key}).eq("user_id",userId);if(error)throw error}
export async function deleteVaultRecord(client,userId){const {error}=await client.rpc("lectio_reset_vault");if(error)throw error}
/** Small facade handed to components: everything that touches the server goes through it. */
export function makeCipher(key){
 return {
  key,
  encryptState:value=>encryptJSON(key,value),
  decryptState:value=>isEncryptedState(value)?decryptJSON(key,value):value,
  encryptText:value=>encryptText(key,value),
  decryptText:async value=>{if(!isEncryptedText(value))return value;try{return await decryptText(key,value)}catch{return ""}},
  encryptObject:value=>encryptJSON(key,value),
  decryptObject:value=>decryptJSON(key,value)
 };
}

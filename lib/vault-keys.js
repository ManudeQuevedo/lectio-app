// Re-wraps the existing data key on this device. Stored data is never re-encrypted.
import {unlockWithPassphrase,unlockWithRecovery,rewrapPassphrase,rewrapRecovery,validRecoveryKey} from "./crypto.js";

/** Extractable data key from either current secret; throws code "SECRET" otherwise. */
export async function openDataKey(record,secret){
 try{return await unlockWithPassphrase(record,secret,true)}catch{}
 if(validRecoveryKey(secret))try{return await unlockWithRecovery(record,secret,true)}catch{}
 throw Object.assign(Error("Wrong secret"),{code:"SECRET"});
}
export async function changePassphrase(record,secret,next,iterations){
 return rewrapPassphrase(record,await openDataKey(record,secret),next,iterations);
}
export async function renewRecoveryKey(record,secret,iterations){
 return rewrapRecovery(record,await openDataKey(record,secret),iterations);
}

// End-to-end encryption primitives (WebCrypto only, no dependencies).
// Works in browsers, the service worker and Node >= 20 (globalThis.crypto).
//
// Model: each account has one random AES-256-GCM data key (DEK). The DEK never
// leaves the device unencrypted. It is stored on the server twice, wrapped by:
//   1. a key derived from the user's encryption passphrase (PBKDF2-SHA-256), and
//   2. a key derived from a one-time recovery key shown to the user once.
// The intended storage format is ciphertext; this does not protect against
// compromised client code or device, or an operator who can replace the client.
const subtle=()=>globalThis.crypto.subtle;
const enc=new TextEncoder(),dec=new TextDecoder();
export const PASSPHRASE_ITERATIONS=600000;
export const RECOVERY_ITERATIONS=100000;
export const TEXT_PREFIX="enc:v1:";

export function toB64(bytes){const b=bytes instanceof Uint8Array?bytes:new Uint8Array(bytes);let s="";for(let i=0;i<b.length;i+=0x8000)s+=String.fromCharCode(...b.subarray(i,i+0x8000));return btoa(s).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}
export function fromB64(s){if(typeof s!=="string"||!/^[A-Za-z0-9_-]*$/.test(s))throw Error("Invalid encoding");const bin=atob(s.replace(/-/g,"+").replace(/_/g,"/")+"=".repeat((4-s.length%4)%4));const out=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)out[i]=bin.charCodeAt(i);return out}
export const randomBytes=n=>globalThis.crypto.getRandomValues(new Uint8Array(n));

/** Fresh extractable DEK (extractable only so it can be wrapped right after creation). */
export function generateDataKey(){return subtle().generateKey({name:"AES-GCM",length:256},true,["encrypt","decrypt"])}

export async function deriveWrappingKey(secret,salt,iterations){
 if(typeof secret!=="string"||!secret)throw Error("Missing secret");
 const base=await subtle().importKey("raw",enc.encode(secret.normalize("NFKC")),"PBKDF2",false,["deriveKey"]);
 return subtle().deriveKey({name:"PBKDF2",hash:"SHA-256",salt,iterations},base,{name:"AES-GCM",length:256},false,["wrapKey","unwrapKey"]);
}
export async function wrapDataKey(dek,kek){const iv=randomBytes(12);const ct=await subtle().wrapKey("raw",dek,kek,{name:"AES-GCM",iv});return toB64(iv)+"."+toB64(ct)}
/** Unwrap; a wrong passphrase fails the GCM tag check and throws. */
export async function unwrapDataKey(wrapped,kek,extractable=false){
 const [iv,ct]=String(wrapped).split(".");
 return subtle().unwrapKey("raw",fromB64(ct),kek,{name:"AES-GCM",iv:fromB64(iv)},{name:"AES-GCM",length:256},extractable,["encrypt","decrypt"]);
}

/** Recovery key: 160 random bits as 8 groups of base32 (no ambiguous characters). */
const ALPHABET="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export function generateRecoveryKey(){const bytes=randomBytes(20);let bits="";for(const b of bytes)bits+=b.toString(2).padStart(8,"0");const chars=bits.match(/.{5}/g).map(x=>ALPHABET[parseInt(x,2)]).join("");return chars.match(/.{4}/g).join("-")}
export function normalizeRecoveryKey(s){return String(s||"").toUpperCase().replace(/[^A-Z0-9]/g,"")}
export const validRecoveryKey=s=>/^[A-HJ-NP-Z2-9]{32}$/.test(normalizeRecoveryKey(s));

export async function encryptBytes(key,bytes){const iv=randomBytes(12);const ct=new Uint8Array(await subtle().encrypt({name:"AES-GCM",iv},key,bytes));return {iv:toB64(iv),ct:toB64(ct)}}
export async function decryptBytes(key,{iv,ct}){return new Uint8Array(await subtle().decrypt({name:"AES-GCM",iv:fromB64(iv)},key,fromB64(ct)))}

/** Stored shape for the account state column: {enc:1,v:1,iv,ct}. */
export const isEncryptedState=s=>Boolean(s&&typeof s==="object"&&Object.keys(s).length===4&&s.enc===1&&s.v===1&&typeof s.iv==="string"&&/^[A-Za-z0-9_-]{16}$/.test(s.iv)&&typeof s.ct==="string"&&/^[A-Za-z0-9_-]{22,20000000}$/.test(s.ct));
export async function encryptJSON(key,value){return {enc:1,v:1,...await encryptBytes(key,enc.encode(JSON.stringify(value)))}}
export async function decryptJSON(key,payload){if(!isEncryptedState(payload))throw Error("Not encrypted");return JSON.parse(dec.decode(await decryptBytes(key,payload)))}

/** Short strings (e.g. reminder titles) as "enc:v1:<iv>.<ct>". */
export const isEncryptedText=s=>typeof s==="string"&&s.startsWith(TEXT_PREFIX);
export async function encryptText(key,text){const {iv,ct}=await encryptBytes(key,enc.encode(String(text)));return TEXT_PREFIX+iv+"."+ct}
export async function decryptText(key,value){if(!isEncryptedText(value))return value;const [iv,ct]=value.slice(TEXT_PREFIX.length).split(".");return dec.decode(await decryptBytes(key,{iv,ct}))}

/**
 * Creates the server-side vault record for a new passphrase.
 * Returns the record (ciphertext only), the recovery key to show once, and the DEK.
 */
export async function createVault(passphrase,{iterations=PASSPHRASE_ITERATIONS,recoveryIterations=RECOVERY_ITERATIONS,dek}={}){
 const key=dek||await generateDataKey(),recoveryKey=generateRecoveryKey();
 const salt=randomBytes(16),recoverySalt=randomBytes(16);
 const record={version:1,kdf_salt:toB64(salt),kdf_iterations:iterations,wrapped_key:await wrapDataKey(key,await deriveWrappingKey(passphrase,salt,iterations)),recovery_salt:toB64(recoverySalt),recovery_iterations:recoveryIterations,recovery_wrapped_key:await wrapDataKey(key,await deriveWrappingKey(normalizeRecoveryKey(recoveryKey),recoverySalt,recoveryIterations))};
 return {record,recoveryKey,key};
}
export async function unlockWithPassphrase(record,passphrase,extractable=false){return unwrapDataKey(record.wrapped_key,await deriveWrappingKey(passphrase,fromB64(record.kdf_salt),record.kdf_iterations),extractable)}
export async function unlockWithRecovery(record,recoveryKey,extractable=false){return unwrapDataKey(record.recovery_wrapped_key,await deriveWrappingKey(normalizeRecoveryKey(recoveryKey),fromB64(record.recovery_salt),record.recovery_iterations),extractable)}
/** Re-wraps an extractable DEK with a new passphrase (keeps the recovery wrapping). */
export async function rewrapPassphrase(record,dek,passphrase,iterations=PASSPHRASE_ITERATIONS){const salt=randomBytes(16);return {...record,kdf_salt:toB64(salt),kdf_iterations:iterations,wrapped_key:await wrapDataKey(dek,await deriveWrappingKey(passphrase,salt,iterations))}}
/** Issues a new recovery key for an extractable DEK (invalidates the previous one). */
export async function rewrapRecovery(record,dek,iterations=RECOVERY_ITERATIONS){const recoveryKey=generateRecoveryKey(),salt=randomBytes(16);return {record:{...record,recovery_salt:toB64(salt),recovery_iterations:iterations,recovery_wrapped_key:await wrapDataKey(dek,await deriveWrappingKey(normalizeRecoveryKey(recoveryKey),salt,iterations))},recoveryKey}}
/** Copies an extractable DEK into a non-extractable one for at-rest caching on the device. */
export async function lockDown(dek){const raw=await subtle().exportKey("raw",dek);try{return await subtle().importKey("raw",raw,{name:"AES-GCM",length:256},false,["encrypt","decrypt"])}finally{new Uint8Array(raw).fill(0)}}
export const validPassphrase=s=>typeof s==="string"&&s.normalize("NFKC").length>=16&&s.length<=256;

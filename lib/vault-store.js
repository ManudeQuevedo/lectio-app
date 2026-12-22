// Device-local key cache. The unwrapped data key is stored as a NON-extractable
// CryptoKey in IndexedDB: scripts on this origin can use it to encrypt/decrypt,
// but nobody (including this app) can export the raw key bytes. The service
// worker reads the same record to decrypt reminder titles inside notifications.
// Database layout is mirrored in public/sw.js; keep both in sync.
const DB="lectio-vault",STORE="keys",ID="active";
function open(){return new Promise((resolve,reject)=>{const req=indexedDB.open(DB,1);req.onupgradeneeded=()=>req.result.createObjectStore(STORE);req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
async function tx(mode,fn){const db=await open();try{return await new Promise((resolve,reject)=>{const t=db.transaction(STORE,mode);const r=fn(t.objectStore(STORE));t.oncomplete=()=>resolve(r?.result);t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error)})}finally{db.close()}}
export const keystoreAvailable=()=>typeof indexedDB!=="undefined";
// `stamp` identifies the vault the key belongs to, so a key cached before a reset is not reused.
export async function loadDeviceRecord(userId){if(!keystoreAvailable())return null;try{const rec=await tx("readonly",s=>s.get(ID));return rec&&rec.userId===userId&&rec.key?rec:null}catch{return null}}
export async function saveDeviceKey(userId,key,language="en",stamp=""){if(!keystoreAvailable())return;await tx("readwrite",s=>s.put({userId,key,language,stamp,savedAt:Date.now()},ID))}
export async function setDeviceLanguage(language){if(!keystoreAvailable())return;try{const rec=await tx("readonly",s=>s.get(ID));if(rec)await tx("readwrite",s=>s.put({...rec,language},ID))}catch{}}
export async function forgetDeviceKey(){if(!keystoreAvailable())return;try{await tx("readwrite",s=>s.delete(ID))}catch{}}

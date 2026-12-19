// Necessary storage is independent of optional device preferences. No analytics or ads.
export const COOKIE_KEY="melior-cookie-choice-v2";
export const OPTIONAL_KEYS=["melior-ambient-enabled","lectio-sidebar","melior-density"];
export const CONSENT_EVENT="melior-consent-changed";
export function readConsent(storage){
 try{storage??=globalThis.localStorage;const v=JSON.parse(storage.getItem(COOKIE_KEY));return v?.version===2&&typeof v.preferences==="boolean"?{version:2,preferences:v.preferences}:null}catch{return null}
}
export function clearOptionalPreferences(storage){
 try{storage??=globalThis.localStorage;for(const key of OPTIONAL_KEYS)storage.removeItem(key)}catch{}
}
export function saveConsent(preferences,storage){
 const value={version:2,preferences:preferences===true};
 if(!value.preferences)clearOptionalPreferences(storage);
 try{storage??=globalThis.localStorage;storage.setItem(COOKIE_KEY,JSON.stringify(value))}catch{}
 return value;
}
export function readOptionalPreference(key,storage){
 if(!OPTIONAL_KEYS.includes(key)||!readConsent(storage)?.preferences)return null;
 try{storage??=globalThis.localStorage;return storage.getItem(key)}catch{return null}
}
export function writeOptionalPreference(key,value,storage){
 if(!OPTIONAL_KEYS.includes(key)||!readConsent(storage)?.preferences)return false;
 try{storage??=globalThis.localStorage;storage.setItem(key,value);return true}catch{return false}
}

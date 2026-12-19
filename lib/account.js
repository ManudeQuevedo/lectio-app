export function normalizeUsername(s){return typeof s==="string"?s.trim().toLowerCase():""}
export function validUsername(s){return /^[a-z0-9][a-z0-9_.-]{2,29}$/.test(s)}
export const validTotp=s=>/^\d{6}$/.test(s);
export const requiresMfa=(levels)=>levels?.nextLevel==="aal2"&&levels?.currentLevel!=="aal2";

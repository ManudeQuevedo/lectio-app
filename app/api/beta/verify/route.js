import {adminClient,bodyOf,hashToken,reply} from "@/lib/beta-server";
export const runtime="nodejs";
export async function POST(req){try{const {token}=await bodyOf(req);if(typeof token!=="string"||!/^[A-Za-z0-9_-]{43}$/.test(token))return reply({ok:false},400);const {data,error}=await adminClient().rpc("melior_beta_verify",{p_hash:hashToken(token)});return error?reply({ok:false},503):reply({ok:Boolean(data)},data?200:400)}catch{return reply({ok:false},503)}}

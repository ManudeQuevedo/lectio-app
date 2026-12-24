// iOS plays Web Audio on the ringer channel, so the silent switch mutes it.
// "playback" moves it to the media channel, like a music player. Safari only; a no-op elsewhere.
export function setAudioSession(type,nav=globalThis.navigator){
 try{if(!nav?.audioSession)return false;nav.audioSession.type=type;return true}catch{return false}
}
// Must be called inside the tap. iOS can leave resume() pending forever, or resolve it
// while the context is still suspended or "interrupted": report that instead of waiting.
export async function resumeAudio(ctx,limit=3000){
 let timer;
 try{await Promise.race([ctx.resume(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error("Audio blocked")),limit)})])}
 finally{clearTimeout(timer)}
 if(ctx.state!=="running")throw Error("Audio blocked");
}

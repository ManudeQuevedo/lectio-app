import {renderCooperatively,toAudioBuffer} from "./film-audio.js";

// The worker owns the expensive synthesis. Transfer buffers instead of cloning them.
export function workerSoundtrack(rate,signal){
 return new Promise((resolve,reject)=>{
  let worker,timeout;
  const cleanup=()=>{clearTimeout(timeout);worker?.terminate();signal?.removeEventListener("abort",abort)};
  const fail=()=>{cleanup();reject(new Error("Soundtrack worker unavailable"))};
  const abort=()=>{cleanup();reject(new Error("Soundtrack cancelled"))};
  if(signal?.aborted){abort();return}
  try{
   worker=new Worker(new URL("./film-audio.worker.js",import.meta.url),{type:"module"});
   signal?.addEventListener("abort",abort,{once:true});
   worker.onmessage=({data})=>{if(data.error){fail();return}cleanup();resolve(data)};
   worker.onerror=fail;timeout=setTimeout(fail,30000);worker.postMessage({rate});
  }catch{fail()}
 });
}
export async function prepareSoundtrack(audio,cache,signal){
 const rate=audio.sampleRate;
 if(!cache.has(rate)){
  const task=workerSoundtrack(rate,signal).catch(error=>{if(signal?.aborted)throw error;return renderCooperatively(rate,undefined,signal)});
  cache.set(rate,task);task.catch(()=>{if(cache.get(rate)===task)cache.delete(rate)});
 }
 return toAudioBuffer(audio,await cache.get(rate));
}

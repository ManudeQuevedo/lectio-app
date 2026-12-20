// Original 120 BPM score, deterministic and independent of browser APIs.
export const FILM_SECONDS=40;
export const FILM_BPM=120;
const chords=[[48,55,60,64],[45,52,57,60],[53,60,65,69],[43,50,55,59]];
const frequencies=Object.fromEntries([...new Set(chords.flatMap(c=>[...c,...c.map(n=>n+12)]))].map(m=>[m,440*2**((m-69)/12)]));
export function createSoundtrackRenderer(rate){
 if(!Number.isInteger(rate)||rate<1000||rate>192000)throw new RangeError("Unsupported sample rate");
 const n=rate*FILM_SECONDS,left=new Float32Array(n),right=new Float32Array(n);let cursor=0,seed=841;
 function render(count=8192){
  const end=Math.min(n,cursor+count);
  for(let i=cursor;i<end;i++){
   const t=i/rate,beat=t*FILM_BPM/60,phase=(beat%1)*.5,eighth=(beat%0.5)*.5,chord=chords[Math.floor(beat/8)%4],fade=Math.min(1,t/.55,(FILM_SECONDS-t)/.9),kick=Math.sin(2*Math.PI*(48*phase+27*(1-Math.exp(-phase*35))/35))*Math.exp(-phase*19)*.13;
   seed=(seed*1664525+1013904223)>>>0;const noise=(seed/4294967296-.5)*Math.exp(-eighth*70)*.025;
   let pad=0;for(const m of chord)pad+=Math.sin(2*Math.PI*frequencies[m]*t)*.035;
   const note=chord[Math.floor(beat*2)%4]+12,pluck=(Math.sin(2*Math.PI*frequencies[note]*eighth)+.22*Math.sin(4*Math.PI*frequencies[note]*eighth))*Math.exp(-eighth*12)*.06;
   left[i]=(pad*.75+kick+noise+pluck)*fade;right[i]=(pad*.85+kick+noise-pluck*.12+pluck)*fade;
  }
  cursor=end;return cursor===n;
 }
 return {left,right,render};
}
export function renderSoundtrack(rate){const r=createSoundtrackRenderer(rate);r.render(rate*FILM_SECONDS);return {left:r.left,right:r.right}}
export function toAudioBuffer(audio,{left,right}){
 const buffer=audio.createBuffer(2,left.length,audio.sampleRate);
 buffer.getChannelData(0).set(left);buffer.getChannelData(1).set(right);return buffer;
}
export function makeSoundtrack(audio){return toAudioBuffer(audio,renderSoundtrack(audio.sampleRate))}
export async function renderCooperatively(rate,yieldTask=()=>new Promise(resolve=>setTimeout(resolve,0)),signal){
 const r=createSoundtrackRenderer(rate);
 while(true){if(signal?.aborted)throw new Error("Soundtrack cancelled");if(r.render())return {left:r.left,right:r.right};await yieldTask()}
}

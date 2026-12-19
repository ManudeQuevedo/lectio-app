import {renderSoundtrack} from "./film-audio.js";
self.onmessage=({data})=>{
 try{const {left,right}=renderSoundtrack(data.rate);self.postMessage({left,right},[left.buffer,right.buffer])}
 catch{self.postMessage({error:"Unable to synthesize audio"})}
};

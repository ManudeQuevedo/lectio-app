"use client";
import {useEffect,useRef,useState} from "react";
import WelcomePlayer from "@/components/welcome-player";
import {ArrowRight,Sun,Moon} from "lucide-react";
import {Button} from "@/components/ui/button";
import AmbientToggle from "@/components/ambient-audio";
import {usePreferences} from "@/components/preferences";
import {welcomeTitle,readRegistrationUsername} from "@/lib/welcome";
const firstName=v=>typeof v==="string"?v.trim().split(/\s+/)[0]||"":"";
export default function WelcomeIntro({client,user,gender,preferredUsername,preferredName,onFinish,onSignOut,issue}){
 const {language,theme,setLanguage,setTheme}=usePreferences(),es=language==="es",s=(en,sp)=>es?sp:en;
 const [username,setUsername]=useState(preferredUsername||""),[finished,setFinished]=useState(false);
 const finishLock=useRef(false);
 const displayName=user.user_metadata?.full_name||user.user_metadata?.name||"";
 useEffect(()=>{if(preferredUsername){setUsername(preferredUsername);return}let live=true;readRegistrationUsername(client,user.id).then(v=>{if(live)setUsername(v)}).catch(()=>{});return()=>{live=false}},[client,user.id,preferredUsername]);
 function finish(outcome){if(finishLock.current)return;finishLock.current=true;onFinish(outcome)}
 const label=welcomeTitle(language,gender,firstName(preferredName||displayName)||username);
 return <main className="onboarding-page welcome-page"><header className="launch-nav"><a href="/" aria-label="Melior"><span className="melior-vector melior-vector-full launch-logo"/></a><div className="launch-nav-actions"><button onClick={()=>setLanguage(es?"en":"es")}>{language.toUpperCase()}</button><AmbientToggle/><button aria-label={s("Change theme","Cambiar tema")} onClick={()=>setTheme(theme==="dark"?"light":"dark")}>{theme==="dark"?<Sun size={18}/>:<Moon size={18}/>}</button><button onClick={onSignOut}>{s("Sign out","Cerrar sesión")}</button></div></header>
 <section className="welcome-content" aria-labelledby="welcome-title">{issue}<div className="welcome-heading"><h1 id="welcome-title">{label}.</h1><p>{s("Thank you for giving yourself a moment and giving Melior a chance. Before entering your space, we invite you to watch this short introduction: why Melior exists, how to make it your own, and why the work of knowing yourself remains yours.","Gracias por dedicarte un momento y darle una oportunidad a Melior. Antes de entrar a tu espacio, te invitamos a ver esta breve introducción: por qué existe Melior, cómo hacerlo tuyo y por qué el trabajo de conocerte sigue siendo tuyo.")}</p></div>
 <WelcomePlayer title={label} onFinishedChange={setFinished}/>
 <div className="welcome-actions"><Button variant={finished?"default":"outline"} size="lg" onClick={()=>finish(finished?"completed":"skipped")}>{s("Enter my space","Entrar a mi espacio")}<ArrowRight size={17}/></Button>{!finished&&<p className="text-xs text-muted-foreground">{s("You can continue whenever you’re ready, even without watching the entire introduction.","Puedes continuar cuando quieras, aunque no termines de ver la introducción.")}</p>}</div></section></main>
}

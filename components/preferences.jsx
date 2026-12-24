"use client";
import {createContext,useContext,useEffect,useRef,useState} from "react";
import {flushSync} from "react-dom";
import {translate} from "@/lib/i18n";
import {keepPlace,localePath,pathLocale} from "@/lib/language-switch";
import {publicMetadata} from "@/lib/seo";
const Preferences=createContext({language:"en",theme:"light",t:v=>translate("en",v),setLanguage:()=>{},setTheme:()=>{}});
export function PreferencesProvider({children,fixedLanguage=null}){
 const [palette,setPalette]=useState("luminous");
 useEffect(()=>{document.documentElement.dataset.palette=palette},[palette]);
 const [language,setLanguageState]=useState(fixedLanguage||"en"),[theme,setThemeState]=useState("light"),[loaded,setLoaded]=useState(false);
 const explicitTheme=useRef(false);
 useEffect(()=>{
  let lang,mode;
  try{lang=localStorage.getItem("lectio-language");mode=localStorage.getItem("lectio-theme")}catch{}
  if(!fixedLanguage&&(lang==="es"||lang==="en"))setLanguageState(lang);
  const media=window.matchMedia?.("(prefers-color-scheme: dark)");
  explicitTheme.current=mode==="dark"||mode==="light";
  setThemeState(explicitTheme.current?mode:media?.matches?"dark":"light");
  const onSystemTheme=e=>{if(!explicitTheme.current)setThemeState(e.matches?"dark":"light")};
  if(media?.addEventListener)media.addEventListener("change",onSystemTheme);
  else media?.addListener?.(onSystemTheme);
  setLoaded(true);
  return()=>{if(media?.removeEventListener)media.removeEventListener("change",onSystemTheme);else media?.removeListener?.(onSystemTheme)};
 },[fixedLanguage]);
 // Only the text changes: no navigation, no reload, and the reader stays where they were.
 function setLanguage(next){
  if(next!=="en"&&next!=="es")return;
  keepPlace(()=>flushSync(()=>setLanguageState(next)));
  const path=localePath(window.location.pathname,next);
  if(!path)return;
  // Next.js syncs its router with the native History API without refetching the page.
  window.history.replaceState(null,"",path+window.location.search+window.location.hash);
  try{document.title=publicMetadata(next,path.split("/")[2]||"home").title}catch{}
 }
 // Back and forward between entries of this page keep the text in step with the address.
 useEffect(()=>{
  const sync=()=>{const lang=pathLocale(window.location.pathname);if(lang)setLanguageState(lang)};
  window.addEventListener("popstate",sync);
  return()=>window.removeEventListener("popstate",sync);
 },[]);
 function setTheme(mode){
  if(mode!=="dark"&&mode!=="light")return;
  explicitTheme.current=true;setThemeState(mode);
  try{localStorage.setItem("lectio-theme",mode)}catch{}
 }
 useEffect(()=>{
  if(!loaded)return;
  document.documentElement.lang=language;document.documentElement.dataset.theme=theme;
  try{localStorage.setItem("lectio-language",language)}catch{}
 },[language,theme,loaded]);
 return <Preferences.Provider value={{language,theme,palette,setPalette,setLanguage,setTheme,t:value=>translate(language,value)}}>{children}</Preferences.Provider>
}
export const usePreferences=()=>useContext(Preferences);


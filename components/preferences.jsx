"use client";
import {createContext,useContext,useEffect,useState} from "react";
import {translate} from "@/lib/i18n";
const Preferences=createContext({language:"en",theme:"light",t:v=>translate("en",v),setLanguage:()=>{},setTheme:()=>{}});
export function PreferencesProvider({children}){const [language,setLanguage]=useState("en"),[theme,setTheme]=useState("light"),[loaded,setLoaded]=useState(false);useEffect(()=>{try{const lang=localStorage.getItem("lectio-language"),mode=localStorage.getItem("lectio-theme");if(lang==="es"||lang==="en")setLanguage(lang);if(mode==="dark"||mode==="light")setTheme(mode)}catch{}setLoaded(true)},[]);useEffect(()=>{if(!loaded)return;document.documentElement.lang=language;document.documentElement.dataset.theme=theme;try{localStorage.setItem("lectio-language",language);localStorage.setItem("lectio-theme",theme)}catch{}},[language,theme,loaded]);return <Preferences.Provider value={{language,theme,setLanguage,setTheme,t:value=>translate(language,value)}}>{children}</Preferences.Provider>}
export const usePreferences=()=>useContext(Preferences);

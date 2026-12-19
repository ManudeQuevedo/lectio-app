import "./globals.css";
import {Newsreader,Inter} from "next/font/google";
import {PreferencesProvider} from "@/components/preferences";

const newsreader=Newsreader({subsets:["latin"],weight:["400","500","600","700"],style:["normal","italic"],variable:"--font-newsreader",display:"swap"});
const inter=Inter({subsets:["latin"],weight:["400","500","600","700"],variable:"--font-inter",display:"swap"});

export const metadata={title:"Melior — The Art of Becoming",description:"Your personal life system for knowledge, habits, gratitude and reflection",manifest:"/manifest.webmanifest",appleWebApp:{capable:true,statusBarStyle:"default",title:"Melior"},icons:{icon:[{url:"/favicon.png",type:"image/png",sizes:"64x64"},{url:"/favicon-light.png",type:"image/png",sizes:"64x64",media:"(prefers-color-scheme: light)"},{url:"/favicon-dark.png",type:"image/png",sizes:"64x64",media:"(prefers-color-scheme: dark)"}],apple:[{url:"/apple-touch-icon.png",type:"image/png",sizes:"180x180"}]}};
export const viewport={themeColor:"#f0f2f3",width:"device-width",initialScale:1};

const themeInitScript=`try{var t=localStorage.getItem("lectio-theme"),l=localStorage.getItem("lectio-language");if(t==="dark"||t==="light")document.documentElement.dataset.theme=t;if(l==="es"||l==="en")document.documentElement.lang=l;}catch(e){}`;

export default function RootLayout({children}){
 return <html lang="en" data-theme="light" suppressHydrationWarning className={`${newsreader.variable} ${inter.variable}`}>
  <head><script dangerouslySetInnerHTML={{__html:themeInitScript}}/></head>
  <body><PreferencesProvider>{children}</PreferencesProvider></body>
 </html>;
}

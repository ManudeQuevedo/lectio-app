import "./globals.css";
import {Newsreader,Inter} from "next/font/google";
import CookieNotice from "@/components/cookie-notice";
import {AmbientProvider} from "@/components/ambient-audio";
import {PreferencesProvider} from "@/components/preferences";

const newsreader=Newsreader({subsets:["latin"],weight:["400","500","600","700"],style:["normal","italic"],variable:"--font-newsreader",display:"swap"});
const inter=Inter({subsets:["latin"],weight:["400","500","600","700"],variable:"--font-inter",display:"swap"});

export const metadata={title:"Melior — The Art of Becoming",description:"Your personal life system for knowledge, habits, gratitude and reflection",manifest:"/manifest.webmanifest",appleWebApp:{capable:true,statusBarStyle:"default",title:"Melior"},icons:{icon:[{url:"/melior-icon-luminous.svg",type:"image/svg+xml",sizes:"any"},{url:"/favicon.png",type:"image/png",sizes:"64x64"},{url:"/favicon-light.png",type:"image/png",sizes:"64x64",media:"(prefers-color-scheme: light)"},{url:"/favicon-dark.png",type:"image/png",sizes:"64x64",media:"(prefers-color-scheme: dark)"}],apple:[{url:"/apple-touch-icon.png?v=9",type:"image/png",sizes:"180x180"}]}};
export const viewport={themeColor:[{media:"(prefers-color-scheme: light)",color:"#f8f7f2"},{media:"(prefers-color-scheme: dark)",color:"#14232c"}],width:"device-width",initialScale:1};

const themeInitScript=`(function(){var t=null,l=null;try{t=localStorage.getItem("lectio-theme");l=localStorage.getItem("lectio-language");}catch(e){}if(t!=="dark"&&t!=="light")t=window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.dataset.theme=t;if(l==="es"||l==="en")document.documentElement.lang=l;})();`;

export default function RootLayout({children}){
 return <html lang="en" data-theme="light" suppressHydrationWarning className={`${newsreader.variable} ${inter.variable}`}>
  <head><script dangerouslySetInnerHTML={{__html:themeInitScript}}/></head>
  <body><PreferencesProvider><AmbientProvider>{children}<CookieNotice/></AmbientProvider></PreferencesProvider></body>
 </html>;
}

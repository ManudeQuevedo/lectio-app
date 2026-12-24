import "./globals.css";
import "./intentional.css";
import "./welcome.css";
import "./dark-polish.css";
import {headers} from "next/headers";
import {siteOrigin,isPreview} from "@/lib/seo";
import {Newsreader,Inter} from "next/font/google";
import CookieNotice from "@/components/cookie-notice";
import {AmbientProvider} from "@/components/ambient-audio";
import {PreferencesProvider} from "@/components/preferences";

// Not preloaded: on phones three font files competed with the first paint. Fallback metrics keep the layout still.
const newsreader=Newsreader({subsets:["latin"],weight:["400","500","600","700"],style:["normal","italic"],variable:"--font-newsreader",display:"swap",preload:false});
const inter=Inter({subsets:["latin"],weight:["400","500","600","700"],variable:"--font-inter",display:"swap",preload:false});

export const metadata={metadataBase:new URL(siteOrigin()),robots:isPreview()?{index:false,follow:false}:undefined,title:"Melior — The Art of Becoming",description:"Your personal life system for knowledge, habits, gratitude and reflection",manifest:"/manifest.webmanifest",appleWebApp:{capable:true,statusBarStyle:"default",title:"Melior"},icons:{icon:[{url:"/melior-icon-luminous.svg",type:"image/svg+xml",sizes:"any"},{url:"/favicon.png",type:"image/png",sizes:"64x64"},{url:"/favicon-light.png",type:"image/png",sizes:"64x64",media:"(prefers-color-scheme: light)"},{url:"/favicon-dark.png",type:"image/png",sizes:"64x64",media:"(prefers-color-scheme: dark)"}],apple:[{url:"/apple-touch-icon.png?v=9",type:"image/png",sizes:"180x180"}]}};
export const viewport={themeColor:[{media:"(prefers-color-scheme: light)",color:"#f8f7f2"},{media:"(prefers-color-scheme: dark)",color:"#14232c"}],width:"device-width",initialScale:1};

const themeInitScript=`(function(){var t=null;try{t=localStorage.getItem("lectio-theme");}catch(e){}if(t!=="dark"&&t!=="light")t=window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.dataset.theme=t;try{for(var i=0;i<localStorage.length;i++){if(/^sb-.+-auth-token/.test(localStorage.key(i))){document.documentElement.dataset.session="1";break}}}catch(e){}})();`;

export default async function RootLayout({children}){
 const headerLocale=(await headers()).get("x-melior-public-locale");
 const fixedLanguage=headerLocale==="es"||headerLocale==="en"?headerLocale:null;
 return <html lang={fixedLanguage||"en"} data-theme="light" suppressHydrationWarning className={`${newsreader.variable} ${inter.variable}`}>
  <head><script dangerouslySetInnerHTML={{__html:themeInitScript}}/></head>
  <body><PreferencesProvider fixedLanguage={fixedLanguage}><AmbientProvider>{children}<CookieNotice/></AmbientProvider></PreferencesProvider></body>
 </html>;
}

import "./globals.css";
import {PreferencesProvider} from "@/components/preferences";
export const metadata={title:"Lectio — Read. Reflect. Grow.",description:"Your personal reading library and reflective journal",manifest:"/manifest.webmanifest",appleWebApp:{capable:true,statusBarStyle:"default",title:"Lectio"},icons:{icon:[{url:"/icon.svg",type:"image/svg+xml"},{url:"/favicon-light.svg",type:"image/svg+xml",media:"(prefers-color-scheme: light)"},{url:"/favicon-dark.svg",type:"image/svg+xml",media:"(prefers-color-scheme: dark)"}],apple:"/icon.svg"}};
export const viewport={themeColor:"#f0f2f3",width:"device-width",initialScale:1};
export default function RootLayout({children}){return <html lang="en" suppressHydrationWarning><body><PreferencesProvider>{children}</PreferencesProvider></body></html>}

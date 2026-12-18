import "./globals.css";
import {PreferencesProvider} from "@/components/preferences";
export const metadata={title:"Lectio — Read. Reflect. Grow.",description:"Your personal reading library and reflective journal",manifest:"/manifest.webmanifest",appleWebApp:{capable:true,statusBarStyle:"default",title:"Lectio"},icons:{icon:"/icon.svg",apple:"/icon.svg"}};
export const viewport={themeColor:"#f7f5ef",width:"device-width",initialScale:1};
export default function RootLayout({children}){return <html lang="en" suppressHydrationWarning><body><PreferencesProvider>{children}</PreferencesProvider></body></html>}

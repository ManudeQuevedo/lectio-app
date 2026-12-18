import "./globals.css";
export const metadata={title:"Lectio — Tu vida entre páginas",description:"Tu biblioteca y diario personal de lectura",manifest:"/manifest.webmanifest",appleWebApp:{capable:true,statusBarStyle:"default",title:"Lectio"},icons:{icon:"/icon.svg",apple:"/icon.svg"}};
export const viewport={themeColor:"#182033",width:"device-width",initialScale:1};
export default function RootLayout({children}){return <html lang="es"><body>{children}</body></html>}

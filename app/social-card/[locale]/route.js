import {ImageResponse} from "next/og";
import {LOCALES} from "@/lib/seo";
export async function GET(_, {params}){
 const {locale}=await params;if(!LOCALES.includes(locale))return new Response(null,{status:404});
 const es=locale==="es";
 return new ImageResponse(<div style={{width:"100%",height:"100%",display:"flex",flexDirection:"column",justifyContent:"center",padding:"72px",background:"linear-gradient(135deg,#d1f4e5,#c6e1ee 55%,#f6deb1)",color:"#193642"}}><span style={{fontSize:56,fontWeight:700,letterSpacing:-3}}>melior</span><span style={{fontSize:70,letterSpacing:-2,marginTop:52,maxWidth:1060,lineHeight:1.12}}>{es?"Sé un poco mejor, un día a la vez.":"Become a little better, one day at a time."}</span><span style={{fontSize:26,marginTop:30,color:"#235e53"}}>{es?"Hábitos · Conocimiento · Reflexión":"Habits · Knowledge · Reflection"}</span><span style={{fontSize:22,marginTop:48}}>{es?"Beta pública gratuita · Por invitación":"Free public beta · By invitation"}</span></div>,{width:1200,height:630,headers:{"Cache-Control":"public, max-age=86400, stale-while-revalidate=604800"}});
}

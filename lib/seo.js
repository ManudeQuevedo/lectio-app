// Only public, non-account routes belong in the sitemap.
export const LOCALES=["en","es"];
export const DEFAULT_ORIGIN="https://melior.live";
export function siteOrigin(value=process.env.MELIOR_SITE_ORIGIN){
 try{const u=new URL(value||DEFAULT_ORIGIN);if(u.protocol==="https:"&&["melior.live","www.melior.live"].includes(u.hostname)&&!u.port&&!u.username&&!u.password&&u.pathname==="/"&&!u.search&&!u.hash)return u.origin}catch{}
 return DEFAULT_ORIGIN;
}
export const absolute=(path,origin=siteOrigin())=>new URL(path,origin).href;
export const isPreview=()=>Boolean(process.env.VERCEL_ENV&&process.env.VERCEL_ENV!=="production");
export const publicPaths=LOCALES.flatMap(lang=>["","/privacy","/terms","/manifesto"].map(suffix=>"/"+lang+suffix));
const copy={
 en:{home:["Melior | Personal growth, habits and self-reflection","Build habits, track reading and movement, and reflect in a private encrypted vault. Shape your life areas and personal reset. Free invitation-only beta. No AI."],privacy:["Privacy Notice | Melior","Learn how Melior handles personal data, browser preferences and your privacy rights."],terms:["Terms & Conditions | Melior","Read the terms for Melior’s free invitation-only beta and personal development platform."],manifesto:["Our manifesto | Melior","Why Melior exists: living with greater awareness, choosing what is within your reach and starting again without guilt."]},
 es:{home:["Melior | Desarrollo personal, hábitos y autoconocimiento","Construye hábitos, registra lectura y movimiento, y reflexiona en una bóveda cifrada. Personaliza tus áreas de vida y reinicio personal. Beta gratuita por invitación, sin IA."],privacy:["Aviso de privacidad | Melior","Conoce cómo Melior trata tus datos personales, preferencias del navegador y derechos de privacidad."],terms:["Términos y condiciones | Melior","Consulta los términos de la beta gratuita por invitación y de la plataforma de desarrollo personal Melior."],manifesto:["Nuestro manifiesto | Melior","Por qué existe Melior: vivir con mayor conciencia, elegir lo que está a tu alcance y volver a empezar sin culpa."]}
};
export function publicMetadata(lang="en",kind="home",origin=siteOrigin(),preview=isPreview()){
 const suffix=kind==="home"?"":"/"+kind;
 const [title,description]=copy[lang][kind];
 const canonical=absolute("/"+lang+suffix,origin);
 return {title,description,alternates:{canonical,languages:{en:absolute("/en"+suffix,origin),es:absolute("/es"+suffix,origin),"x-default":absolute("/en"+suffix,origin)}},robots:preview?{index:false,follow:false}:{index:true,follow:true},openGraph:{type:"website",siteName:"Melior",title,description,url:canonical,locale:lang==="es"?"es_MX":"en_US",alternateLocale:[lang==="es"?"en_US":"es_MX"],images:[{url:absolute("/social-card/"+lang,origin),width:1200,height:630,alt:"Melior — The Art of Becoming"}]},twitter:{card:"summary_large_image",title,description,images:[absolute("/social-card/"+lang,origin)]}};
}
export function publicSitemap(origin=siteOrigin()){
 return publicPaths.map(path=>{const suffix=path.slice(3);return {url:absolute(path,origin),alternates:{languages:{en:absolute("/en"+suffix,origin),es:absolute("/es"+suffix,origin),"x-default":absolute("/en"+suffix,origin)}}}});
}
export function productSchema(lang,origin=siteOrigin()){
 const url=absolute("/"+lang,origin),website=origin+"/#website",product=origin+"/#melior",publisher=origin+"/#studio";
 return {"@context":"https://schema.org","@graph":[{"@type":"Organization","@id":publisher,name:"Noctra Studio",url:"https://noctra.studio"},{"@type":"WebSite","@id":website,url:origin+"/",name:"Melior",publisher:{"@id":publisher},inLanguage:LOCALES},{"@type":"WebApplication","@id":product,name:"Melior",url,description:copy[lang].home[1],applicationCategory:"LifestyleApplication",operatingSystem:"Web",inLanguage:LOCALES,publisher:{"@id":publisher},isAccessibleForFree:true,offers:{"@type":"Offer",price:"0",priceCurrency:"USD",description:lang==="es"?"Beta pública gratuita por invitación":"Free public beta by invitation",url:absolute("/beta",origin)}},{"@type":"WebPage","@id":url+"#page",url,name:copy[lang].home[0],description:copy[lang].home[1],inLanguage:lang,isPartOf:{"@id":website},mainEntity:{"@id":product}}]};
}

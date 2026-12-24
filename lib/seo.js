import {questions} from "./landing-faq.js";
// Only public, non-account routes belong in the sitemap.
export const LOCALES=["en","es"];
export const DEFAULT_ORIGIN="https://melior.live";
export function siteOrigin(value=process.env.MELIOR_SITE_ORIGIN){
 try{const u=new URL(value||DEFAULT_ORIGIN);if(u.protocol==="https:"&&["melior.live","www.melior.live"].includes(u.hostname)&&!u.port&&!u.username&&!u.password&&u.pathname==="/"&&!u.search&&!u.hash)return u.origin}catch{}
 return DEFAULT_ORIGIN;
}
export const absolute=(path,origin=siteOrigin())=>new URL(path,origin).href;
export const isPreview=()=>Boolean(process.env.VERCEL_ENV&&process.env.VERCEL_ENV!=="production");
export const publicPaths=LOCALES.flatMap(lang=>["","/privacy","/terms","/security","/manifesto"].map(suffix=>"/"+lang+suffix));
const copy={
 en:{home:["Melior | Habit app with a private journal, no streak guilt","Habit app with a private journal in an encrypted vault. Pick habits back up without guilt, with life areas and a personal reset. Invite-only beta, 6 months free, no AI."],privacy:["Privacy Notice | Melior","Learn how Melior handles personal data, browser preferences and your privacy rights."],terms:["Terms & Conditions | Melior","Read the terms for Melior’s invitation-only beta and personal development platform."],security:["Security | Melior","How Melior encrypts your journal, what it cannot protect and what happens if you lose your keys."],manifesto:["Our manifesto | Melior","Why Melior exists: living with greater awareness, choosing what is within your reach and starting again without guilt."]},
 es:{home:["Melior | App de hábitos con diario privado y sin culpa","App de hábitos con diario en bóveda cifrada. Retoma tus hábitos sin culpa, con áreas de vida y reinicio personal. Beta por invitación, 6 meses gratis, sin IA."],privacy:["Aviso de privacidad | Melior","Conoce cómo Melior trata tus datos personales, preferencias del navegador y derechos de privacidad."],terms:["Términos y condiciones | Melior","Consulta los términos de la beta por invitación y de la plataforma de desarrollo personal Melior."],security:["Seguridad | Melior","Cómo cifra Melior tu diario, qué no puede proteger y qué pasa si pierdes tus claves."],manifesto:["Nuestro manifiesto | Melior","Por qué existe Melior: vivir con mayor conciencia, elegir lo que está a tu alcance y volver a empezar sin culpa."]}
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
 const es=lang==="es",url=absolute("/"+lang,origin),website=origin+"/#website",product=origin+"/#melior",publisher=origin+"/#studio";
 return {"@context":"https://schema.org","@graph":[{"@type":"Organization","@id":publisher,name:"Noctra Studio",url:"https://noctra.studio"},{"@type":"WebSite","@id":website,url:origin+"/",name:"Melior",publisher:{"@id":publisher},inLanguage:LOCALES},{"@type":"WebApplication","@id":product,name:"Melior",url,description:copy[lang].home[1],alternateName:es?"Melior, app de hábitos":"Melior habit app",applicationCategory:"LifestyleApplication",applicationSubCategory:es?"Seguimiento de hábitos y diario privado":"Habit tracker and private journal",featureList:es?["Hasta tres hábitos activos","Retomar un hábito después de fallar, sin contador de rachas","Diario privado cifrado en tu dispositivo","Lectura, bienestar, rituales y agenda opcionales","La app no usa IA"]:["Up to three active habits","Pick a habit back up after a miss, with no streak counter","Private journal encrypted on your device","Optional reading, wellbeing, rituals and agenda","No AI in the app"],screenshot:absolute("/landing/restart-"+lang+".webp",origin),image:absolute("/social-card/"+lang,origin),operatingSystem:"Web",inLanguage:LOCALES,publisher:{"@id":publisher},isAccessibleForFree:true,offers:{"@type":"Offer",price:"0",priceCurrency:"USD",description:lang==="es"?"Beta por invitación: 6 meses gratis, después 79 MXN al mes":"Invite-only beta: 6 months free, then MXN 79 a month",url:absolute("/beta",origin)}},{"@type":"WebPage","@id":url+"#page",url,name:copy[lang].home[0],description:copy[lang].home[1],inLanguage:lang,isPartOf:{"@id":website},mainEntity:{"@id":product}},{"@type":"FAQPage","@id":url+"#faq",inLanguage:lang,isPartOf:{"@id":url+"#page"},mainEntity:questions.map(([q,qs,a,sa])=>({"@type":"Question",name:es?qs:q,acceptedAnswer:{"@type":"Answer",text:es?sa:a}}))}]};
}

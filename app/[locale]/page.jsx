import {notFound} from "next/navigation";
import Landing from "@/components/landing";
import {LOCALES,publicMetadata,productSchema} from "@/lib/seo";
export async function generateMetadata({params}){
 const {locale}=await params;
 if(!LOCALES.includes(locale))notFound();
 return publicMetadata(locale);
}
export default async function Page({params}){
 const {locale}=await params;
 if(!LOCALES.includes(locale))notFound();
 const schema=JSON.stringify(productSchema(locale)).replace(/</g,"\\u003c");
 return <><script type="application/ld+json" dangerouslySetInnerHTML={{__html:schema}}/><Landing localized/></>;
}

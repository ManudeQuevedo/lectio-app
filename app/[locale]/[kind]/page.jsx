import {notFound} from "next/navigation";
import ChangesPage from "@/components/changes-page";
import FaqPage from "@/components/faq-page";
import LegalPage from "@/components/legal-page";
import Manifesto from "@/components/manifesto";
import Professionals from "@/components/professionals";
import {LOCALES,publicMetadata,faqSchema} from "@/lib/seo";
function validate(locale,kind){if(!LOCALES.includes(locale)||!["privacy","terms","security","manifesto","professionals","changes","faq"].includes(kind))notFound()}
export async function generateMetadata({params}){
 const {locale,kind}=await params;validate(locale,kind);return publicMetadata(locale,kind);
}
export default async function Page({params}){
 const {locale,kind}=await params;validate(locale,kind);if(kind==="professionals")return <Professionals/>;if(kind==="changes")return <ChangesPage/>;
  if(kind==="faq")return <><script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(faqSchema(locale)).replace(/</g,"\\u003c")}}/><FaqPage/></>;
  return kind==="manifesto"?<Manifesto/>:<LegalPage kind={kind} localized/>;
}

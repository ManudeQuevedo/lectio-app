import {notFound} from "next/navigation";
import ChangesPage from "@/components/changes-page";
import LegalPage from "@/components/legal-page";
import Manifesto from "@/components/manifesto";
import Professionals from "@/components/professionals";
import {LOCALES,publicMetadata} from "@/lib/seo";
function validate(locale,kind){if(!LOCALES.includes(locale)||!["privacy","terms","security","manifesto","professionals","changes"].includes(kind))notFound()}
export async function generateMetadata({params}){
 const {locale,kind}=await params;validate(locale,kind);return publicMetadata(locale,kind);
}
export default async function Page({params}){
 const {locale,kind}=await params;validate(locale,kind);if(kind==="professionals")return <Professionals/>;if(kind==="changes")return <ChangesPage/>;
  return kind==="manifesto"?<Manifesto/>:<LegalPage kind={kind} localized/>;
}

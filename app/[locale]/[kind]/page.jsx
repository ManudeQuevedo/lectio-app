import {notFound} from "next/navigation";
import LegalPage from "@/components/legal-page";
import Manifesto from "@/components/manifesto";
import {LOCALES,publicMetadata} from "@/lib/seo";
function validate(locale,kind){if(!LOCALES.includes(locale)||!["privacy","terms","security","manifesto"].includes(kind))notFound()}
export async function generateMetadata({params}){
 const {locale,kind}=await params;validate(locale,kind);return publicMetadata(locale,kind);
}
export default async function Page({params}){
 const {locale,kind}=await params;validate(locale,kind);return kind==="manifesto"?<Manifesto/>:<LegalPage kind={kind} localized/>;
}

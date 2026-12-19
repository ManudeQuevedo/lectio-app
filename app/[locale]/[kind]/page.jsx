import {notFound} from "next/navigation";
import LegalPage from "@/components/legal-page";
import {LOCALES,publicMetadata} from "@/lib/seo";
function validate(locale,kind){if(!LOCALES.includes(locale)||!["privacy","terms"].includes(kind))notFound()}
export async function generateMetadata({params}){
 const {locale,kind}=await params;validate(locale,kind);return publicMetadata(locale,kind);
}
export default async function Page({params}){
 const {locale,kind}=await params;validate(locale,kind);return <LegalPage kind={kind} localized/>;
}

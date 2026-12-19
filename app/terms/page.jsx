import {publicMetadata} from "@/lib/seo";
import LegalPage from "@/components/legal-page";
export const metadata=publicMetadata("en","terms");
export default function Terms(){return <LegalPage kind="terms"/>}

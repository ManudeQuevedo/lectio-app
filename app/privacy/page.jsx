import {publicMetadata} from "@/lib/seo";
import LegalPage from "@/components/legal-page";
export const metadata=publicMetadata("en","privacy");
export default function Privacy(){return <LegalPage kind="privacy"/>}

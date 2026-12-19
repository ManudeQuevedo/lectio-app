import BetaRequest from "@/components/beta-request";
export const dynamic="force-dynamic";
export default function Page(){return <BetaRequest siteKey={process.env.LECTIO_TURNSTILE_SITE_KEY||""}/>}

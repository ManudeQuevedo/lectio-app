import BetaRequest from "@/components/beta-request";
export const metadata={title:"Request beta access | Melior",description:"Request an invitation to Melior’s free public beta.",robots:{index:false,follow:true}};
export const dynamic="force-dynamic";
export default function Page(){return <BetaRequest siteKey={process.env.LECTIO_TURNSTILE_SITE_KEY||""}/>}

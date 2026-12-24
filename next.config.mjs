const production=process.env.NODE_ENV==="production";
const supabaseOrigin=(()=>{try{const url=new URL(process.env.NEXT_PUBLIC_SUPABASE_URL||process.env.NEXT_SUPABASE_URL||"https://ohkpasromsqeuhvzzqze.supabase.co");return url.protocol==="https:"?url.origin:null}catch{return null}})();
// Enforced by default. Landing, legal, beta pages and the product film were checked in a browser with zero violations.
// Set MELIOR_CSP_ENFORCE=false (and redeploy: headers are fixed at build) to fall back to report-only if a provider flow breaks.
// The runtime still uses inline Next.js scripts, so script-src keeps 'unsafe-inline' until nonces are adopted.
const csp=[
 "default-src 'self'",
 "base-uri 'self'",
 "object-src 'none'",
 "frame-ancestors 'none'",
 "form-action 'self' https://*.supabase.co",
 // 'wasm-unsafe-eval' only allows WebAssembly (the 3D anatomy models are meshopt-compressed), not JavaScript eval.
 "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' https://challenges.cloudflare.com"+(production?"":" 'unsafe-eval'"),
 "style-src 'self' 'unsafe-inline'",
 "img-src 'self' data: blob: https://*.googleusercontent.com",
 "font-src 'self' data:",
 "media-src 'self' blob:",
 "worker-src 'self' blob:",
 "frame-src https://challenges.cloudflare.com",
 "connect-src 'self' https://challenges.cloudflare.com https://www.googleapis.com"+(supabaseOrigin?" "+supabaseOrigin+" "+supabaseOrigin.replace("https:","wss:"):""),
].join("; ");
const globalHeaders=[
 {key:"X-Content-Type-Options",value:"nosniff"},
 {key:"X-Frame-Options",value:"DENY"},
 {key:"Referrer-Policy",value:"no-referrer"},
 {key:"Permissions-Policy",value:"camera=(), geolocation=(), microphone=(), payment=(), usb=(), accelerometer=(self), gyroscope=(self)"},
 {key:process.env.MELIOR_CSP_ENFORCE!=="false"?"Content-Security-Policy":"Content-Security-Policy-Report-Only",value:csp},
 ...(production?[{key:"Strict-Transport-Security",value:"max-age=31536000; includeSubDomains"}]:[]),
];
const noStore=[{key:"Cache-Control",value:"private, no-store, max-age=0"}];
const nextConfig={reactStrictMode:true,poweredByHeader:false,async headers(){return [
 {source:"/:path*",headers:globalHeaders},
 {source:"/api/:path*",headers:noStore},
 {source:"/admin/:path*",headers:noStore},
 {source:"/beta/:path*",headers:noStore},
 {source:"/",headers:noStore},
 {source:"/sw.js",headers:[{key:"Cache-Control",value:"no-cache, max-age=0, must-revalidate"}]},
]}};
export default nextConfig;

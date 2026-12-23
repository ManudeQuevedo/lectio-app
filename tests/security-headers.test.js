import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import nextConfig from "../next.config.mjs";
test("security headers restrict framing and private responses are not cacheable",async()=>{
 const rules=await nextConfig.headers();
 const global=rules.find(r=>r.source==="/:path*").headers;
 assert.equal(global.find(h=>h.key==="X-Frame-Options").value,"DENY");
 assert.equal(global.find(h=>h.key==="Referrer-Policy").value,"no-referrer");
 assert.equal(global.find(h=>h.key==="X-Content-Type-Options").value,"nosniff");
 assert.match(global.find(h=>h.key.startsWith("Content-Security-Policy")).value,/frame-ancestors 'none'/);
 for(const source of ["/","/admin/:path*","/api/:path*","/beta/:path*"])assert.match(rules.find(r=>r.source===source).headers[0].value,/no-store/);
});
test("service worker excludes private navigation and external covers from cache",()=>{
 const sw=readFileSync(new URL("../public/sw.js",import.meta.url),"utf8");
 assert.match(sw,/fetch\(r,\{cache:"no-store"\}\)/);
 assert.match(sw,/caches.match\("\/offline.html"\)/);
 assert.match(sw,/u.origin!==self.location.origin/);
 assert.match(sw,/no-store\|private/);
 assert.doesNotMatch(sw,/covers.openlibrary.org/);
});

test("CSP is enforced unless explicitly disabled",()=>{const cfg=readFileSync(new URL("../next.config.mjs",import.meta.url),"utf8");assert.match(cfg,/MELIOR_CSP_ENFORCE!=="false"\?"Content-Security-Policy"/)});

test("the browser is not allowed to contact the book catalogue directly",async()=>{
 const policy=(await nextConfig.headers()).find(r=>r.source==="/:path*").headers.find(h=>h.key.startsWith("Content-Security-Policy")).value;
 assert.doesNotMatch(policy,/openlibrary/);
});

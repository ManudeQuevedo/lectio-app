import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync,readdirSync} from "node:fs";
import {faqSchema,siteOrigin,publicMetadata,publicSitemap,productSchema,DEFAULT_ORIGIN} from "../lib/seo.js";
test("localized canonical and hreflang are reciprocal, with a stable default",()=>{
 for(const kind of ["home","privacy","terms","manifesto","professionals","changes","faq"]){
  const en=publicMetadata("en",kind,DEFAULT_ORIGIN,false);
  const es=publicMetadata("es",kind,DEFAULT_ORIGIN,false);
  assert.deepEqual(en.alternates.languages,es.alternates.languages);
  assert.equal(en.alternates.canonical,en.alternates.languages.en);
  assert.equal(es.alternates.canonical,es.alternates.languages.es);
  assert.equal(en.alternates.languages["x-default"],en.alternates.canonical);
  assert.notEqual(es.description,en.description);
  assert.equal(es.openGraph.locale,"es_MX");
 }
});
test("only the sixteen public bilingual pages are indexable in sitemap",()=>{
 const paths=publicSitemap().map(item=>new URL(item.url).pathname).sort();
 assert.deepEqual(paths,["/en","/en/changes","/en/faq","/en/manifesto","/en/privacy","/en/professionals","/en/security","/en/terms","/es","/es/changes","/es/faq","/es/manifesto","/es/privacy","/es/professionals","/es/security","/es/terms"]);
 assert.deepEqual(publicMetadata("en","home",DEFAULT_ORIGIN,true).robots,{index:false,follow:false});
});
test("canonical origin is restricted to Melior HTTPS domains",()=>{
 assert.equal(siteOrigin("https://melior.live"),"https://melior.live");
 assert.equal(DEFAULT_ORIGIN,"https://melior.live");
 for(const value of ["http://melior.live","https://evil.example","https://www.melior.live/beta","https://www.melior.live?x=1"])assert.equal(siteOrigin(value),DEFAULT_ORIGIN);
});
test("structured data describes the free invitation beta, not invented reviews",()=>{
 const graph=productSchema("es")["@graph"];
 const product=graph.find(x=>x["@type"]==="WebApplication");
 assert.equal(product.offers.price,"0");
 assert.match(product.description,/sin IA/);
 assert.equal(product.aggregateRating,undefined);
 assert.match(product.description,/áreas de vida/);
 assert.match(product.description,/reinicio personal/);
 const en=productSchema("en")["@graph"].find(x=>x["@type"]==="WebApplication");
 assert.match(en.description,/life areas/);assert.match(en.description,/personal reset/);
 assert.equal(graph.find(x=>x["@type"]==="WebPage").inLanguage,"es");
 assert.equal(graph.find(x=>x["@type"]==="FAQPage"),undefined);
 const faq=faqSchema("es");
 assert.equal(faq.mainEntity[0].name,"¿Qué es Melior?");assert.equal(faq.mainEntity.length,16);
});
test("all Supabase HTML mail templates have exactly one main landmark",()=>{
 const folder=new URL("../supabase/templates/",import.meta.url);
 const templates=readdirSync(folder).filter(x=>x.endsWith(".html"));
 assert.equal(templates.length,13);
 for(const filename of templates){
  const content=readFileSync(new URL(filename,folder),"utf8");
  assert.equal((content.match(/role="main"/g)||[]).length,1,filename);
  assert.ok(content.indexOf('role="main"')<content.indexOf("<h1"),filename);
 }
});

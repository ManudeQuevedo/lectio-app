import {absolute,isPreview} from "@/lib/seo";
export default function robots(){
 // Account/API content is never listed. Keep auth query pages crawlable so their noindex can be read.
 if(isPreview())return {rules:{userAgent:"*",disallow:"/"}};
 return {rules:{userAgent:"*",allow:"/",disallow:["/api/"]},sitemap:absolute("/sitemap.xml")};
}

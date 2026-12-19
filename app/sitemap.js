import {publicSitemap,isPreview} from "@/lib/seo";
export default function sitemap(){return isPreview()?[]:publicSitemap()}

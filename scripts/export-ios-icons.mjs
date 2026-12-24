// Writes the icon set into an iOS asset catalog as template vector images.
// Usage: node scripts/export-ios-icons.mjs <melior-ios>/Melior/Assets.xcassets
import {mkdirSync,rmSync,writeFileSync} from "node:fs";
import {join} from "node:path";
import {ICONS} from "../lib/icon-set.js";
const catalog=process.argv[2];
if(!catalog?.endsWith(".xcassets")){console.error("Pass the path to Assets.xcassets");process.exit(1)}
const folder=join(catalog,"Icons"),info={author:"xcode",version:1};
const json=value=>JSON.stringify(value,null,2)+"\n";
// Filled states, for selected or completed things.
const FILLED=["check-circle","plus-circle","play","star","square-check","user-circle"];
rmSync(folder,{recursive:true,force:true});mkdirSync(folder,{recursive:true});
writeFileSync(join(folder,"Contents.json"),json({info}));
function write(name,{line,wash,points},filled){
 const id="mi-"+name+(filled?"-fill":""),dir=join(folder,id+".imageset");
 mkdirSync(dir);
 const solid=name==="play"||name==="star";
 const body=wash?`<path d="${wash}" fill="#000" fill-opacity="${filled?".38":".14"}" stroke="none"/>\n`:"";
 const dots=points.map(([x,y,r])=>`<path d="M${x-r} ${y}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0Z" fill="#000" stroke="none"/>\n`).join("");
 writeFileSync(join(dir,id+".svg"),`<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">\n${body}<path d="${line}" fill="${filled&&solid?"#000":"none"}" stroke="#000" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>\n${dots}</svg>\n`);
 writeFileSync(join(dir,"Contents.json"),json({images:[{filename:id+".svg",idiom:"universal"}],info,properties:{"preserves-vector-representation":true,"template-rendering-intent":"template"}}));
}
for(const [name,drawing] of Object.entries(ICONS)){
 write(name,drawing,false);
 if(FILLED.includes(name))write(name,drawing,true);
}
console.log("Wrote "+(Object.keys(ICONS).length+FILLED.length)+" icons to "+folder);

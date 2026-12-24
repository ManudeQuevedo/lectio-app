// Rebuilds public/models/*.glb from the open-anatomy-3d package (CC BY 4.0, see public/models/ATTRIBUTION.md).
// Keeps skin, muscles, skeleton and eyes, and splits each upper arm into biceps (front) and triceps (back).
// Dev-only dependencies, install them outside the app:
//   npm i @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer three-mesh-bvh three@0.188.0 open-anatomy-3d@0.1.0
//   node scripts/build-anatomy-models.mjs <that node_modules dir> public/models
import {createRequire} from "node:module";
import {readFileSync} from "node:fs";
import path from "node:path";
const [modules,out]=process.argv.slice(2);
const require=createRequire(path.join(path.resolve(modules),"x.js"));
const load=name=>import(require.resolve(name));
const {NodeIO}=await load("@gltf-transform/core");
const {ALL_EXTENSIONS}=await load("@gltf-transform/extensions");
const {prune,dequantize,meshopt,weld,simplifyPrimitive}=await load("@gltf-transform/functions");
const {MeshoptDecoder,MeshoptEncoder,MeshoptSimplifier}=await load("meshoptimizer");
await MeshoptSimplifier.ready;await MeshoptDecoder.ready;await MeshoptEncoder.ready;
const root=path.dirname(require.resolve("open-anatomy-3d/catalog.json"));
const catalog=JSON.parse(readFileSync(path.join(root,"catalog.json"),"utf8"));
const keep=new Set(catalog.filter(e=>["skin","muscles","skeleton"].includes(e.system)).map(e=>e.key).concat("eye_l","eye_r"));
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({"meshopt.decoder":MeshoptDecoder,"meshopt.encoder":MeshoptEncoder});

// Connected pieces of a mesh, so whole muscles (not loose triangles) land on one side of the arm.
function components(prim){
 const index=prim.getIndices().getArray(),pos=prim.getAttribute("POSITION"),ids=new Map(),parent=[];
 const find=i=>{while(parent[i]!==i)i=parent[i]=parent[parent[i]];return i};
 const p=[0,0,0],at=v=>{pos.getElement(v,p);const k=p.map(n=>n.toFixed(4)).join();if(!ids.has(k)){ids.set(k,parent.length);parent.push(parent.length)}return ids.get(k)};
 const tris=[];
 for(let t=0;t<index.length;t+=3){const [a,b,c]=[0,1,2].map(j=>at(index[t+j]));parent[find(b)]=find(a);parent[find(c)]=find(a);tris.push([a,t])}
 const groups=new Map();
 for(const [a,t] of tris){const r=find(a);if(!groups.has(r))groups.set(r,[]);groups.get(r).push(index[t],index[t+1],index[t+2])}
 return [...groups.values()];
}
const THREE=await import(path.resolve(modules,"three/build/three.module.js"));
const {MeshBVH}=await import(path.resolve(modules,"three-mesh-bvh/src/index.js"));
const worldPoints=node=>{const scale=node.getScale(),shift=node.getTranslation(),pos=node.getMesh().listPrimitives()[0].getAttribute("POSITION"),p=[0,0,0];
 return Array.from({length:pos.getCount()},(_,i)=>{pos.getElement(i,p);return new THREE.Vector3(p[0]*scale[0]+shift[0],p[1]*scale[1]+shift[1],p[2]*scale[2]+shift[2])})};
// Principal axes of a point cloud, longest first (power iteration with deflation).
function axes(points,centre){
 const m=[0,0,0,0,0,0,0,0,0];
 for(const q of points){const d=[q.x-centre.x,q.y-centre.y,q.z-centre.z];for(let i=0;i<3;i++)for(let j=0;j<3;j++)m[i*3+j]+=d[i]*d[j]/points.length}
 return [0,1].map(()=>{let v=new THREE.Vector3(.3,1,.2);const M=new THREE.Matrix3().set(...m);for(let k=0;k<60;k++)v.applyMatrix3(M).normalize();
  const value=v.dot(v.clone().applyMatrix3(M));for(let i=0;i<3;i++)for(let j=0;j<3;j++)m[i*3+j]-=value*v.getComponent(i)*v.getComponent(j);return {v,value}});
}
const step=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
// Cosine-weighted directions on a hemisphere, fixed so rebuilds are identical.
const RAYS=Array.from({length:28},(_,i)=>{const r=Math.sqrt((i+.5)/28),a=i*2.399963;return new THREE.Vector3(r*Math.cos(a),r*Math.sin(a),Math.sqrt(1-r*r))});

// _FIBER per vertex: ambient occlusion, tendon amount, and the coordinates across and along the
// fibres of that individual muscle. This is what gives each muscle its own shape and grain.
function bake(doc,isMuscle){
 const nodes=doc.getRoot().listNodes().filter(n=>n.getMesh()&&n.getName()!=="skin"&&!n.getName().startsWith("eye_"));
 const data=nodes.map(node=>({node,points:worldPoints(node),prim:node.getMesh().listPrimitives()[0]}));
 const soup=[];for(const d of data)for(const i of d.prim.getIndices().getArray())soup.push(d.points[i].x,d.points[i].y,d.points[i].z);
 const all=new THREE.BufferGeometry();all.setAttribute("position",new THREE.Float32BufferAttribute(soup,3));
 const bvh=new MeshBVH(all),ray=new THREE.Ray(),reach=.035,turn=new THREE.Quaternion(),up=new THREE.Vector3(0,0,1);
 for(const {node,points,prim} of data){
  const normals=prim.getAttribute("NORMAL"),n=new THREE.Vector3(),raw=[0,0,0],out=new Int16Array(points.length*4);
  for(let v=0;v<points.length;v++){
   normals.getElement(v,raw);n.fromArray(raw).normalize();turn.setFromUnitVectors(up,n);let blocked=0;
   for(const dir of RAYS){ray.direction.copy(dir).applyQuaternion(turn);ray.origin.copy(points[v]).addScaledVector(n,.0012);const hit=bvh.raycastFirst(ray,THREE.DoubleSide);if(hit&&hit.distance<reach)blocked+=1-hit.distance/reach}
   out[v*4]=Math.round((1-blocked/RAYS.length)*32767);
  }
  if(isMuscle(node.getName()))for(const ix of components(prim)){
   const ids=[...new Set(ix)],own=ids.map(i=>points[i]),centre=own.reduce((s,q)=>s.add(q),new THREE.Vector3()).divideScalar(own.length);
   const [long,wide]=axes(own,centre),along=own.map(q=>q.clone().sub(centre).dot(long.v));
   const min=Math.min(...along),span=Math.max(...along)-min||1,slender=step(1.5,2.6,Math.sqrt(long.value/Math.max(wide.value,1e-12)));
   const thin=new THREE.Vector3().crossVectors(long.v,wide.v);
   ids.forEach((i,k)=>{const d=own[k].clone().sub(centre),t=(along[k]-min)/span;
    out[i*4+1]=Math.round(slender*(1-step(.03,.2,Math.min(t,1-t)))*32767);
    out[i*4+2]=Math.round(Math.max(-1,Math.min(1,d.dot(wide.v)+.6*d.dot(thin)))*32767);
    out[i*4+3]=Math.round(Math.max(-1,Math.min(1,along[k]))*32767)});
  }
  prim.setAttribute("_FIBER",doc.createAccessor().setType("VEC4").setArray(out).setNormalized(true).setBuffer(doc.getRoot().listBuffers()[0]));
 }
}
for(const sex of ["male","female"]){
 const doc=await io.read(path.join(root,"models",`anatomy-${sex}.glb`));
 for(const node of doc.getRoot().listNodes())if(node.getMesh()&&!keep.has(node.getName()))node.dispose();
 await doc.transform(prune(),dequantize(),weld());
 for(const side of ["l","r"]){
  const node=doc.getRoot().listNodes().find(n=>n.getName()===`upper_arm_muscles_${side}`);
  const prim=node.getMesh().listPrimitives()[0],pos=prim.getAttribute("POSITION"),p=[0,0,0];
  const parts=components(prim).map(ix=>{let y=0,z=0;for(const v of ix){pos.getElement(v,p);y+=p[1];z+=p[2]}return {ix,y:y/ix.length,z:z/ix.length}});
  // The humerus is tilted front-to-back, so compare each piece with the bone's line, not with a flat plane.
  const bone=doc.getRoot().listNodes().find(n=>n.getName()===`humerus_${side}`).getMesh().listPrimitives()[0].getAttribute("POSITION");
  const pts=[];for(let i=0;i<bone.getCount();i++){bone.getElement(i,p);pts.push([p[1],p[2]])}
  const bn=doc.getRoot().listNodes().find(n=>n.getName()===`humerus_${side}`);
  const world=(n,y,z)=>[y*n.getScale()[1]+n.getTranslation()[1],z*n.getScale()[2]+n.getTranslation()[2]];
  const bw=pts.map(([y,z])=>world(bn,y,z)),my=bw.reduce((s,a)=>s+a[0],0)/bw.length,mz=bw.reduce((s,a)=>s+a[1],0)/bw.length;
  const slope=bw.reduce((s,a)=>s+(a[0]-my)*(a[1]-mz),0)/bw.reduce((s,a)=>s+(a[0]-my)**2,0);
  const split={biceps:[],triceps:[]};
  for(const part of parts){const [y,z]=world(node,part.y,part.z);split[z>mz+slope*(y-my)?"biceps":"triceps"].push(...part.ix)}
  for(const [name,ix] of Object.entries(split)){
   const copy=prim.clone().setIndices(doc.createAccessor().setType("SCALAR").setArray(new Uint32Array(ix)));
   const mesh=doc.createMesh(`${name}_${side}`).addPrimitive(copy);
   const child=doc.createNode(`${name}_${side}`).setMesh(mesh).setTranslation(node.getTranslation()).setScale(node.getScale()).setRotation(node.getRotation());
   doc.getRoot().listScenes()[0].addChild(child);
   console.log(sex,name,side,ix.length/3,"triangles");
  }
  node.dispose();
 }
  // The source's warp onto the female skin flares some hip and thigh muscles out towards the hands.
 if(sex==="female")for(const node of doc.getRoot().listNodes()){
  if(!/^(gluteal|quadriceps|hamstrings|adductors|iliopsoas|pelvic_floor)/.test(node.getName()))continue;
  const scale=node.getScale()[0],shift=node.getTranslation()[0],limit=.158,p=[0,0,0];
  for(const prim of node.getMesh().listPrimitives()){const pos=prim.getAttribute("POSITION");
   for(let i=0;i<pos.getCount();i++){pos.getElement(i,p);const x=p[0]*scale+shift,over=Math.abs(x)-limit;if(over<=0)continue;p[0]=(Math.sign(x)*(limit+over*.12)-shift)/scale;pos.setElement(i,p)}}
 }
 // Bones are only context behind the muscles, so they can carry far fewer triangles.
 const bones=new Set(catalog.filter(e=>e.system==="skeleton").map(e=>e.key));
 for(const node of doc.getRoot().listNodes())if(bones.has(node.getName()))for(const prim of node.getMesh().listPrimitives())simplifyPrimitive(prim,{simplifier:MeshoptSimplifier,ratio:.3,error:.002});
 await doc.transform(prune());
 const muscles=new Set(catalog.filter(e=>e.system==="muscles").map(e=>e.key));
 bake(doc,name=>muscles.has(name)||/^(biceps|triceps)_/.test(name));
 // _FIBER is already compact; leave it out of the lossy 14-bit quantization.
 await doc.transform(meshopt({encoder:MeshoptEncoder,level:"medium",pattern:/^(POSITION|NORMAL)$/}));
 await io.write(path.join(out,`anatomy-${sex}.glb`),doc);
}

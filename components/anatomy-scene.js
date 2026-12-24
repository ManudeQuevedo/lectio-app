// Three.js scene for the muscle atlas: loading, materials, camera and picking. No React here.
import * as THREE from "three";
import {OrbitControls} from "three/addons/controls/OrbitControls.js";
import {GLTFLoader} from "three/addons/loaders/GLTFLoader.js";
import {MeshoptDecoder} from "three/addons/libs/meshopt_decoder.module.js";
import {PARTS,partOfMesh} from "@/lib/anatomy";

// _fiber is baked per vertex: occlusion, tendon amount, and coordinates across and along the muscle.
const vertexShader=`attribute vec4 _fiber;uniform float baked;
varying vec3 vNormal;varying vec3 vWorld;varying vec3 vView;varying vec4 vFiber;
void main(){vec4 w=modelMatrix*vec4(position,1.0);vWorld=w.xyz;vNormal=normalize(mat3(modelMatrix)*normal);vView=cameraPosition-w.xyz;
 vFiber=mix(vec4(1.0,0.0,0.0,0.0),_fiber,baked);gl_Position=projectionMatrix*viewMatrix*w;}`;
const fragmentShader=`uniform vec3 base;uniform vec3 rim;uniform vec3 tendonColor;uniform float fiberAmount;uniform float tendonAmount;uniform float opacity;uniform float glow;uniform float shine;uniform float baked;uniform vec4 hairline;
varying vec3 vNormal;varying vec3 vWorld;varying vec3 vView;varying vec4 vFiber;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
void main(){
 // Hair and head: a smooth per-pixel edge, high on the forehead and low at the nape.
 if(hairline.w>0.5&&vWorld.y<mix(hairline.z,hairline.x,smoothstep(hairline.y-0.015,hairline.y+0.075,vWorld.z)))discard;
 vec3 n=normalize(vNormal);vec3 v=normalize(vView);if(dot(n,v)<0.0)n=-n;
 // Fibre bundles of uneven width. Hair and head have no baked data, so they use world coordinates.
 float across=mix(vWorld.x+vWorld.z*0.6,vFiber.z,baked);
 float along=mix(vWorld.y,vFiber.w,baked);
 float phase=across*1700.0+noise(vec2(across*160.0,along*22.0))*5.0;
 float detail=clamp(1.0-fwidth(phase)*0.3,0.0,1.0)*fiberAmount*(1.0-vFiber.y*tendonAmount*0.7);
 float bundle=0.5+0.5*sin(phase);
 float grain=noise(vec2(across*520.0,along*60.0));
 // Bump the normal from the fibre height so the grooves catch the light.
 float height=(bundle*0.00042+grain*0.00028)*detail;
 vec3 dpx=dFdx(vWorld),dpy=dFdy(vWorld),r1=cross(dpy,n),r2=cross(n,dpx);float det=dot(dpx,r1);
 n=normalize(abs(det)*n-sign(det)*(dFdx(height)*r1+dFdy(height)*r2));
 vec3 keyDir=normalize(vec3(0.45,0.65,0.75)),fillDir=normalize(vec3(-0.75,0.15,-0.45)),backDir=normalize(vec3(0.6,0.3,-0.75));
 float key=max(dot(n,keyDir)*0.85+0.15,0.0),fill=max(dot(n,fillDir),0.0),back=max(dot(n,backDir),0.0);
 float sky=0.5+0.5*n.y;
 float ao=mix(0.22,1.0,pow(clamp(vFiber.x,0.0,1.0),1.6));
 vec3 albedo=mix(base,tendonColor,vFiber.y*tendonAmount);
 albedo*=mix(1.0,0.78+0.3*bundle+0.14*(grain-0.5),detail);
 vec3 color=albedo*(0.16+0.22*sky+0.92*key+0.22*fill+0.20*back)*ao;
 vec3 h=normalize(keyDir+v);
 color+=shine*(pow(max(dot(n,h),0.0),70.0)*0.35+pow(max(dot(n,h),0.0),12.0)*0.07)*ao;
 float fresnel=pow(1.0-max(dot(n,v),0.0),2.6);
 color+=rim*fresnel*ao+base*glow;
 // Soft shoulder on highlights instead of clipping to flat white.
 color=mix(color,vec3(1.0)-exp(-color*1.6),smoothstep(0.55,1.1,max(color.r,max(color.g,color.b))));
 gl_FragColor=vec4(color,clamp(opacity+fresnel*0.55*step(opacity,0.99),0.0,1.0));
 #include <colorspace_fragment>
}`;
function material(base,rim,{fiberAmount=0,opacity=1,tendon=0,tendonColor="#ffffff",shine=1,baked=false}={}){
 return new THREE.ShaderMaterial({vertexShader,fragmentShader,transparent:opacity<1,depthWrite:opacity>=1,
  uniforms:{base:{value:new THREE.Color(base)},rim:{value:new THREE.Color(rim)},tendonColor:{value:new THREE.Color(tendonColor)},tendonAmount:{value:tendon},fiberAmount:{value:fiberAmount},shine:{value:shine},baked:{value:baked?1:0},opacity:{value:opacity},glow:{value:0},hairline:{value:new THREE.Vector4()}}});
}
const LOOK={
 blueprint:{tendon:"#a9e4f2",muscle:"#1f6f8f",rim:"#7fe6ff",deep:"#144a63",bone:"#2b5a73",skin:"#1d5a74",head:"#2d6f8c",hair:"#0e3a52",selected:"#ffb347",hover:"#3fb3c9"},
 anatomy:{tendon:"#e2d3b8",muscle:"#a53a33",rim:"#3d1411",deep:"#7d3733",bone:"#cfc3a4",skin:"#c68d70",head:"#c48a6c",hair:"#2b1a12",selected:"#ffb02e",hover:"#d8685c"}
};

export function createAnatomyScene(container,{onPick,onHover}){
 const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
 const canvas=renderer.domElement;container.appendChild(canvas);
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(30,1,.05,30);
 camera.position.set(0,.92,3.85);
 const controls=new OrbitControls(camera,canvas);
 controls.target.set(0,.83,0);controls.enableDamping=true;controls.minDistance=.45;controls.maxDistance=5.5;controls.screenSpacePanning=true;controls.zoomToCursor=true;
 const grid=new THREE.GridHelper(2.4,24,"#4fb6d6","#2b6a85");grid.material.transparent=true;grid.material.opacity=.45;scene.add(grid);
 for(const r of [.42,.5]){const ring=new THREE.Mesh(new THREE.RingGeometry(r,r+.004,96),new THREE.MeshBasicMaterial({color:"#8fe8ff",transparent:true,opacity:.6,side:THREE.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.y=.002;scene.add(ring)}

 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),cache=new Map();
 let body=null,state={sex:"male",style:"blueprint",skin:false,selected:null,hover:null},disposed=false,frames=0,raf=0,flight=null;
 const draw=(n=2)=>{frames=Math.max(frames,n);if(!raf&&!disposed)raf=requestAnimationFrame(tick)};
 function tick(now){
  raf=0;
  if(flight){
   flight.start??=now;const t=Math.min(1,(now-flight.start)/flight.ms),e=1-(1-t)**3;
   const target=flight.fromTarget.clone().lerp(flight.target,e);
   const angle=flight.from.theta+flight.turn*e,radius=THREE.MathUtils.lerp(flight.from.radius,flight.radius,e),phi=THREE.MathUtils.lerp(flight.from.phi,flight.phi,e);
   camera.position.setFromSphericalCoords(radius,phi,angle).add(target);controls.target.copy(target);
   if(t>=1)flight=null;else frames=2;
  }
  const moving=controls.update();
  renderer.render(scene,camera);
  if(moving||frames-->0)draw(frames);
 }
 controls.addEventListener("change",()=>draw());
 controls.addEventListener("start",()=>{flight=null});

 function fly(target,radius,theta,ms=650){
  const from=new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
  const turn=Math.atan2(Math.sin(theta-from.theta),Math.cos(theta-from.theta));
  const still=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  flight={fromTarget:controls.target.clone(),target,from,radius,phi:Math.PI/2-.04,turn,ms:still?1:ms};draw();
 }

 // Triangles of the skin kept when a condition on their centre holds, pushed out along the normal.
 function shell(mesh,keep,offset=0){
  const src=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone();
  const p=src.getAttribute("position"),n=src.getAttribute("normal"),positions=[],normals=[];
  const v=new THREE.Vector3(),m=new THREE.Vector3(),nm=new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld);
  for(let i=0;i<p.count;i+=3){
   m.set(0,0,0);for(let j=0;j<3;j++)m.add(v.fromBufferAttribute(p,i+j).applyMatrix4(mesh.matrixWorld));m.divideScalar(3);
   if(!keep(m))continue;
   for(let j=0;j<3;j++){v.fromBufferAttribute(p,i+j).applyMatrix4(mesh.matrixWorld);const normal=new THREE.Vector3().fromBufferAttribute(n,i+j).applyMatrix3(nm).normalize();v.addScaledVector(normal,offset);positions.push(v.x,v.y,v.z);normals.push(normal.x,normal.y,normal.z)}
  }
  src.dispose();
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));g.setAttribute("normal",new THREE.Float32BufferAttribute(normals,3));return g;
 }

 async function build(sex){
  const gltf=await loader.loadAsync(`/models/anatomy-${sex}.glb`);
  const root=new THREE.Group(),muscles=[],bones=[],eyes=[];let skin=null;
  gltf.scene.updateMatrixWorld(true);
  const meshes=[];gltf.scene.traverse(o=>{if(o.isMesh)meshes.push(o)});
  for(const mesh of meshes){
   // The file groups meshes by system ("skin" > "skin"), so the loader suffixes repeated names.
   const name=(mesh.name||mesh.parent?.name||"").replace(/_\d+$/,"");
   mesh.matrixWorld.decompose(mesh.position,mesh.quaternion,mesh.scale);root.add(mesh);mesh.updateMatrixWorld(true);
   if(name==="skin")skin=mesh;
   else if(name.startsWith("eye_"))eyes.push(mesh);
   else if(/muscles|biceps|triceps|deltoid|rotator|gluteal|quadriceps|hamstrings|adductors|intercostals|calf|trapezius|iliopsoas|diaphragm|pelvic/.test(name)){mesh.userData={name,part:partOfMesh(name)};muscles.push(mesh)}
   else bones.push(mesh);
  }
  const box=new THREE.Box3().setFromObject(skin),height=box.max.y,chin=height*.855;
  const face=new THREE.Box3().setFromObject(eyes[0]).union(new THREE.Box3().setFromObject(eyes[1]??eyes[0])).getCenter(new THREE.Vector3());
  const head=new THREE.Mesh(shell(skin,c=>c.y>chin-.03));
  head.userData.hairline=new THREE.Vector4(chin,0,chin,1);
  // Skull and teeth sit under the face; drawing them would poke through it.
  for(const bone of bones)if(new THREE.Box3().setFromObject(bone).getCenter(new THREE.Vector3()).y>chin-.01)bone.visible=false;
  // Hair: a layer lifted off the whole head; the shader trims it to a hairline.
  const hairline=new THREE.Vector4(face.y+.064,face.z-.105,sex==="female"?chin-.005:face.y-.04,1);
  const hair=new THREE.Mesh(shell(skin,c=>c.y>chin-.03,sex==="female"?.011:.005));hair.userData.hairline=hairline;
  const hairGroup=new THREE.Group();hairGroup.add(hair);
  if(sex==="female"){
   const tail=new THREE.CatmullRomCurve3([new THREE.Vector3(0,face.y+.03,face.z-.19),new THREE.Vector3(0,face.y+.01,face.z-.245),new THREE.Vector3(0,face.y-.09,face.z-.24),new THREE.Vector3(.012,face.y-.21,face.z-.205)]);
   const geo=new THREE.TubeGeometry(tail,40,.03,16,false),pos=geo.getAttribute("position"),centre=new THREE.Vector3(),v=new THREE.Vector3();
   for(let i=0;i<=40;i++){tail.getPointAt(i/40,centre);const s=Math.max(.08,Math.sin(Math.PI*(.18+.82*i/40)))*1.15;for(let j=0;j<=16;j++){const k=i*17+j;v.fromBufferAttribute(pos,k).sub(centre).multiplyScalar(s).add(centre);pos.setXYZ(k,v.x,v.y,v.z)}}
   geo.computeVertexNormals();hairGroup.add(new THREE.Mesh(geo));
  }
  // The source eye meshes are uneven, so both eyes are drawn mirrored from the cleaner left one.
  const irises=new THREE.Group(),eyeAt=new THREE.Box3().setFromObject(eyes[0]).getCenter(new THREE.Vector3());
  for(const side of [-1,1]){
   const at=new THREE.Vector3(side*Math.abs(eyeAt.x),eyeAt.y,eyeAt.z);
   for(const [geometry,color,lift] of [[new THREE.SphereGeometry(.0115,24,16),"#e9e4de",0],[new THREE.CircleGeometry(.0052,24),"#4a2c1a",.0117],[new THREE.CircleGeometry(.0023,24),"#0b0705",.012]]){
    const part=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({color}));part.position.copy(at);part.position.z+=lift;irises.add(part)}
  }
  for(const eye of eyes)eye.visible=false;
  skin.visible=false;
  root.add(head,hairGroup,irises);
  return {root,muscles,bones,irises,skin,head,hair:hairGroup,height};
 }

 function paint(){
  if(!body)return;
  const look=LOOK[state.style],set=(mesh,key,mat)=>{mesh.userData.materials??={};mesh.material=mesh.userData.materials[key]??=mat()};
  const s=state.style;
  for(const mesh of body.muscles){
   const {part}=mesh.userData,on=part&&part===state.selected,over=part&&part===state.hover,key=s+(on?"on":over?"over":"off");
   set(mesh,key,()=>material(on?look.selected:over?look.hover:part?look.muscle:look.deep,look.rim,{fiberAmount:s==="anatomy"?1:.75,tendon:on?.35:.85,tendonColor:look.tendon,baked:mesh.geometry.hasAttribute("_fiber")}));
   mesh.material.uniforms.glow.value=on?.18:0;
  }
  for(const mesh of body.bones)set(mesh,s,()=>material(look.bone,look.rim,{shine:.4,baked:mesh.geometry.hasAttribute("_fiber")}));
  set(body.head,s,()=>{const m=material(look.head,look.rim,{shine:.3});m.side=THREE.DoubleSide;m.uniforms.hairline.value.copy(body.head.userData.hairline);return m});
  body.hair.children.forEach(mesh=>set(mesh,s,()=>{const m=material(look.hair,look.rim,{fiberAmount:.8,shine:.5});m.side=THREE.DoubleSide;if(mesh.userData.hairline)m.uniforms.hairline.value.copy(mesh.userData.hairline);return m}));
  set(body.skin,s,()=>{const m=material(look.skin,look.rim,{opacity:.2});return m});
  body.skin.visible=state.skin;
  draw();
 }

 let loading=0;
 async function update(next){
  const sexChanged=!body||next.sex!==state.sex;
  state={...state,...next};
  if(sexChanged){
   const ticket=++loading,sex=state.sex;
   if(!cache.has(sex))cache.set(sex,build(sex).catch(error=>{cache.delete(sex);throw error}));
   const loaded=await cache.get(sex);
   if(ticket!==loading||disposed)return;
   if(body)scene.remove(body.root);
   body=loaded;scene.add(body.root);
  }
  paint();
 }

 const ray=new THREE.Raycaster(),pointer=new THREE.Vector2();
 function partAt(e){
  if(!body)return null;const r=canvas.getBoundingClientRect();
  pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(pointer,camera);
  // The nearest surface wins, so a bone or the head in front blocks the muscle behind it.
  // The head shell is trimmed in the shader below the chin, so ignore hits there.
  return ray.intersectObjects([...body.muscles,...body.bones,body.head].filter(o=>o.visible),false).find(hit=>hit.object!==body.head||hit.point.y>body.head.userData.hairline.x)?.object.userData.part||null;
 }
 let down=null,pointers=0;
 const onDown=e=>{pointers++;down=pointers===1&&e.button===0?{x:e.clientX,y:e.clientY}:null};
 const onMove=e=>{if(e.pointerType!=="mouse")return;if(e.buttons){onHover(null);return}const part=partAt(e);canvas.style.cursor=part?"pointer":"grab";const r=canvas.getBoundingClientRect();onHover(part&&{part,x:e.clientX-r.left,y:e.clientY-r.top})};
 const onUp=e=>{pointers=Math.max(0,pointers-1);if(down&&Math.hypot(e.clientX-down.x,e.clientY-down.y)<7){const part=partAt(e);if(part)onPick(part)}down=null};
 const onCancel=()=>{pointers=0;down=null};
 const onLeave=()=>onHover(null);
 canvas.addEventListener("pointerdown",onDown);canvas.addEventListener("pointermove",onMove);canvas.addEventListener("pointerup",onUp);canvas.addEventListener("pointercancel",onCancel);canvas.addEventListener("pointerleave",onLeave);

 const resize=new ResizeObserver(()=>{const {clientWidth:w,clientHeight:h}=container;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();draw()});
 resize.observe(container);

 return {
  update,
  focus(part){
   if(!body||!PARTS[part])return;const box=new THREE.Box3();
   body.muscles.filter(m=>m.userData.part===part).forEach(m=>box.expandByObject(m));
   const size=box.getSize(new THREE.Vector3()),centre=box.getCenter(new THREE.Vector3());
   centre.x=0;
   fly(centre,THREE.MathUtils.clamp(Math.max(size.x,size.y)*3.2,1.05,2.6),PARTS[part].view==="back"?Math.PI:0);
  },
  view(theta){fly(new THREE.Vector3(0,.83,0),3.85,theta)},
  zoom(factor){const offset=camera.position.clone().sub(controls.target);offset.setLength(THREE.MathUtils.clamp(offset.length()*factor,controls.minDistance,controls.maxDistance));camera.position.copy(controls.target).add(offset);draw()},
  turn(angle){const offset=camera.position.clone().sub(controls.target).applyAxisAngle(new THREE.Vector3(0,1,0),angle);camera.position.copy(controls.target).add(offset);draw()},
  dispose(){
   disposed=true;cancelAnimationFrame(raf);resize.disconnect();controls.dispose();
   canvas.removeEventListener("pointerdown",onDown);canvas.removeEventListener("pointermove",onMove);canvas.removeEventListener("pointerup",onUp);canvas.removeEventListener("pointercancel",onCancel);canvas.removeEventListener("pointerleave",onLeave);
   const release=o=>o.traverse(n=>{n.geometry?.dispose();Object.values(n.userData?.materials||{}).forEach(m=>m.dispose());n.material?.dispose?.()});
   release(scene);for(const pending of cache.values())pending.then(b=>release(b.root)).catch(()=>{});
   renderer.dispose();renderer.forceContextLoss();canvas.remove();
  }
 };
}

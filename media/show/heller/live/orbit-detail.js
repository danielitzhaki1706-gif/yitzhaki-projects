import * as THREE from 'three';
// At city scale a subpixel weave or normal map on office props costs separate
// submissions in both the main and glass passes. During a moving overview keep
// the exact indexed positions and normals but batch the finishes as vertex colour.
// The original PBR mesh is always used at rest, in interiors and at close range.
const gloss={metal:[.33,.58],cladding:[.35,.40],fabric:[.92,0],stone:[.60,0],concrete:[.78,0],plaster:[.89,0],wood:[.48,0]};
export function orbitDetail(root){
 const groups=new Map(),sources=[],simplified=new THREE.Group();
 // At overview distances, Fresnel transparency avoids a second full scene
 // traversal, MSAA resolve and mip-chain for the thin glass. At rest the exact
 // transmission pass takes over again. Keep every pane in its original layer.
 const glass=[];
 root.traverse(o=>{
  if(!o.isMesh||o.layers.mask!==1||!(o.material?.transmission>0))return;
  const m=o.material,facade=m.userData.r4MaterialDetail?.role==='facadeGlass';
  const g=new THREE.MeshStandardMaterial({color:facade?0x7198aa:0x859ea7,envMapIntensity:1.72,metalness:.39,roughness:.067,transparent:true,opacity:facade?.24:.16,depthWrite:false,side:m.side});
  g.forceSinglePass=true;
  g.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
   float s7Grazing = pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),2.8);
   diffuseColor.a = mix(diffuseColor.a,.70,s7Grazing);
   #include <opaque_fragment>`);};
  glass.push({o,m,g});
 });
 root.userData.motionGlazing=glass.length;
 simplified.name='Studio 07 · moving overview materials';
 for(const mesh of root.children){
  if(!mesh.isMesh||mesh.isInstancedMesh||!mesh.userData.presentationBatch||mesh.layers.mask!==1||!mesh.visible)continue;
  const m=mesh.material,g=mesh.geometry,p=g.attributes.position,n=g.attributes.normal;
  if(!p||!n||m.transparent||m.transmission||m.map||m.alphaTest||m.vertexColors||m.alphaMap||m.emissiveMap||!m.isMeshStandardMaterial||/^BH_Material_/.test(m.name))continue;
  if(m.emissiveIntensity&&Math.max(m.emissive.r,m.emissive.g,m.emissive.b)>.02)continue;
  const role=m.userData.r4MaterialDetail?.role,[r,metal]=gloss[role]||[m.roughness,m.metalness];
  const roughness=Math.round(r*4)/4,metalness=Math.round(metal*3)/3;
  const key=[m.side,roughness,metalness,mesh.castShadow,mesh.receiveShadow,!!mesh.userData.s7Loose].join('_');
  if(!groups.has(key))groups.set(key,{members:[],roughness,metalness,vertices:0,indices:0});
  const batch=groups.get(key);batch.members.push(mesh);batch.vertices+=p.count;batch.indices+=g.index?.count||p.count;
 }
 for(const {members,roughness,metalness,vertices,indices}of groups.values()){
  if(members.length<3)continue;
  const first=members[0],p=new Float32Array(vertices*3),n=new Float32Array(vertices*3),c=new Uint8Array(vertices*3),ix=vertices<65536?new Uint16Array(indices):new Uint32Array(indices);
  let start=0,k=0;
  for(const o of members){
   const g=o.geometry,pos=g.attributes.position,norm=g.attributes.normal,colour=o.material.color;
   p.set(pos.array,start*3);n.set(norm.array,start*3);
   const r=Math.min(255,Math.round(colour.r*255)),green=Math.min(255,Math.round(colour.g*255)),b=Math.min(255,Math.round(colour.b*255));
   for(let i=start*3;i<(start+pos.count)*3;i+=3){c[i]=r;c[i+1]=green;c[i+2]=b;}
   if(g.index){for(let i=0;i<g.index.count;i++)ix[k++]=g.index.array[i]+start;}
   else for(let i=0;i<pos.count;i++)ix[k++]=start+i;
   start+=pos.count;sources.push(o);
  }
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(p,3));
  geometry.setAttribute('normal',new THREE.BufferAttribute(n,3));geometry.setAttribute('color',new THREE.BufferAttribute(c,3,true));
  geometry.setIndex(new THREE.BufferAttribute(ix,1));geometry.computeBoundingSphere();
  const material=new THREE.MeshStandardMaterial({vertexColors:true,side:first.material.side,roughness,metalness});
  const batch=new THREE.Mesh(geometry,material);batch.name='Studio orbit '+simplified.children.length;
  batch.userData={presentationBatch:true,s7Loose:!!first.userData.s7Loose,s7Orbit:true};
  batch.castShadow=first.castShadow;batch.receiveShadow=first.receiveShadow;
  simplified.add(batch);
 }
 simplified.visible=false;root.add(simplified);
 root.userData.motionBatches={before:sources.length,after:simplified.children.length,triangles:simplified.children.reduce((a,m)=>a+m.geometry.index.count/3,0)};
 let showing=false;
 return (camera,moving,quality)=>{
  const x=camera.position.x-22,z=camera.position.z-8,d=x*x+z*z;
  const next=moving&&d>55*55&&quality!=='ultra'&&quality!=='high';
  if(next===showing)return false;
  for(const o of sources)o.visible=!next;
  for(const {o,m,g} of glass)o.material=next?g:m;
  showing=next;simplified.visible=!!next;return true;
 };
}

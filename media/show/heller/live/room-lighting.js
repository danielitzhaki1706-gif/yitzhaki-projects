// The existing registered site only, batched and limited to distant features.
// Interior lights are artistic bounce approximations for the proposal.
import * as THREE from 'three';
const tones=[0xbcb6a6,0x575861,0x777777,0xd4c8af,0x657248,0x857e73,0xc7bdac,0xe8e3d6,0x8d9089,0x688594,0x646b73,0xd1bca6];
export function interiorRig(scene,invalidate){
 let subject=null,request=null,office=false;
 const rig=new THREE.Group();rig.name='Studio 07 · interior fill';scene.add(rig);
 const fill=[0xffe3bb,0xffebcb,0xfff3d7,0xffe2be].map(color=>{const light=new THREE.PointLight(color,0,9.5,2);rig.add(light);return light;});
 async function horizon(){
  const response=await fetch(new URL('./assets/studio/horizon.bin?v=1301',import.meta.url));
  if(!response.ok)throw Error('מבט החוצה אינו זמין');
  const b=await response.arrayBuffer(),[nf,ni]=new Uint32Array(b,0,2),raw=new Float32Array(b,8,nf);
  if(b.byteLength!==8+nf*4+ni*4||nf%4)throw Error('מידות נתוני הסביבה אינן תקינות');
  const positions=new Float32Array(nf*.75),colors=new Float32Array(positions.length),palette=tones.map(x=>new THREE.Color(x)),swatches=new Map();
  for(let i=0;i<nf/4;i++){positions.set(raw.subarray(i*4,i*4+3),i*3);const key=raw[i*4+3];if(key>=palette.length&&!swatches.has(key))swatches.set(key,new THREE.Color(key));(palette[key]||swatches.get(key)).toArray(colors,i*3);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(positions,3));
  g.setIndex(new THREE.BufferAttribute(new Uint32Array(b,8+nf*4,ni),1));g.setAttribute('color',new THREE.BufferAttribute(colors,3));g.computeVertexNormals();
  const material=new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,side:THREE.DoubleSide,roughness:.91});
  subject=new THREE.Mesh(g,material);subject.name='Studio 07 · street and ground';subject.visible=office;scene.add(subject);invalidate();
 }
 function set(kind,level=19.55){
  office=kind==='office';if(office&&!request)request=horizon().catch(e=>console.warn(e.message));
  if(subject)subject.visible=office;
  const locations=office?[[28.6,level+2.84,2.35,10],[30.42,level+2.24,21.45,11],[17.7,level+2.67,2.27,13],[6.3,level+2.63,22.31,10]]:[[27.32,3.25,.44,12],[25.8,3.35,5.55,17],[29.65,3,4.18,10],[24.5,3.2,2.2,8]];
  fill.forEach((light,i)=>{const [x,y,z,power]=locations[i];light.position.set(x,y,z);light.intensity=kind?power:0;});
  rig.visible=!!kind;invalidate();
 }
 set(null);return {set};
}

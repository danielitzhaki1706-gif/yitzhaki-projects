// Preserve full geometry at rest and in the foreground. While orbiting, thin
// distant foliage by complete connected leaf cards. No effect on structure,
// picking, collision data, world bounds, source meshes or the main trunk.
const reduced=new WeakMap();
function motionGeometry(g){
 let ready=reduced.get(g);if(ready)return ready;
 const index=g.index?.array;if(!index||index.length<30000)return g;
 const roots=new Uint32Array(g.attributes.position.count);
 for(let i=0;i<roots.length;i++)roots[i]=i;
 const find=i=>{while(roots[i]!==i)i=roots[i];return i;};
 for(let j=0;j<index.length;j+=3){
  const parent=find(index[j]);roots[find(index[j+1])]=parent;roots[find(index[j+2])]=parent;
 }
 const ids=[];
 for(let j=0;j<index.length;j+=3){
  const root=find(index[j]);
  if((Math.imul(root,0x9e3779b1)>>>0)/4294967296<.36)ids.push(index[j],index[j+1],index[j+2]);
 }
 if(!ids.length)return g;
 const low=new g.constructor();
 for(const [key,a]of Object.entries(g.attributes))low.setAttribute(key,a);
 low.setIndex(ids);low.boundingSphere=g.boundingSphere?.clone()||null;low.boundingBox=g.boundingBox?.clone()||null;
 low.name='Studio 07 · moving canopy';reduced.set(g,low);return low;
}
export function foliageDetail(root){
 const entries=[];
 root.traverse(m=>{
  if(!m.isInstancedMesh||!/source leaf canopy/i.test(m.material?.name))return;
  const full=m.geometry,quick=motionGeometry(full);entries.push({m,full,quick});
 });
 let previous=false;
 return (camera,active,quality)=>{
  const x=camera.position.x-22,z=camera.position.z-8;
  const use=!!active&&quality!=='ultra'&&quality!=='high'&&x*x+z*z>58*58;
  if(use===previous)return false;
  previous=use;
  for(const {m,full,quick}of entries)m.geometry=use?quick:full;
  return true;
 };
}

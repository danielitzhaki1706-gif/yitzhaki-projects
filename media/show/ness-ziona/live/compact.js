import * as T from 'three';

// Only used for static, opaque groups with no independent visibility switches.
// Original part descriptions remain available on the instance for inspection.
function collect(list,mesh){
 const key=[mesh.geometry.uuid,mesh.material.uuid,mesh.castShadow,mesh.receiveShadow].join('/');
 if(!list.has(key))list.set(key,[]);
 list.get(key).push(mesh)
}
function combine(owner,children,translate=false){
 const p=children[0];
 const count=children.reduce((n,m)=>n+(m.isInstancedMesh?m.count:1),0);
 const merged=new T.InstancedMesh(p.geometry,p.material,count),v=new T.Matrix4();
 merged.name='08 | '+p.name;
 merged.userData={...p.userData,instances:children.map(c=>({name:c.name,count:c.count||1,...c.userData}))};
 merged.castShadow=p.castShadow;merged.receiveShadow=p.receiveShadow;
 let i=0;
 for(const child of children){
  if(child.matrixAutoUpdate)child.updateMatrix();
  const transform=child.matrix.clone();
  if(translate){child.parent.updateMatrix();transform.premultiply(child.parent.matrix)}
  if(child.isInstancedMesh){
   for(let index=0;index<child.count;index++){
    child.getMatrixAt(index,v);v.premultiply(transform);merged.setMatrixAt(i++,v)
   }
  }else merged.setMatrixAt(i++,transform)
 }
 merged.computeBoundingBox();merged.computeBoundingSphere();owner.add(merged)
}
export function packFixed(owner){
 const list=new Map();
 for(const m of owner.children)if(m.isMesh&&!m.isInstancedMesh&&!m.material.transparent)collect(list,m);
 for(const children of list.values()){
  if(children.length<2)continue;
  combine(owner,children);
  for(const c of children)owner.remove(c)
 }
}
export function packLevels(owner,levels){
 const list=new Map(),combined=new T.Group(),independent=[];
 for(const {group} of levels)for(const m of group.children){
  if(!m.isInstancedMesh||m.material.transparent||m.instanceColor)continue;
  collect(list,m);independent.push(m)
 }
 for(const children of list.values())combine(combined,children,true);
 combined.name='08 | multi-floor furnishings';owner.add(combined);
 return enabled=>{
  combined.visible=enabled;
  for(const m of independent)m.visible=!enabled
 }
}

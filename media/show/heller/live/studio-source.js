// Replace precisely two registered triangular prisms with the 07E opening.
// The same function is used for navigation, detailed floor and section views.
export const sourceFile='assets/studio/07h-corrections.glb';
const resource=new URL('./'+sourceFile,import.meta.url);
const panels=new WeakMap();
const identify=s=>s?.replaceAll('_',' ').trim().match(/^07 • E \| (G0|G1|RF|F0[1-7]) \| /)?.[1];
export function sourceMatch(mode){
 if(mode==='lower-ground-full')return 'G0';
 if(mode==='upper-ground-full')return 'G1';
 if(mode==='roof-full')return 'RF';
 if(mode==='exterior')return '*';
 const f=mode.match(/^office-floor-(0[1-7])$/);
 return f?'F'+f[1]:null;
}
// RF94 extends down to the bottom of an adjoining landing. The building and
// floor views have different deck heights. Keep the uncut profile in the roof
// model which has no local deck under the opening. Never seal a coplanar base.
function endAtDeck(THREE,m,height){
 const g=m.geometry,idx=g.index,pos=g.attributes.position,normal=g.attributes.normal;
 if(!g.boundingBox)g.computeBoundingBox();
 m.userData.s7OriginalBounds=[...g.boundingBox.min.toArray(),...g.boundingBox.max.toArray()];
 const coords=[],normals=[],indices=[],a=new THREE.Vector3(),b=new THREE.Vector3(),n=new THREE.Vector3();
 for(let j=0;j<idx.count;j+=3){
  const src=[0,1,2].map(k=>new THREE.Vector3().fromBufferAttribute(pos,idx.getX(j+k)));
  if(src.every(v=>v.y<=height+.000005))continue;
  const out=[];
  for(let k=0;k<3;k++){
   const u=src[k],v=src[(k+1)%3];
   const above=u.y>=height-.000005,other=v.y>=height-.000005;
   if(above)out.push(u);
   if(above!==other)out.push(u.clone().lerp(v,(height-u.y)/(v.y-u.y)));
  }
  n.fromBufferAttribute(normal,idx.getX(j));
  for(let k=2;k<out.length;k++){
   if(a.subVectors(out[k-1],out[0]).cross(b.subVectors(out[k],out[0])).lengthSq()<1e-14)continue;
   for(const p of [out[0],out[k-1],out[k]]){
    indices.push(coords.length/3);coords.push(p.x,p.y,p.z);normals.push(n.x,n.y,n.z);
   }
  }
 }
 const display=new THREE.BufferGeometry();
 display.setAttribute('position',new THREE.Float32BufferAttribute(coords,3));
 display.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));display.setIndex(indices);
 display.computeBoundingBox();display.computeBoundingSphere();m.geometry=display;m.userData.s7EndAtDeck=height;
}
export async function sourceUpdate(THREE,loader,root,mode,asStack=false){
 const level=sourceMatch(mode);
 if(!level)return;
 if(!panels.has(loader))panels.set(loader,loader.loadAsync(resource.href).then(g=>g.scene));
 const patch=await panels.get(loader),selected=patch.children.filter(o=>level==='*'||level===identify(o.name)||(!asStack&&level==='RF'&&identify(o.name)==='F07'&&/RF94.jamb/i.test(o.name)));
 const includesG0=level==='G0'||level==='*';
 if(!selected.length&&!includesG0)return;
 if(!selected.length||selected.some(o=>!identify(o.name)))throw Error('מקור תיקון המפלס אינו תואם');
 const old=[];let label;
 if(includesG0){
  const prefix=(level==='*'?'DETAIL_G0_|_':'')+'SOURCE_WALL_|_266';
  for(const suffix of ['','001']){
   const o=root.getObjectByName(prefix+suffix);
   if(!o?.isMesh||o.geometry.index?.count!==24)throw Error('מזהה קיר המחסן אינו תואם למקור');
   const box=new THREE.Box3().setFromObject(o);
   const wanted=[36.087051,0,18.404419,36.239445,2.65,19.852215];
   if([...box.min.toArray(),...box.max.toArray()].some((v,i)=>Math.abs(v-wanted[i])>.000025))throw Error('גבולות הקיר המקורי השתנו');
   old.push(o);
  }
 }
 if(level==='RF'||level==='*'){
  const prefix=level==='*'?'DETAIL_ROOF_|_':'';
  const n=prefix+'ROOF_CUTAWAY_wall_source_path_94-48';
  const o=root.getObjectByName(n);
  if(!o?.isMesh||o.geometry.index?.count!==36)throw Error('מזהה פתח מדרגות הגג אינו תואם למקור');
  const box=new THREE.Box3().setFromObject(o);
  const wanted=[14.527,31.59,16.203,15.174,38.55,16.402];
  if([...box.min.toArray(),...box.max.toArray()].some((v,i)=>Math.abs(v-wanted[i])>.0006))throw Error('גבולות דופן הקיר בגג השתנו');
  old.push(o);
 }
 // In the two full models the original illustrative sign had no backing
 // wall. The separate roof-west-stair asset retains its supported sign.
 if(level==='RF'||level==='*'){
  label=root.getObjectByName((level==='*'?'DETAIL_ROOF_|_':'')+'WEST_STAIR_|_PROPOSED_|_floor_identifier');
  if(!label?.isMesh)throw Error('תווית חדר המדרגות לא נמצאה');
 }
 const added=[];
 for(const o of selected){
  const copy=o.clone(true),code=identify(o.name);
  copy.traverse(m=>{
   if(!m.isMesh)return;
   m.geometry=m.geometry.clone();m.userData.s7SourceCorrection=code;
   m.userData.s7SourceName=o.name;m.castShadow=true;m.receiveShadow=true;
   if(!identify(m.name))m.name=o.name+'_'+m.name;
   if(/RF94.jamb/i.test(o.name)&&level!=='RF')endAtDeck(THREE,m,level==='*'?31.79:31.775);
  });
  added.push(copy);
 }
 for(const o of old)o.removeFromParent();
 if(label)label.removeFromParent();
 root.add(...added);root.updateMatrixWorld(true);
 root.userData.s7SourceCorrection={mode,omittedLabel:label?.name,replaced:old.map(o=>o.name),added:added.map(o=>o.name)};
}

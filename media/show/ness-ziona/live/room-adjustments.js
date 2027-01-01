import * as T from 'three';
import {revision09} from './core09.js?v=1201';
import {terrace09} from './terrace09.js';
import {REGIONS} from './assets/detail/edit-regions.js';
import {LAYERS} from './assets/detail/additions.js';

// The presentation never writes into a supplied GLB. Identify complete connected
// components by their material, original index/vertex counts and model-space bounds.
// In case of manifest/source drift, fail the load instead of editing adjacent masonry.
export async function reviseRoom(root,id,loader,models){
 let layers=LAYERS.filter(l=>id==='full-building'||l.level===id);
 if(id.startsWith('basement')||root.userData.room08)return;
 const roofJob=(id==='technical-roof'||id==='full-building')
  ?import('./assets/detail/crown-runtime.js').catch(error=>({error})):null;
 const elevation=id==='full-building'?0:(models.find(m=>m.id===id)?.buildingElevation||0);
 const revision=await revision09(root,id,loader,elevation),modern=!!revision?.group;
 if(modern)layers=[];
 const pending=(REGIONS[id]||[]).filter(r=>!modern||!r.target).concat(modern?revision.zones:[]),groups=new Map();
 root.updateMatrixWorld(true);
 for(const r of pending){
  const hits=[];
  root.traverse(n=>{
   if(n.isMesh&&n.material?.name===r.mat&&n.userData.role===r.role&&n.geometry.index?.count===r.indexCount&&n.geometry.getAttribute('position').count===r.count)hits.push(n)
  });
  if(hits.length!==1)throw Error('Room components do not match this source '+id+' '+r.mat);
  const node=hits[0];
  if(!groups.has(node))groups.set(node,[]);
  groups.get(node).push(r)
 }
 const report={backs:0,worktops:0,removedFaces:0,inserted:0,batches:0,wallFallback:false,layers:[],missing:[]};
 const available=new Set();
 if(modern){
  for(const zone of ['stairs','lobby','roofA','roofB','roofExitA','survey'])available.add(zone);
  root.add(revision.group);root.userData.core09=revision.report;
  report.layers.push('core9.glb');report.inserted=report.batches=revision.report.nodes;
  report.worktops=['floor-4','full-building'].includes(id)?1:0
 }else if(revision?.failed){
  report.wallFallback=true;report.missing.push('core9.glb')
 }
 const results=await Promise.all(layers.map(async spec=>{
  try{
   const revision=(await loader.loadAsync(new URL('./assets/detail/'+spec.file,import.meta.url).href)).scene;
   let inserted=0;
   const batches=new Map(),geometrySet=new Set(),toWorld=new T.Vector3(),normalMat=new T.Matrix3();
   revision.updateMatrixWorld(true);
   revision.traverse(n=>{
    if(!n.isMesh)return;
    const sourceRole=n.userData.role;
    const role=sourceRole==='A_slab'?'roof':sourceRole==='display_sill'?'floor':sourceRole==='glass'?'glass':n.userData.door&&!['wall','lintel','coordination'].includes(sourceRole)?'door':'wall';
    const material=n.material,key=material.uuid+'-'+role;
    if(!batches.has(key))batches.set(key,{role,material,points:[],normals:[],components:[]});
    const b=batches.get(key),g=n.geometry;
    b.components.push({name:n.name,...n.userData});
    const xyz=g.getAttribute('position');
    if(!g.getAttribute('normal'))g.computeVertexNormals();
    const normals=g.getAttribute('normal');
    normalMat.getNormalMatrix(n.matrixWorld);
    for(let i=0,count=g.index?.count??xyz.count;i<count;i++){
     const v=g.index?g.index.getX(i):i;
     toWorld.fromBufferAttribute(xyz,v).applyMatrix4(n.matrixWorld);
     b.points.push(toWorld.x,toWorld.y-elevation,toWorld.z);
     toWorld.fromBufferAttribute(normals,v).applyNormalMatrix(normalMat);
     b.normals.push(toWorld.x,toWorld.y,toWorld.z)
    }
    geometrySet.add(g);inserted++;
   });
   const grouped=new T.Group();
   for(const b of batches.values()){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(b.points,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(b.normals,3));
    const n=new T.Mesh(g,b.material);
    n.name=b.role+'__08_'+b.material.name;
    n.userData={role:b.role,source_class:b.material.name==='NZ8_Review'||spec.zone==='roofA'||b.role==='floor'?'illustrative':'derived',source_ids:({stairs:['model','model','model'],lobby:['model','model/02'],roofA:['model','model','model'],roofB:['model','model','model/23'],roofExitA:['model','model','model/23']})[spec.zone],components:b.components};
    grouped.add(n)
   }
   for(const g of geometrySet)g.dispose();
   if(inserted!==spec.nodes)throw Error('Incomplete replacement volumes');
   report.batches+=batches.size;
   report.inserted+=inserted;
   return {grouped,spec}
  }catch(err){
   report.wallFallback=true;
   report.missing.push(spec.file);
   console.warn('Detail layer unavailable. Retaining the original component.',spec.file,err);
   return null
  }
 }));
 for(const result of results.filter(Boolean)){
  const {grouped,spec}=result;
  if(spec.level==='ground'||spec.zone==='roofA'||spec.zone==='roofB'||spec.zone==='roofExitA')available.add(spec.zone);
  report.layers.push(spec.file);
  grouped.name='08 | '+spec.file;
  root.add(grouped)
 }
 for(const [node,parts] of groups){
  const g=node.geometry,original=g.getAttribute('position'),normals=g.getAttribute('normal');
  const xyz=new T.Vector3(),toLocal=node.matrixWorld.clone().invert();
  if(parts[0].triangles){
   const skip=new Set(parts.filter(p=>available.has(p.zone||'lobby')).flatMap(p=>p.triangles));
   if(!skip.size)continue;
   if(skip.size!==parts.filter(p=>available.has(p.zone||'lobby')).reduce((n,p)=>n+p.triangles.length,0))throw Error('Overlapping wall components in '+id);
   const next=[];
   for(let i=0;i<g.index.count;i+=3)if(!skip.has(i/3))next.push(g.index.getX(i),g.index.getX(i+1),g.index.getX(i+2));
   report.removedFaces+=skip.size;
   report.byZone??={};
   for(const part of parts){
    const zone=part.zone||'lobby';
    if(available.has(zone))report.byZone[zone]=(report.byZone[zone]||0)+part.triangles.length
   }
   if(next.length)g.setIndex(next);else node.removeFromParent();
   continue
  }
  // Preserve full precision when a rotated corner leaves the previous quantization range.
  const positions=new T.Float32BufferAttribute(new Float32Array(original.count*3),3);
  for(let i=0;i<original.count;i++)positions.setXYZ(i,original.getX(i),original.getY(i),original.getZ(i));
  for(const p of parts){
   const {pivot,target,bottom,top}=p;
   if(pivot)report.backs++;else report.worktops++;
   for(const i of p.vertices){
    xyz.fromBufferAttribute(original,i).applyMatrix4(node.matrixWorld);
    if(xyz.toArray().some((x,j)=>x<bottom[j]-.001||x>top[j]+.001))throw Error('Component location mismatch '+id+' '+p.mat);
    if(pivot){
     xyz.x=2*pivot[0]-xyz.x;xyz.z=2*pivot[1]-xyz.z;
     if(normals)normals.setXYZ(i,-normals.getX(i),normals.getY(i),-normals.getZ(i));
    }else{
     xyz.x=T.MathUtils.mapLinear(xyz.x,bottom[0],top[0],...target.x);
     xyz.z=T.MathUtils.mapLinear(xyz.z,bottom[2],top[2],...target.z)
    }
    xyz.applyMatrix4(toLocal);
    positions.setXYZ(i,xyz.x,xyz.y,xyz.z)
   }
  }
  g.setAttribute('position',positions);g.computeBoundingBox();g.computeBoundingSphere()
 }
 if(roofJob){
  try{
   const layer=await roofJob;
   if(layer.error)throw layer.error;
   report.crown=layer.reviseCrown(root,id,elevation)
  }catch(error){
   report.crown={applied:false};report.wallFallback=true;report.missing.push('crown-runtime.js');
   console.warn('Roof profile layer unavailable. Original profile retained.',error)
  }
 }
 root.userData.corner08=(id==='full-building'||id==='ground')&&available.has('lobby');
 if(modern&&(id==='full-building'||id==='floor-5')){
  try{report.terrace09=terrace09(root,elevation)}
  catch(e){report.missing.push('terrace09');console.warn('Original terrace retained.',e)}
 }
 root.userData.room08=report;
}

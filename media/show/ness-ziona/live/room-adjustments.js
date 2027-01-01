import * as T from 'three';
import {revision09} from './core09.js?v=1401';
import {terrace09} from './terrace09.js';
import {REGIONS} from './assets/detail/edit-regions.js';

// The presentation never writes into a supplied GLB. Identify complete connected
// components by their material, original index/vertex counts and model-space bounds.
// In case of manifest/source drift, fail the load instead of editing adjacent masonry.
export async function reviseRoom(root,id,loader,models){
 if(id.startsWith('basement')||root.userData.room08)return;
 const roofJob=(id==='technical-roof'||id==='full-building')
  ?import('./assets/detail/crown-runtime.js').catch(error=>({error})):null;
 const elevation=id==='full-building'?0:(models.find(m=>m.id===id)?.buildingElevation||0);
 const revision=await revision09(root,id,loader,elevation);
 const pending=(REGIONS[id]||[]).filter(r=>!r.target).concat(revision.zones),groups=new Map();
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
 const report={backs:0,worktops:0,removedFaces:0,inserted:0,batches:0,layers:[]};
 const available=new Set(['stairs','lobby','roofA','roofB','roofExitA','survey']);
  root.add(revision.group);root.userData.core09=revision.report;
  report.layers.push('core9.glb');report.inserted=report.batches=revision.report.nodes;
  report.worktops=['floor-4','full-building'].includes(id)?1:0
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
  const layer=await roofJob;
  if(layer.error)throw layer.error;
  report.crown=layer.reviseCrown(root,id,elevation)
 }
 root.userData.corner08=id==='full-building'||id==='ground';
 if(id==='full-building'||id==='floor-5')report.terrace09=terrace09(root,elevation);
 root.userData.room08=report;
}

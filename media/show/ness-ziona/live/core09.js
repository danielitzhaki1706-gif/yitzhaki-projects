import {fetchModel as download} from '../../../../transport.js?v=1201';
import * as T from 'three';
import {cut09} from './assets/detail/regions09.js';

// The reference model remains immutable on disk. A floor only adopts the survey
// after a complete local layer has passed validation against its source geometry.
const cache=new Map();
function request(url,loader){
 if(!cache.has(url))cache.set(url,download(url).then(bytes=>loader.parseAsync(bytes,new URL('.',url).href)).catch(e=>{cache.delete(url);throw e}));
 return cache.get(url)
}
function compact(g,start,size){
 if(start===0&&g.index.count===size)return g.clone();
 const refs=new Map(),ind=new Uint32Array(size),out=new T.BufferGeometry();
 for(let i=0;i<size;i++){
  const a=g.index.getX(start+i);
  if(!refs.has(a))refs.set(a,refs.size);
  ind[i]=refs.get(a)
 }
 out.setIndex(new T.BufferAttribute(refs.size<=65535?new Uint16Array(ind):ind,1));
 for(const [key,src] of Object.entries(g.attributes)){
  const ar=new Float32Array(src.itemSize*refs.size);
  for(const [a,b] of refs) for(let k=0;k<src.itemSize;k++) ar[b*src.itemSize+k]=src.getComponent(a,k);
  out.setAttribute(key,new T.BufferAttribute(ar,src.itemSize))
 }
 return out
}
async function stage(id,loader,elevation,kind){
 const url=new URL('./assets/detail/'+kind+'.glb',import.meta.url).href;
 const {scene}=await request(url,loader),group=new T.Group();
 group.name='09 | '+kind+' / '+id;
 const report={triangles:0,nodes:0,roles:{},file:kind+'.glb',level:id};
 scene.traverse(n=>{
  if(!n.isMesh)return;
  const {role,spans}=n.userData;
  if(!role||!spans||!n.geometry.index)throw Error('Layer metadata missing');
  if(!spans[id]&&id!=='full-building')return;
  const [from,count]=id==='full-building'?[0,n.geometry.index.count]:spans[id];
  if(count%3||from<0||from+count>n.geometry.index.count)throw Error('Incomplete floor '+id);
  const g=compact(n.geometry,from,count);
  const m=n.material.clone(),mesh=new T.Mesh(g,m);
  mesh.name=n.name;
  mesh.position.y=-elevation;
  mesh.userData={role,source_class:['furniture','glass'].includes(role)?'illustrative':'derived',source_ids:role==='stairs'?['model','model']:role==='door'?['model']:role==='furniture'?['01']:['model–model'],revision:9};
  if(role==='glass'){m.transparent=true;m.depthWrite=false}
  if(role==='stairs')mesh.userData.arrival09=kind==='overhead9';
  group.add(mesh);
  report.nodes++;report.triangles+=count/3;
  report.roles[role]=(report.roles[role]||0)+count/3
 });
 if(!report.nodes)throw Error('Requested level missing from layer '+kind+' / '+id);
 return {group,report}
}
export async function revision09(root,id,loader,elevation){
 if(!cut09[id])return null;
 try{
  const task=stage(id,loader,elevation,'core9');
  const zones=cut09[id].map(region=>{
   const {ranges,all,...data}=region,triangles=[];
   if(all)for(let i=0;i<region.indexCount/3;i++)triangles.push(i);
   else for(let i=0;i<ranges.length;i+=2)for(let k=0;k<ranges[i+1];k++)triangles.push(ranges[i]+k);
   return {...data,zone:'survey',triangles}
  });
  const result=await task;
  for(const z of zones){
   let n=0;
   root.traverse(o=>{if(o.isMesh&&o.material?.name===z.mat&&o.userData.role===z.role&&o.geometry.index?.count===z.indexCount&&o.geometry.getAttribute('position').count===z.count)n++});
   if(n!==1||z.triangles.at(-1)>=z.indexCount/3)throw Error('Original geometry does not match patch '+id+' '+z.mat)
  }
  return {...result,zones}
 }catch(error){
  console.warn('Survey unavailable, using complete previous floor.',error);
  return {failed:true}
 }
}
export async function overhead09(root,id,loader,models){
 if(!root.userData.core09)return false;
 if(!/^floor-[1-5]$|^technical-roof$|^ground$/.test(id)||root.userData.overhead09)return true;
 try{
  const level=models.find(m=>m.id===id);
  const {group,report}=await stage(id,loader,level.buildingElevation,'overhead9');
  root.userData.overhead09=report;root.add(group);
  if(id==='technical-roof')root.userData.arrival08={...report,source:'model, model · 09',landings:['A','B']};
  else root.userData.slab07={...report,from:report.file,source:'W610'+(id==='ground'?1:Number(id.at(-1))+1)}
 }catch(e){
  root.userData.room08.wallFallback=true;
  root.userData.room08.missing.push('overhead9.glb');
  console.warn('Isolated overhead layer unavailable.',e)
 }
 return true
}
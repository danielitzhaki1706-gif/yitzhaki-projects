import * as T from 'three';
import {CROWN} from './crown-data.js';

// Entries are verified during export against both 08S originals and 08T references.
// Index ranges refer to exact quantized attributes, never a proximity selection.
function visit(runs,fn){
 for(let p=0;p<runs.length;p+=2){
  const hi=runs[p]+runs[p+1];
  for(let i=runs[p];i<hi;i++)fn(i)
 }
}
function stage(root,spec,base){
 const hits=[];
 root.traverse(n=>{
  if(n.isMesh&&n.userData.role==='wall'&&n.material.name===spec.mat&&n.geometry.index?.count===spec.count&&n.geometry.attributes.position.count===spec.vertices)hits.push(n)
 });
 if(hits.length!==1)throw Error('Roof source mismatch '+spec.mat);
 const n=hits[0],g=n.geometry,pos=g.attributes.position,normal=g.attributes.normal;
 const scale=n.scale.y,shift=n.position;
 if(!pos.normalized||!normal?.normalized||!g.index.array||n.quaternion.w!==1||n.scale.x!==scale||n.scale.z!==scale)throw Error('Unexpected roof transform');
 const v=new T.Vector3(),temp=new T.Vector3(),norm=new T.Vector3();
 const prepared=[];
 let signature=2166136261;
 const mix=k=>{signature=Math.imul(signature^k,16777619)>>>0};
 for(const [tag,indices] of spec.moves){
  const tx=CROWN.matrix[tag],panel=typeof tag==='string'&&!tx;
  const delta=panel?Number(tag.slice(1)):tag;
  const normalMatrix=tx&&new T.Matrix3().set(...tx.flatMap(r=>r.slice(0,3))).invert().transpose();
  visit(indices,i=>{
   mix(i);
   v.fromBufferAttribute(pos,i);norm.fromBufferAttribute(normal,i);
   for(const k of ['x','y','z']){mix(Math.round(v[k]*32767));mix(Math.round(norm[k]*32767))}
   if(tx){
    // Rotate each actual 45 x 65 mm cross-section around its original axis centre.
    const x=v.x*scale+shift.x,y=-v.z*scale-shift.z,z=v.y*scale+shift.y+base;
    const map=r=>r[0]*x+r[1]*y+r[2]*z+r[3];
    v.set((map(tx[0])-shift.x)/scale,(map(tx[2])-shift.y-base)/scale,(-map(tx[1])-shift.z)/scale);
    temp.set(norm.x,-norm.z,norm.y).applyMatrix3(normalMatrix).normalize();
    norm.set(temp.x,temp.z,-temp.y)
   }else{
    v.y+=delta/scale;
    if(panel&&Math.abs(norm.y)>.01){norm.y*=1.3;norm.normalize()}
   }
   if(!Number.isFinite(v.y)||Math.max(Math.abs(v.x),Math.abs(v.y),Math.abs(v.z))>1.000001)throw Error('Roof range mismatch');
   prepared.push([i,v.x,v.y,v.z,norm.x,norm.y,norm.z])
  })
 }
 let count=0;
 visit(spec.remove,id=>{
  mix(id);for(let k=0;k<3;k++)mix(g.index.getX(id*3+k));
  count++
 });
 if(signature!==spec.signature)throw Error('Roof source fingerprint mismatch '+spec.mat+' '+signature);
 let replacement=null;
 if(count){
  const a=g.index.array,target=new a.constructor(a.length-3*count);
  let src=0,dst=0;
  for(let k=0;k<spec.remove.length;k+=2){
   const end=spec.remove[k]*3;
   target.set(a.subarray(src,end),dst);
   dst+=end-src;src=end+spec.remove[k+1]*3
  }
  target.set(a.subarray(src),dst);
  replacement=new T.BufferAttribute(target,1)
 }
 return {updated:prepared.length,removed:count,commit(){
  for(const [i,x,y,z,a,b,c] of prepared){
   pos.setXYZ(i,x,y,z);normal.setXYZ(i,a,b,c)
  }
  if(replacement)g.setIndex(replacement);
  pos.needsUpdate=true;normal.needsUpdate=true;
  g.computeBoundingBox();g.computeBoundingSphere()
 }}
}
export function reviseCrown(root,id,base){
 const entries=CROWN.models[id];
 if(!entries)return null;
 const parts=entries.map(e=>stage(root,e,base));
 const result={applied:true,panels:12,uprights:11,rails:2,updated:0,removed:0};
 for(const p of parts){p.commit();result.updated+=p.updated;result.removed+=p.removed}
 return result
}

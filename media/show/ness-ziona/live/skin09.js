import * as T from 'three';
import {panes09} from './assets/detail/panes09.js';

function skin(entries,back,elev){
 const pos=[],nor=[],uv=[],seed=[],idx=[];
 const point=new T.Vector3(),du=new T.Vector3(),dv=new T.Vector3(),normal=new T.Vector3();
 function put(p,n,u,v,s){
  pos.push(p.x,p.y-elev,p.z);nor.push(n.x,n.y,n.z);
  uv.push(u,v);seed.push(s)
 }
 for(let order=0;order<entries.length;order++){
  const row=entries[order];
  const corners=Array.from({length:8},(_,i)=>new T.Vector3().fromArray(row,2+i*3).multiplyScalar(1e-6));
  const [a,b,c,d,h]=corners;
  const outward=Math.sign(normal.subVectors(b,a).cross(du.subVectors(c,a)).dot(dv.subVectors(a,h)));
  if(!outward)throw Error('Degenerate glazing panel');
  const salt=((row[2]*31+row[4]*17+row[3]*11)%997+997)%997/997;
  const U=row[1]?12:1,V=row[1]?16:1,start=pos.length/3;
  const [A,B,C,D]=corners.slice(back?4:0),sign=back?-outward:outward;
  const ab=du.clone().subVectors(B,A),dc=du.clone().subVectors(C,D),ad=dv.clone().subVectors(D,A),bc=dv.clone().subVectors(C,B);
  for(let j=0;j<=V;j++)for(let i=0;i<=U;i++){
   const u=i/U,v=j/V;
   du.lerpVectors(ab,dc,v);dv.lerpVectors(ad,bc,u);
   point.lerpVectors(A,D,v).addScaledVector(du,u);
   normal.crossVectors(du,dv).normalize().multiplyScalar(sign);
   put(point,normal,u,v,salt);
   if(i&&j){
    const t=start+j*(U+1)+i;
    if(sign>0)idx.push(t-U-2,t-U-1,t,t-U-2,t,t-1);
    else idx.push(t-U-2,t,t-U-1,t-U-2,t-1,t)
   }
  }
  if(back){
   for(let side=0;side<4;side++){
    const next=(side+1)%4,steps=side%2?V:U;
    const a=corners[side],b=corners[next],c=corners[next+4],d=corners[side+4];
    normal.crossVectors(du.subVectors(d,a),dv.subVectors(c,a)).normalize().multiplyScalar(outward);
    for(let i=0;i<=steps;i++){
     const t=i/steps,x=side===0?t:side===1?1:side===2?1-t:0,y=side===0?0:side===1?t:side===2?1:1-t;
     const q=pos.length/3;
     put(point.lerpVectors(a,b,t),normal,x,y,salt);
     put(point.lerpVectors(d,c,t),normal,x,y,salt);
     if(i)outward>0?idx.push(q-2,q-1,q+1,q-2,q+1,q):idx.push(q-2,q+1,q-1,q-2,q,q+1)
    }
   }
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('batch09',new T.Float32BufferAttribute(seed,1));
 g.setIndex(idx);g.computeBoundingBox();g.computeBoundingSphere();return g
}
export function refineSkin(root,id,models){
 if(root.userData.skin09||!panes09[id]&&id!=='full-building')return;
 const defs=id==='full-building'?Object.values(panes09).flat():panes09[id];
 const changes=[],elev=models.find(x=>x.id===id)?.buildingElevation||0;
 for(let kind=0;kind<=1;kind++){
  const set=defs.filter(d=>d[0]===kind);
  if(!set.length)continue;
  for(let back=0;back<2;back++){
   const matches=[];
   root.traverse(n=>{
    if(n.isMesh&&n.userData.role==='glass'&&n.material?.name==='FINISH V2 / '+(kind?'guard glass':'glazing')&&n.geometry.index?.count===set.length*(back?30:6))matches.push(n)
   });
   if(matches.length!==1)throw Error('Glazing source changed '+id+' / '+kind+' / '+back);
   changes.push([matches[0],skin(set,back,elev)])
  }
 }
 let triangles=0;
 for(const [node,g]of changes){
  node.scale.setScalar(1);node.position.set(0,0,0);node.quaternion.identity();node.updateMatrix();
  node.geometry.dispose();node.geometry=g;triangles+=g.index.count/3
 }
 root.updateMatrixWorld(true);
 root.userData.skin09={panels:defs.length,grids:defs.reduce((n,p)=>n+p[1],0),triangles}
}
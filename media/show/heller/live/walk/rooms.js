// Interior walk on the supplied lobby finish or F04 floor surface. Separate
// stations are explicit because the connecting lift has no traversable model.
import {createFloorIndex} from './floor-index.js?v=20261022-r7';
import {pointInPolygon,segmentDistance} from './navigation.js';
export const spaces={
 lobby:{model:'lower-arrival',label:'מבואת הכניסה',floor:-.43,lo:-.66,hi:-.29,support:/main.lobby.asphalt.surface/i,bounds:[2.5,-1.95,18.93,10.51]},
 office:{model:'office-floor-04',label:'חלל העבודה · 04',floor:19.535,lo:19.53,hi:19.58,support:/registered.floor.slab|circulation.finish|lobby.floor.extent|^07D_F04_.+shelter.finish$/i,bounds:[-4.2,-13,45.6,26.2]}
};
export function roomPhysics(THREE,meshes,space,radius=.25){
 const {bounds,lo,hi,support}=space;
 const surfaces=meshes.filter(m=>support.test(m.name));
 if(!surfaces.length)throw Error('לא נמצאה רצפת המקור של התחנה');
 const index=createFloorIndex(THREE,surfaces,{bounds,maxHeight:hi+.025,cellSize:1.5});
 const obstacles=new Map(),key=(x,z)=>Math.floor(x)*1000+Math.floor(z);
 const points=[new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3()];
 const stats={surfaces:surfaces.length,triangles:0,blocked:0,substeps:0};
 // Project all relevant triangles, including glass, furniture tops and railings.
 // Conservative across a small height range. Gaps in the floor remain impassable.
 for(const mesh of meshes){
  if(surfaces.includes(mesh))continue;
  const g=mesh.geometry,p=g.attributes.position,idx=g.index;
  const end=Math.min(idx?.count??p.count,g.drawRange.start+g.drawRange.count);
  for(let i=g.drawRange.start;i+2<end;i+=3){
   for(let k=0;k<3;k++)points[k].fromBufferAttribute(p,idx?idx.getX(i+k):i+k).applyMatrix4(mesh.matrixWorld);
   const [a,b,c]=points;
   if(Math.max(a.y,b.y,c.y)<lo+.17||Math.min(a.y,b.y,c.y)>hi+1.88)continue;
   const x0=Math.max(bounds[0],Math.min(a.x,b.x,c.x)-radius),x1=Math.min(bounds[2],Math.max(a.x,b.x,c.x)+radius);
   const z0=Math.max(bounds[1],Math.min(a.z,b.z,c.z)-radius),z1=Math.min(bounds[3],Math.max(a.z,b.z,c.z)+radius);
   if(x0>x1||z0>z1)continue;
   const tri={x0,x1,z0,z1,t:points.map(v=>[v.x,v.z])};stats.triangles++;
   for(let x=Math.floor(x0);x<=Math.floor(x1);x++)for(let z=Math.floor(z0);z<=Math.floor(z1);z++){
    const k=key(x,z);if(!obstacles.has(k))obstacles.set(k,[]);obstacles.get(k).push(tri);
   }
  }
 }
 const rim=Array.from({length:12},(_,i)=>[radius*Math.cos(i*Math.PI/6),radius*Math.sin(i*Math.PI/6)]);
 function floorAt(p,y=space.floor){const h=index.floorAt(p,y);return h!==null&&h>=lo&&h<=hi?h:null;}
 function supportAt(p,y=space.floor){
  const [x,z]=p,h=floorAt(p,y);
  if(h===null||Math.abs(h-y)>.23)return null;
  for(const {x0,x1,z0,z1,t}of obstacles.get(key(x,z))||[]){
   if(x<x0||x>x1||z<z0||z>z1)continue;
   if(pointInPolygon(p,t)||t.some((v,i)=>segmentDistance(p,v,t[(i+1)%3])<radius))return null;
  }
  for(const [dx,dz]of rim){const n=floorAt([x+dx,z+dz],h);if(n===null||Math.abs(n-h)>.085)return null;}
  return h;
 }
 function move(position,feet,delta){
  if(!delta.every(Number.isFinite)||Math.hypot(...delta)>.5)throw Error('Walking step outside range');
  const count=Math.max(1,Math.ceil(Math.hypot(...delta)/.035)),[dx,dz]=delta.map(v=>v/count);
  for(let i=0;i<count;i++){
   stats.substeps++;const next=[position[0]+dx,position[1]+dz],height=supportAt(next,feet);
   if(height===null){stats.blocked++;return{position,feet,blocked:true};}
   position=next;feet=height;
  }
  return{position,feet,blocked:false};
 }
 return{supportAt,move,floorAt,stats};
}
export const stations={
 ground:{label:'הרחוב והקבלה',eye:[26.42,.12],level:0,points:[[25.635,-7.102],[27.419037,-3.75316],[27.120849,-2.590799],[26.425078,.121378],[26,3.5],[25.5,4.8]]},
 office:{label:'חלל עבודה',eye:[36,2.8],level:19.535,points:[[26,5.78],[32.3,5.78],[35,5.78]]},
 meeting:{label:'חדר הישיבות',eye:[30.35,21.96],level:19.535,points:[[30.3,18.1],[30.3,19.935],[32.49,19.935],[32.49,22.36]]},
 lobby:{label:'הרחבה המערבית',eye:[11,5.2],level:-.43,points:[[4,1.2],[6.5,5],[10,5],[14.5,5]]}
};
export const journey=['ground','office','meeting','office','ground'];
export function roomMap(canvas,mode,pos,yaw,physics){
 const ctx=canvas.getContext('2d'),w=200,h=150;
 // Both office production anchors sit outside the old 22–44 m crop.
 // Show the entire surveyed floor, keeping a metric aspect and marker margin.
 const [a,b,c,d]=(mode==='lobby'?spaces.lobby:spaces.office).bounds;
 const scale=Math.max((c-a)/(w-24),(d-b)/(h-24));
 const x0=(a+c-w*scale)/2,x1=x0+w*scale,z0=(b+d-h*scale)/2,z1=z0+h*scale;
 const pt=([x,z])=>[(x-x0)*w/(x1-x0),(z-z0)*h/(z1-z0)];
 if(!physics.plan||physics.plan.station!==mode){
  const plan=document.createElement('canvas');plan.width=w*2;plan.height=h*2;
  const c=plan.getContext('2d');c.scale(2,2);
  for(let u=0;u<w;u+=1.5)for(let v=0;v<h;v+=1.5){
   const p=[x0+u*(x1-x0)/w,z0+v*(z1-z0)/h];
   if(physics.floorAt(p)===null)continue;
   c.fillStyle=physics.supportAt(p)===null?'#8fa6a5':'#dce6dc';c.fillRect(u,v,1.5,1.5);
  }
  c.strokeStyle='#245f62';c.lineWidth=1.7;c.setLineDash([4,3]);c.beginPath();
  stations[mode].points.forEach((p,i)=>i?c.lineTo(...pt(p)):c.moveTo(...pt(p)));c.stroke();
  physics.plan={station:mode,canvas:plan};
 }
 canvas.width=w*2;canvas.height=h*2;ctx.drawImage(physics.plan.canvas,0,0);ctx.scale(2,2);
 const xy=pt(pos);canvas.dataset.marker=xy.map(x=>x.toFixed(2)).join(',');
 ctx.translate(...xy);ctx.save();ctx.rotate(-yaw);
 ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,26,-2.2,-.94);ctx.closePath();ctx.fillStyle='#07594f44';ctx.fill();
 ctx.restore();ctx.beginPath();ctx.arc(0,0,10,0,2*Math.PI);ctx.fillStyle='#c17f45';ctx.fill();
 ctx.rotate(-yaw);ctx.fillStyle='#0d303b';ctx.strokeStyle='white';ctx.lineWidth=1.6;
 ctx.beginPath();ctx.moveTo(0,-9);ctx.lineTo(6,6);ctx.lineTo(0,3);ctx.lineTo(-6,6);ctx.closePath();ctx.fill();ctx.stroke();
}

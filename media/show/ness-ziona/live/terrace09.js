import * as T from 'three';
import {deck} from './assets/detail/deck09.js';

// Web representation of the terrace's visible 08T tufts, café settings,
// levelling feet and the 09 cane panels. No changes to the slab or parapet.
export function terrace09(root,elevation){
 const spans={green:[114816,0,36608],leaf_light:[66240,0,21120],limestone:[8556,0,2728],
  soil:[11424,188,648,836,1296,1484,1852,2040,2408,2596,2688,2876,2968,3156,3248,3436,3528]};
 const old=[];
 root.traverse(o=>{
  if(!o.isMesh||o.userData.role!=='furniture')return;
  const row=spans[o.material?.name],g=o.geometry;
  if(!row||g.index?.count!==row[0])return;
  const keep=[];let start=0;
  for(let k=1;k<row.length;k+=2){
   for(let j=start;j<3*row[k];j++)keep.push(g.index.getX(j));
   start=3*row[k+1]
  }
  for(let j=start;j<row[0];j++)keep.push(g.index.getX(j));
  old.push([g,keep])
 });
 if(old.length!==4||deck.plants.length<18||deck.chairs.length!==48)throw Error('Incorrect terrace assembly');
 const pos=[],colors=[],uv=[],idx=[],nodes=[];
 let seed=4002456;
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
 function vertex(x,y,z,tint,light,u=0,v=0){
  pos.push(x,y-elevation,z);uv.push(u,v);colors.push(tint[0]*light,tint[1]*light,tint[2]*light)
 }
 function finish(name,opt={}){
  const g=new T.BufferGeometry();g.setIndex(idx);
  for(const [key,data,n]of [['position',pos,3],['color',colors,3],['uv',uv,2]])g.setAttribute(key,new T.Float32BufferAttribute(data,n));
  g.computeVertexNormals();g.computeBoundingSphere();
  pos.length=colors.length=uv.length=idx.length=0;
  const m=new T.MeshStandardMaterial({roughness:.69,side:T.DoubleSide,vertexColors:true,...opt});
  m.name='09 / '+name;
  const n=new T.Mesh(g,m);n.name='09 / '+name;n.userData={role:'furniture',source_class:'illustrative',revision:9};
  nodes.push(n)
 }
 const palette=[[.052,.104,.022],[.129,.175,.024],[.035,.076,.016],[.081,.149,.051],[.167,.231,.038],[.274,.193,.091]];
 // Each tuft is shaped from the 08T profile, decimated to 106 curved strips.
 for(const [x,y,z,height]of deck.plants){
  for(let j=0;j<106;j++){
   const r=Math.sqrt(rnd()),size=height*(.78+.43*rnd()),a=j*2.39996;
   const x0=x+.13*r*Math.sin(a),z0=z+.13*r*Math.cos(a);
   const gamma=a+.85-rnd()*1.7,u=Math.sin(gamma),v=Math.cos(gamma);
   const reach=(.085+.355*r)*size,h=(.85-.36*r)*size,bend=r**1.37*(.225+.297*rnd())*size,twist=(rnd()-.5)*.76;
   const w=(.011+.019*rnd())*size,col=palette[Math.floor((r>.72?6:4)*rnd())];
   for(let k=0;k<=4;k++){
    const t=k*.25,span=reach*t**1.59,off=twist*t*reach,radius=w*(.54+.62*Math.sin(Math.PI*t))*(1.019-t**5);
    const i=pos.length/3;
    for(const s of [-1,1]){
     const q=radius*s*Math.cos(1.33*t)+off;
     vertex(x0+span*u+q*v,y+h*t-bend*t**2.8+radius*s*Math.sin(1.33*t),z0+span*v-q*u,col,(.39+t*.88)*(s>0?.84:1.08))
    }
    if(k)idx.push(i-2,i-1,i,i,i-1,i+1)
   }
  }
 }
 finish('New Zealand flax',{roughness:.61});
 function lathe(x,y,z,profile,col,sides=10){
  const first=pos.length/3;
  profile.forEach(([r,h],k)=>{
   for(let s=0;s<sides;s++){
    const a=s*2*Math.PI/sides;
    vertex(x+r*Math.cos(a),y+h,z+r*Math.sin(a),col,.75+.25*Math.min(1,k/2));
    if(k){
     const j=first+k*sides,i=j+s,b=j+(s+1)%sides;
     idx.push(i-sides,i,b-sides,b-sides,i,b)
    }
   }
  })
 }
 const bronze=[.043,.036,.027],oat=[.63,.57,.48],coffee=[.079,.032,.015];
 for(const [x,y,z,r,h]of deck.bases)lathe(x,y,z,[[r,0],[r,h]],bronze,r>.05?16:7);
 for(const [x,y,z]of deck.cups){
  lathe(x,y,z,[[.046,0],[.068,.008],[.068,.012],[0,.007]],oat,12);
  lathe(x,y,z,[[.027,.007],[.046,.067],[.043,.073],[.037,.071]],oat,12);
  lathe(x,y,z,[[.037,.071],[0,.071]],coffee,12)
 }
 for(const [x,y,z]of deck.vases){
  lathe(x,y,z,[[.032,0],[.046,.026],[.046,.061],[.028,.09],[.016,.113],[.017,.134],[.011,.134]],rnd()>.54?[.025,.111,.112]:[.352,.106,.041],14);
  for(let j=0;j<4;j++){
   const a=j*2.39996,p=Math.sin(a),q=Math.cos(a),h=.16+.074*rnd();
   const ox=(t)=>x+t*.065*p,oz=(t)=>z+t*.065*q;
   for(let k=0;k<10;k++){
    const t=k*.1,s=k%2?1:-1,i=pos.length/3;
    const core=y+.126+h*t;
    vertex(ox(t)-.0017*q,core,oz(t)+.0017*p,bronze,.9);
    vertex(ox(t)+.0017*q,core,oz(t)-.0017*p,bronze,.9);
    vertex(ox(t+.1),core+h*.1,oz(t+.1),bronze,.9);
    idx.push(i,i+1,i+2);
    if(k<2)continue;
    const leaf=palette[j];
    vertex(ox(t),core,oz(t),leaf,.6);
    vertex(ox(t)+q*s*.027,core+.034,oz(t)-p*s*.027,leaf,1);
    vertex(ox(t)+q*s*.009+.021*p,core+.019,oz(t)-p*s*.009+.021*q,leaf,.8);
    idx.push(i+3,i+4,i+5)
   }
  }
 }
 finish('Bistro');
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
 const brush=canvas.getContext('2d');
 brush.fillStyle='#545454';brush.fillRect(0,0,256,256);
 for(let y=0;y<16;y++)for(let x=0;x<16;x++){
  const u=x*16,v=y*16,across=(x+y)%2;
  for(let w=0;w<14;w++){
   const col=Math.round(141+95*Math.sin(w*Math.PI/13)+rnd()*15);
   brush.fillStyle='rgb('+col+','+col+','+col+')';
   if(across)brush.fillRect(u,v+w+1,16,1);else brush.fillRect(u+w+1,v,1,16)
  }
 }
 const map=new T.CanvasTexture(canvas);map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;
 for(const [x,y,z,a,pair]of deck.chairs){
  const u=Math.cos(a),v=Math.sin(a),tint=pair?[.441,.228,.084]:[.077,.104,.068];
  for(const side of [-1,1]){
   const i=pos.length/3;
   for(const t of [-1,1])for(const s of [-1,1]){
    const r=.179*s,b=.029*side;
    vertex(x+r*u-b*v,y+t*.13,z-r*v-b*u,tint,1,1+s,.72*(1+t))
   }
   idx.push(i,i+1,i+2,i+2,i+1,i+3)
  }
 }
 finish('Cane',{map,roughness:.73});
 let removed=0;
 for(const [g,keep]of old){removed+=(g.index.count-keep.length)/3;g.setIndex(keep)}
 root.add(...nodes);
 return {plants:deck.plants.length,backs:deck.chairs.length,feetAndCaps:deck.bases.length,vases:deck.vases.length,cups:deck.cups.length,removed,inserted:nodes.reduce((n,m)=>n+m.geometry.index.count/3,0)}
}

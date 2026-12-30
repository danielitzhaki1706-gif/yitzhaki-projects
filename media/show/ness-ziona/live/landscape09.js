import * as T from 'three';
import {land09} from './assets/detail/land09.js';

// Each planting point is registered to an illustrative 09 master placement.
// Compact prototypes match the silhouette and palette of that distant layer.
export function roadside09(){
 const root=new T.Group(),v=new T.Object3D(),rgb=new T.Color();
 root.name='09 · מבט רחוק';
 const palette=[[.084,.055,.034],[.016,.047,.019],[.028,.076,.024],[.045,.098,.028],[.071,.124,.052],[.147,.179,.066],[.014,.038,.023],[.017,.049,.026],[.019,.072,.028],[.038,.081,.035],[.07,.105,.041],[.133,.148,.053],[.21,.234,.076],[.356,.276,.098],[.452,.36,.166],[.57,.437,.211]];
 let seed=934586;
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
 const positions=[],colors=[],uv=[],shaders=new Set();
 const add=(a,b,c,col,k=1)=>{
  positions.push(...a.slice(0,3),...b.slice(0,3),...c.slice(0,3));
  for(const x of [a,b,c])uv.push(x[3]??.025,x[4]??.025);
  for(const scale of [k*.88,k,k*1.05])for(const f of col)colors.push(f*scale)
 };
 const quad=(a,b,c,d,col,k=1)=>{add(a,b,c,col,k);add(a,c,d,col,k)};
 function geometry(){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.computeVertexNormals();g.computeBoundingSphere();uv.length=0;
  positions.length=colors.length=0;return g
 }
 function batch(name,rows,material,fn){
  const mesh=new T.InstancedMesh(geometry(),material,rows.length);
  mesh.name='09 / '+name;mesh.userData.presentationOnly=true;
  rows.forEach((row,i)=>fn(mesh,row,i));
  mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();root.add(mesh);
  shaders.add(material);return mesh
 }
 // A procedural cluster of bent leaflets. The alpha mask has no photographic source.
 const image=document.createElement('canvas');image.width=image.height=256;
 const paint=image.getContext('2d');
 for(let j=0;j<2450;j++){
  const a=j*2.399963,r=Math.sqrt(rnd())*114,px=128+Math.cos(a)*r,py=128+Math.sin(a)*r;
  const light=Math.round((1-r/364)*(.62+.41*rnd())*255);
  paint.fillStyle='rgb('+light+','+light+','+Math.round(light*.92)+')';
  paint.beginPath();paint.ellipse(px,py,3+5*rnd(),1.1+1.85*rnd(),a+rnd()*2.4,0,Math.PI*2);paint.fill()
 }
 paint.fillStyle='white';paint.fillRect(0,236,20,20);
 const map=new T.CanvasTexture(image);map.colorSpace=T.NoColorSpace;map.anisotropy=2;
 const leaves=new T.MeshLambertMaterial({map,alphaTest:.31,alphaToCoverage:true,vertexColors:true,side:T.DoubleSide,emissive:0x090e05});
 const five=Array.from({length:5},(_,i)=>i*Math.PI*2/5);
 function limb(x,y,z,u,v,w,a,b){
  const s=(x,y,z,r,t)=>[x+Math.cos(t)*r,y,z+Math.sin(t)*r];
  for(let i=0;i<5;i++){
   const p=five[i],q=five[(i+1)%5];
   quad(s(x,y,z,a,p),s(u,v,w,b,p),s(u,v,w,b,q),s(x,y,z,a,q),palette[0],.8)
  }
 }
 function crown(x,y,z,r,h,c,n=8){
  for(let i=0;i<5;i++){
   const a=i*2.399963,t=r*.4*rnd(),o=(rnd()-.5)*.28;
   const face=(u,v)=>{
    const w=(2*u-1)*r*(1.15-.06*i),l=(2*v-1)*h;
    return [x+w*Math.cos(a)+(t+l*o)*Math.sin(a),y+l+Math.cos(a)*h*.12,z+w*Math.sin(a)-(t+l*o)*Math.cos(a),u,v]
   };
   const col=palette[Math.min(c+Math.floor(3*rnd()),10)];
   quad(face(0,0),face(1,0),face(1,1),face(0,1),col,1.5)
  }
 }
 function grow(m,[x,y,z,h,r],i){
  v.position.set(x,y,z);v.scale.set(r,h,r);v.rotation.set(0,rnd()*6.283,0);
  const isHerb=h<2, phase=Math.sin(18.93*x+7.8*z);
  if(isHerb){
   // Each clump keeps its planting pivot and bends in the same mild breeze.
   v.scale.x*=.84+.25*phase;v.scale.z*=.95-.23*phase
  }
  v.updateMatrix();
  if(isHerb){
   v.matrix.elements[4]+=h*(.17+.095*phase);
   v.matrix.elements[6]-=h*(.055+.075*Math.sin(x+.23*z))
  }
  m.setMatrixAt(i,v.matrix);
  rgb.setRGB(.75+.55*rnd(),.83+.36*rnd(),.71+.53*rnd());
  if(isHerb){
   const ochre=.5+.5*Math.sin(1.39*x+.63*z+phase*1.8);
   rgb.r*=.6+.64*ochre;rgb.g*=1.08-ochre*.13;rgb.b*=1.22-.29*ochre;
   rgb.multiplyScalar(.91+.19*Math.cos(5.1*z))
  }
  m.setColorAt(i,rgb)
 }
 limb(0,-.02,0,.04,.71,.037,.044,.021);
 for(let j=0;j<16;j++){
  const a=j*2.39996,r=.67-.036*j,x=r*Math.cos(a)+.08,z=r*Math.sin(a),y=.643+.015*j+.06*rnd();
  if(j<10)limb(.026,.326+j*.027,.02,x,y,z,.016,.006);
  crown(x,y,z,.295+rnd()*.093,.102+.047*rnd(),1+Math.floor(3*rnd()))
 }
 batch('pine',land09.pine,leaves,grow);
 limb(0,-.02,0,.08,.71,.05,.123,.04);
 for(let j=0;j<11;j++){
  const a=j*2.4,t=j/11,r=(.45+.44*Math.sin(Math.PI*t)**.52)*(1-.68*t*t);
  crown(.19*Math.cos(a)+.08*t,.18+.078*j,.19*Math.sin(a),r,.142,6+Math.floor(3*rnd()))
 }
 batch('spire',land09.spire,leaves,grow);
 const grassy=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 const close=[],far=[];
 for(const row of land09.herbs){
  const [x,y,z]=row;
  (Math.min(Math.hypot(x+21.8,z-77.8),Math.hypot(x-52,z-76),Math.hypot(x-15.65,z-37.65))<19?close:far).push(row)
 }
 for(const rows of [close,far]){
  const dense=rows===close;
  for(let j=0;j<(dense?42:12);j++){
   const a=j*2.39996,r=.08+.84*rnd(),x=r*Math.sin(a),z=r*Math.cos(a),h=(1-r*.43)*(.64+.44*rnd());
   const w=(dense?.017:.04)*(.85+.45*rnd()),xw=w*Math.sin(a+.7),zw=w*Math.cos(a+.7);
   const p=(t,b)=>[x*(.12+t*t*.92)+b*xw,h*t-.015,z*(.12+t*t*.92)+b*zw];
   const col=palette[11+Math.floor(rnd()*4)];
   if(dense){
    quad(p(0,-1),p(0,1),p(.63,.64),p(.63,-.64),col,.64);
    for(let group=0;group<2;group++)for(let channel=0;channel<3;channel++){
     colors[colors.length-18+9*group+channel]*=.45;
     colors[colors.length-12+9*group+channel]*=1.24
    }
    add(p(.63,-.64),p(.63,.64),p(1,0),col,.98)
   }else add(p(0,-1),p(0,1),p(1,0),col,.81)
  }
  batch('herbs',rows,grassy,grow)
 }
 return {root,report:{spires:land09.spire.length,pines:land09.pine.length,herbs:land09.herbs.length,draws:root.children.length,source_class:'illustrative'},dispose(){
  root.removeFromParent();map.dispose();for(const m of root.children){m.dispose();m.geometry.dispose()}for(const m of shaders)m.dispose()
 }}
}
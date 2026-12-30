import * as T from 'three';

// Registered surface samples in web-qa/island-grid.json. Soil is at -1.095 to
// -1.0923 m. All stems have a buried root, including the outside of each clump.
export function createRoundabout(herbs){
 const root=new T.Group();
 root.name='08 · illustrated Mediterranean planting';
 root.userData={presentationOnly:true};
 let seed=78005;
 const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
 const prototype=(variant,sparse=false)=>{
  const p=[],colors=[];
  function face(a,b,c,col,k){
   p.push(...a,...b,...c);
   for(const f of [k*.73,k,k*1.12])colors.push(...col.map(v=>v*f))
  }
  for(let i=0;i<(sparse?6:20);i++){
   const a=2.39996*i+random()*.42,dx=Math.sin(a),dz=Math.cos(a);
   const r=Math.sqrt(random())*.9,h=Math.sqrt(1-r*r)*(.64+.31*random());
   const stem=(t,off=0,rise=0,reach=0)=>[(r*t+reach)*dx+off*dz,h*t+rise-.045,(r*t+reach)*dz-off*dx];
   const c=variant===0?[.16,.235,.071]:[.105,.185,.092];
   face(stem(0,-.012),stem(1),stem(0,.012),c,.5);
   for(let j=0;j<(sparse?2:3);j++){
    const t=.10+.29*j,dir=j%2?1:-1;
    const start=stem(t),tip=stem(t+.15,.06*dir,.085,.18),mid=stem(t+.06,.03*dir,.12,.094);
    for(const side of [-1,1]){
     const e=stem(t+.05,.03*dir+.053*side,.07,.094);
     face(start,mid,e,c,(.7+.33*t));face(e,mid,tip,c,.84+.54*t)
    }
   }
   if(variant>0&&i%3!==0){
    const col=variant===1?[.45,.14,.66]:[.95,.87,.73];
    face(stem(.75,-.009),stem(1,0,.21),stem(.75,.009),c,.8);
    for(let j=0;j<4;j++){
     const an=j*1.57,of=Math.cos(an)*.068,rp=Math.sin(an)*.068;
     const b=stem(1,0,.19);
     face(b,stem(1,of,.055+random()*.08,rp),stem(1,rp,.16,-of),col,.92+random()*.28);
    }
   }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.computeVertexNormals();g.computeBoundingSphere();return g;
 };
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.78,side:T.DoubleSide});
 const groups=[[],[],[]];
 for(let i=0;i<570;i++){
  const angle=i*2.399963+random()*.06;
  const r=6.76*Math.sqrt((i+.2)/570),x=r*Math.cos(angle),z=r*Math.sin(angle);
  const wave=Math.cos(angle*3-r*.7)+.5*Math.sin(1.7*x+.5*z);
  const kind=wave>.63?1:wave<-.84?2:0;
  if(random()<.055&&r>3)continue;
  if([[-1.6,-1.19],[1.15,-.39],[-.91,1.26]].some(([dx,dz])=>Math.hypot(x-dx,z-dz)<.44))continue;
  const size=Math.min(.28+.27*random(),(7.16-r)/1.14);
  const height=(.35+.32*random())*(1-.39*r/7);
  groups[kind].push([30.86+x,-1.10,59.99+z,size,height])
 }
 if(herbs){
  for(const group of groups)group.length=0;
  for(const item of herbs){
   const [x,y,z]=item,phase=Math.sin(x*1.73)+Math.cos(z*1.66);
   groups[phase>.8?1:phase<-.86?2:0].push(item)
  }
 }
 const obj=new T.Object3D(),color=new T.Color();
 for(const [i,items] of groups.entries()){
  const mesh=new T.InstancedMesh(prototype(i),mat,items.length);
  mesh.name='08 · roundabout bed '+i;
  items.forEach(([x,y,z,r,h],k)=>{
   obj.position.set(x,y,z);obj.scale.set(r,h,r);obj.rotation.y=random()*6.283;
   obj.updateMatrix();mesh.setMatrixAt(k,obj.matrix);
   mesh.setColorAt(k,color.setRGB(.82+random()*.33,.78+random()*.4,.8+random()*.4))
  });
  mesh.castShadow=true;mesh.receiveShadow=true;mesh.computeBoundingSphere();
  root.add(mesh)
 }
 const counts=groups.map(g=>g.length);
 const near=root.children.map(m=>m.geometry),far=groups.map((_,i)=>prototype(i,true));
 let close=true;
 function updateDistance({x,y,z}){
  const target=Math.hypot(x-30.86,y+1.1,z-60)<(close?37:32);
  if(target===close)return false;
  close=target;root.children.forEach((m,i)=>m.geometry=(close?near:far)[i]);return true
 }
 return {root,counts,updateDistance,dispose(){root.removeFromParent();root.children.forEach(m=>{m.dispose()});for(const g of near.concat(far))g.dispose();mat.dispose()}}
}


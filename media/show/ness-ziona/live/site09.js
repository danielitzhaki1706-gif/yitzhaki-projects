import * as T from 'three';
import {land09} from './assets/detail/land09.js';
export async function site09(signal){
 const bytes=await fetch(new URL('./assets/context/site9.bin',import.meta.url),{signal});
 if(!bytes.ok)throw Error('Missing road packet');
 const ab=await bytes.arrayBuffer(),base=4+new DataView(ab).getUint32(0,true);
 const file=JSON.parse(new TextDecoder().decode(new Uint8Array(ab,4,base-4)));
 if(file.version!==9||new Set(file.cars.map(row=>row[1])).size!==44||file.palms.length!==3||file.herbs.length!==568)throw Error('Inconsistent landscape');
 const root=new T.Group(),created=new Set(),textures=[],mats=new Set();
 root.name='09 · model / 4310 / חניה';
 let triangles=0;
 function read([start,count,size],color=0,uv=false){
  const points=new Int32Array(ab,base+start,count*3),array=new Float32Array(points.length);
  for(let i=0;i<points.length;i++)array[i]=points[i]*.0001;
  const g=new T.BufferGeometry(),Index=count>65535?Uint32Array:Uint16Array;
  g.setAttribute('position',new T.BufferAttribute(array,3));
  g.setIndex(new T.BufferAttribute(new Index(ab,base+start+count*12,size),1));
  if(color)g.setAttribute('color',new T.Uint16BufferAttribute(new Uint16Array(ab,base+color,count*3),3,true));
  if(uv){
   const a=new Float32Array(count*2);
   for(let i=0;i<count;i++){a[2*i]=array[3*i];a[2*i+1]=array[3*i+2]}
   g.setAttribute('uv',new T.BufferAttribute(a,2))
  }
  g.computeVertexNormals();g.computeBoundingSphere();created.add(g);return g
 }
 function add(mesh,name,cast){
  mesh.name=name;mesh.userData.presentationOnly=true;
  mesh.receiveShadow=true;mesh.castShadow=cast;
  triangles+=mesh.geometry.index.count/3*(mesh.isInstancedMesh?mesh.count:1);
  mats.add(mesh.material);root.add(mesh)
 }
 // Rasterize soft ambient occlusion from the measured planting pivots into a
 // single-channel ground texture. Direct light remains in the dynamic sun pass.
 const extent=512, N=2048, texels=N/extent, mask=new Uint8Array(N*N);mask.fill(255);
 function occlude(x,z,r,depth){
  const a=(x+256)*texels-.5,b=(z+256)*texels-.5,w=Math.max(1.65,r*texels),w2=w*w;
  if(a+w<0||a-w>N||b+w<0||b-w>N)return;
  for(let y=Math.max(0,Math.ceil(b-w));y<=Math.min(N-1,b+w);y++)
   for(let u=Math.max(0,Math.ceil(a-w));u<=Math.min(N-1,a+w);u++){
    const f=1-((u-a)**2+(b-y)**2)/w2;
    if(f>0)mask[y*N+u]=Math.max(68,mask[y*N+u]*(1-f*f*depth))
   }
 }
 for(const [x,,z,,r]of land09.pine){occlude(x,z,1.22*r,.48);occlude(x,z,.9,.64)}
 for(const [x,,z,,r]of land09.spire){occlude(x,z,1.65*r,.51);occlude(x,z,.67,.63)}
 for(const [x,y,z,h,r]of land09.herbs){occlude(x,z,r*1.57,.36);occlude(x,z,r*.75,.5)}
 const shadeMap=new T.DataTexture(mask,N,N,T.RedFormat);
 shadeMap.generateMipmaps=true;shadeMap.minFilter=T.LinearMipmapLinearFilter;
 shadeMap.magFilter=T.LinearFilter;shadeMap.anisotropy=2;shadeMap.needsUpdate=true;textures.push(shadeMap);
 function addCrowns(trees){
  for(const t of trees){occlude(t.x,-t.y,Math.min(t.height_m*.59,5.7),.45);occlude(t.x,-t.y,.85,.50)}
  shadeMap.needsUpdate=true
 }
 const hues={asphalt:'#53565a',court:'#a89881',joints:'#6f6351',aggregate:'#b5a577',lines:'#eee8d5',mulch:'#645039',walk:'#bab3a7',green:'#898966',soil:'#89846b',kerb:'#c4bfb0',concrete:'#b1aba0',cycle:'#71857d',sand:'#bb9b63',red:'#ad533f',white:'#d1cbbd',metal:'#454746'};
 for(const [name,source] of Object.entries(file.ground)){
  const m=new T.MeshStandardMaterial({color:hues[name],side:T.DoubleSide,metalness:name==='metal'?.36:0,roughness:name==='metal'?.32:.85});
  if(['lines','joints'].includes(name)){m.polygonOffset=true;m.polygonOffsetFactor=-1;m.polygonOffsetUnits=-2}
  if(['asphalt','green','soil','court','walk','mulch'].includes(name)){
   const earth=['green','soil','mulch'].includes(name);
   m.onBeforeCompile=s=>{
    if(earth)s.uniforms.contact09={value:shadeMap};
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 plan09;').replace('#include <begin_vertex>','#include <begin_vertex>\nplan09=position.xz;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
     ${earth?'uniform sampler2D contact09;':''}
     varying vec2 plan09;
     float noise09(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
     float field09(vec2 p){vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);
      return mix(mix(noise09(a),noise09(a+vec2(1.,0.)),b.x),mix(noise09(a+vec2(0.,1.)),noise09(a+vec2(1.)),b.x),b.y);
     }`).replace('#include <color_fragment>',`#include <color_fragment>
      float delta09=(field09(plan09*.29)-.5)*${['green','soil','mulch'].includes(name)?'.32':'.095'}+(field09(plan09*2.)-.5)*.078;
      diffuseColor.rgb*=1.+delta09+(noise09(floor(plan09*96.))-.5)*.108*(1.-smoothstep(.009,.036,length(fwidth(plan09))));
     ${earth?`
      float ao09=texture2D(contact09,plan09/512.+.5).r;
      float screen09=length(fwidth(plan09));
      float tuft09=field09(plan09*.93+vec2(4.,7.))-.5;
      float blade09=(field09(plan09*6.4)-.5)*(1.-smoothstep(.04,.20,screen09));
      float sand09=(field09(plan09*24.)-.5)*(1.-smoothstep(.01,.065,screen09));
      float moss09=1.-smoothstep(.25,.8,ao09+tuft09*.32);
      diffuseColor.rgb*=vec3(1.0)+tuft09*vec3(.26,.13,.22)+blade09*.24+sand09*.26;
      diffuseColor.rgb*=mix(vec3(1.),vec3(.67,.93,.58),moss09)*ao09;
     `:''}
     `)
   };m.customProgramCacheKey=()=>['green','soil','mulch'].includes(name)?'field09':'hard09';
  }
  add(new T.Mesh(read(source),m),'09 · '+name,['metal','white','concrete'].includes(name))
 }
 const palm=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 for(const [spec,c]of file.palms)add(new T.Mesh(read(spec,c),palm),'09 · דקל',true);
 const roles={
  trim:new T.MeshStandardMaterial({color:0x343536,roughness:.57,metalness:.31}),
  glazing:new T.MeshStandardMaterial({color:0x273a44,roughness:.14,metalness:.66}),
  paint:new T.MeshStandardMaterial({color:0xffffff,metalness:.49,roughness:.26})
 };
 const m=new T.Matrix4(),color=new T.Color();
 for(const [i,[role,data]]of file.shapes.entries()){
  const items=file.cars.filter(row=>row[0]===i);
  const mesh=new T.InstancedMesh(read(data),roles[role],items.length);
  items.forEach(([id,car,x,y,z,...R],index)=>{
   m.set(R[0],R[1],R[2],x,R[3],R[4],R[5],y,R[6],R[7],R[8],z,0,0,0,1);mesh.setMatrixAt(index,m);
   if(role==='paint')mesh.setColorAt(index,color.fromArray(land09.vehicles[car],9))
  });
  mesh.computeBoundingSphere();add(mesh,'09 · '+role,true)
 }
 // Low-frequency contact shadow only. Direct sun remains dynamic.
 const canvas=document.createElement('canvas');canvas.width=128;canvas.height=64;
 const ctx=canvas.getContext('2d');ctx.clearRect(0,0,128,64);ctx.filter='blur(5px)';ctx.fillStyle='rgba(0,0,0,.65)';ctx.fillRect(12,13,104,38);
 const texture=new T.CanvasTexture(canvas);textures.push(texture);
 const shadow=new T.MeshBasicMaterial({map:texture,transparent:true,opacity:.72,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-3});
 const box=new T.PlaneGeometry(5.46,2.63).rotateX(-Math.PI/2);
 created.add(box);
 const contact=new T.InstancedMesh(box,shadow,land09.vehicles.length);
 for(const [i,row]of land09.vehicles.entries()){
  const x=new T.Vector3().fromArray(row,3),y=new T.Vector3().fromArray(row,6),z=new T.Vector3().crossVectors(x,y).normalize();
  m.makeBasis(x.multiplyScalar(row[12]),y,z).setPosition(row[0],row[1]+.020,row[2]);
  contact.setMatrixAt(i,m)
 }
 add(contact,'09 · קירוב צל מגע',false);
 return {root,addCrowns,herbs:file.herbs,report:{contactPivots:land09.pine.length+land09.spire.length+land09.herbs.length,triangles,draws:root.children.length,vehicles:new Set(file.cars.map(row=>row[1])).size,types:file.shapes.length,ground:Object.keys(file.ground),palms:file.palms.length},dispose(){
  root.removeFromParent();root.children.forEach(m=>{if(m.isInstancedMesh)m.dispose()});
  created.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());textures.forEach(t=>t.dispose())
 }}
}
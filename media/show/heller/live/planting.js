// Plant origins, envelope sizes and rotations are from the 08 master.
// Web foliage is illustrative and does not create a walkable surface.
const source=new URL('./assets/studio/plants.json',import.meta.url);
function rng(seed){let x=seed||8173;return ()=>{x=(Math.imul(1664525,x)+1013904223)>>>0;return x/4294967296;};}
function sprig(THREE){
 const random=rng(76431),w=256,rgba=new Uint8Array(w*w*4);
 // Cluster of leaves on tapered twigs. Linear RGB, antialiasing through mipmaps.
 function ellipse(cx,cy,l,r,theta,v){
  const a=Math.cos(theta),b=Math.sin(theta);
  for(let y=Math.max(0,Math.floor(cy-l));y<=Math.min(w-1,cy+l);y++)for(let x=Math.max(0,Math.floor(cx-l));x<=Math.min(w-1,cx+l);x++){
   const i=(x-cx)*a+(y-cy)*b,j=(y-cy)*a-(x-cx)*b;
   if(i*i/(l*l)+j*j/(r*r)>1)continue;
   const p=4*(y*w+x),c=v*(j<0?.79:.97);
   rgba[p]=c;rgba[p+1]=c;rgba[p+2]=c;rgba[p+3]=255;
  }
 }
 for(let k=0;k<52;k++){
  const angle=2.399963*k,len=26+random()*90,cx=128+Math.cos(angle)*len*.87,cy=123+Math.sin(angle)*len*.87;
  ellipse((128+cx)/2,(123+cy)/2,len*.47,1.4,angle,113);
  for(let j=0;j<17;j++){
   const a=random()*Math.PI*2,r=random()*27;
   ellipse(cx+Math.cos(a)*r,cy+Math.sin(a)*r,5+random()*7,2.4+random()*2.8,a,125+random()*130);
  }
 }
 const texture=new THREE.DataTexture(rgba,w,w);texture.generateMipmaps=true;
 texture.magFilter=THREE.LinearFilter;texture.minFilter=THREE.LinearMipmapLinearFilter;texture.needsUpdate=true;
 return texture;
}
// Only the optical apron receives distant crown contact. At a high
// viewpoint this makes silhouettes sit on the display ground. The mapped
// road network and parcel finishes have their own, independent atlas.
function horizonContact(THREE,root,points){
 const surfaces=new Set();
 root.traverse(m=>{if(m.isMesh&&m.material?.userData?.r4MaterialDetail?.role==='displayGround')surfaces.add(m.material);});
 if(!surfaces.size)return 0;
 const w=512,data=new Uint8Array(w*w).fill(255);
 for(const [kind,x,y,z,dx,dz]of points){
  if(kind!==1)continue;
  const cx=x/3+w*.5,cz=z/3+w*.5,r=Math.max(2,(dx+dz)/10);
  for(let i=Math.max(0,Math.floor(cx-r));i<=Math.min(w-1,cx+r);i++)for(let j=Math.max(0,Math.floor(cz-r));j<=Math.min(w-1,cz+r);j++){
   const t=1-((i+.5-cx)**2+(j+.5-cz)**2)/(r*r);
   if(t>0)data[j*w+i]=Math.min(data[j*w+i],255-181*t*t);
  }
 }
 const tex=new THREE.DataTexture(data,w,w,THREE.RedFormat);
 tex.generateMipmaps=true;tex.magFilter=THREE.LinearFilter;tex.minFilter=THREE.LinearMipmapLinearFilter;tex.needsUpdate=true;
 for(const m of surfaces){
  const old=m.onBeforeCompile;
  m.customProgramCacheKey=()=>'08-horizon';
  m.onBeforeCompile=function(shader,renderer){
   old.call(this,shader,renderer);shader.uniforms.apron08={value:tex};
   shader.vertexShader='varying vec2 vvApron08;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n vvApron08=(modelMatrix*vec4(transformed,1.)).xz/1536.+.5;');
   shader.fragmentShader='varying vec2 vvApron08; uniform sampler2D apron08;\n'+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.rgb*=texture2D(apron08,vvApron08).r;');
  };
  m.needsUpdate=true;
 }
 return surfaces.size;
}
export async function planting(THREE,root){
 const response=await fetch(source);if(!response.ok)throw Error('חסרים מיקומי הצמחייה');
 const points=await response.json();if(!points.length)return;
 const positions=[],colors=[],uv=[],indices=[],stem=[],shade=[];
 const existing=[];
 root.traverse(o=>{
  if(o.name.startsWith('R3_OBSERVED_CANOPY_LOCATION'))existing.push(o.getWorldPosition(new THREE.Vector3()));
 });
 function card(x,y,z,width,height,az,tilt,c){
  const i=positions.length/3,tx=Math.cos(az),tz=Math.sin(az),ux=tx*width*.5,uz=tz*width*.5;
  const vx=-tz*Math.sin(tilt)*height*.5,vz=tx*Math.sin(tilt)*height*.5,vy=Math.cos(tilt)*height*.5;
  for(const [sx,sy]of [[-1,-1],[1,-1],[1,1],[-1,1]]){
   positions.push(x+ux*sx+vx*sy,y+vy*sy,z+uz*sx+vz*sy);
   const t=sy<0?.54:1;colors.push(c[0]*t,c[1]*t,c[2]*t);uv.push((sx+1)*.5,(sy+1)*.5);
  }
  indices.push(i,i+1,i+2,i,i+2,i+3);
 }
 function branch(x,y,z,a,b,c,r,top){
  for(let k=0;k<5;k++){
   const angle=k*Math.PI*.4,ax=Math.cos(angle),az=Math.sin(angle),bx=Math.cos(angle+Math.PI*.4),bz=Math.sin(angle+Math.PI*.4);
   stem.push(x+r*ax,y,z+r*az,a+top*ax,b,c+top*az,a+top*bx,b,c+top*bz,
             x+r*ax,y,z+r*az,a+top*bx,b,c+top*bz,x+r*bx,y,z+r*bz);
  }
 }
 const seen={trees:0,retained:0,horizon:0,groundcover:0,shrubs:0,omitted:0};
 const swatch=[[.195,.326,.096],[.234,.328,.139],[.156,.285,.126],[.307,.378,.119],[.231,.312,.156]];
 for(const [kind,x,rootY,z,dx,dz,h,low,high,az]of points){
  const y=kind===0?Math.min(low,rootY):low;
  if(h<.02||(kind!==1&&(h>27||dx>39||dz>39||Math.hypot(x-22,z-8)>324))){seen.omitted++;continue;}
  if(kind===0&&existing.some(v=>Math.hypot(v.x-x,v.z-z)<.09)){seen.retained++;continue;}
  const random=rng(Math.round(1547*x+19831*z)),wide=(dx+dz)*.44;
  const c=swatch[Math.floor(random()*swatch.length)],far=Math.hypot(x-22,z-8)>130;
  if(kind>=2){
   if(kind===2)seen.groundcover++;else seen.shrubs++;
   const count=far?3:7;
   for(let k=0;k<count;k++){
    const a=az+k*2.399963,spread=random()*.22*wide,ht=h*(.68+.48*random());
    card(x+Math.sin(a)*spread,rootY+.4*ht,z+Math.cos(a)*spread,wide*(.63+.24*random()),ht,a,random()*1.2,c);
   }
   continue;
  }
  const horizon=kind===1;
  if(horizon)seen.horizon++;else seen.trees++;
  const count=horizon?6:far?11:23;
  const crown=high-h*(horizon?.42:.30),rw=Math.min(wide,h*1.3);
  if(horizon){
   const radius=Math.min(.47,h*.023);
   stem.push(x-radius,y,z,x+radius,y,z,x,high-.32*h,z,x,y,z-radius,x,y,z+radius,x,high-.32*h,z);
  }else{
   const rad=Math.min(h*.022,.16);
   branch(x,y,z,x+.04,y+h*.48,z-.08,rad,rad*.50);
   if(!far)for(let i=0;i<3;i++){
    const angle=az+i*2.095;
    branch(x,y+h*.27,z,x+Math.sin(angle)*rw*.29,crown,z+Math.cos(angle)*rw*.29,rad*.47,.018);
   }
  }
  for(let k=0;k<count;k++){
   const a=az+k*2.399963,rr=Math.sqrt((k+.4)/count),offset=rw*.346*rr;
   const ht=(horizon?.59:.27)*h*(.82+random()*.48);
   const cy=high-ht*.51-h*rr*rr*(horizon?.28:.33);
   const xx=x+Math.cos(a)*offset,zz=z+Math.sin(a)*offset,t=.73+random()*.44;
   card(xx,cy,zz,rw*(horizon?.79:.47),ht,random()*Math.PI*2,random()-.5,c.map(v=>v*t));
   if(!far&&!horizon&&k%3===0)card(xx,cy,zz,rw*.38,ht*.82,a+1.2,1.15,c);
  }
 }
 function create(name,m,vertices,idx=null){
  if(!vertices.length)return;
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(vertices),3));
  if(idx){g.setIndex(idx);g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(uv),2));g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(colors),3));}
  g.computeVertexNormals();g.computeBoundingSphere();
  const mesh=new THREE.Mesh(g,m);mesh.name=name;mesh.receiveShadow=true;mesh.castShadow=true;
  mesh.userData.planting08=true;root.add(mesh);
 }
 create('Studio 08 foliage',new THREE.MeshStandardMaterial({name:'Heller 08 foliage',map:sprig(THREE),vertexColors:true,alphaTest:.32,alphaToCoverage:false,side:THREE.DoubleSide,roughness:.92}),positions,indices);
 create('Studio 08 branches',new THREE.MeshStandardMaterial({name:'Heller 08 branches',color:0x635044,side:THREE.DoubleSide,roughness:.93}),stem);
 root.userData.planting08={...seen,apronMaterials:horizonContact(THREE,root,points),triangles:stem.length/9+indices.length/3};
 root.updateMatrixWorld(true);
}

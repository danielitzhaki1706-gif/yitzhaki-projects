// Schematic section of actual world-space subsets of the fourteen level GLBs.
import * as THREE from 'three';
const asset=part=>new URL('./assets/studio/levels.'+part,import.meta.url);
const el=id=>document.getElementById(id);
export function sectionStudy({scene,camera,controls,renderer,lighting,visual,floors,invalidate,openFloor,close}){
 const panel=el('s7-stack'),select=el('s7-level'),gap=el('s7-gap'),cut=el('s7-clip'),tilt=el('s7-bearing');
 const group=new THREE.Group(),levels=[],ray=new THREE.Raycaster(),plane=new THREE.Plane(new THREE.Vector3(0,0,1),50);
 group.name='Studio 07 · 14 levels';group.visible=false;scene.add(group);
 let ready=null,selected=-1,direction=0,lastDown=null;
 const palette=['#cebea6','#f1ede4','#476471','#9d5731','#9db9c1','#4e6164'];
 for(let i=floors.length-1;i>=0;i--){
  const f=floors[i],opt=new Option(f.label.replace(/ — .*/,'')+' · '+f.base.toFixed(2)+' מ׳',i);select.append(opt);
 }
 select.value='-1';
 async function prepare(){
  const [s,b]=await Promise.all(['json','bin'].map(async ext=>{const request=await fetch(asset(ext));if(!request.ok)throw Error('קובץ חתך חסר');return ext==='bin'?request.arrayBuffer():request.json();}));
  if(s.bytes!==b.byteLength||s.floors.length!==floors.length)throw Error('קובץ חתך לא תקין');
  for(let i=0;i<s.floors.length;i++){
   const info=s.floors[i],g=new THREE.Group();
   if(info.id!==floors[i].id)throw Error('מפלס לא מזוהה');
   g.name=info.id;
   for(const {category,offset,coords,indices}of info.slices){
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(b,offset,coords),3));
    geometry.setIndex(new THREE.BufferAttribute(new Uint32Array(b,offset+coords*4,indices),1));
    geometry.computeVertexNormals();geometry.computeBoundingBox();geometry.computeBoundingSphere();
    const pane=category===4;
    const material=new THREE.MeshStandardMaterial({color:palette[category],metalness:category===5?.5:.03,roughness:category===5?.36:.69,side:THREE.DoubleSide,flatShading:true,transparent:pane,opacity:pane?.34:1,depthWrite:!pane,clippingPlanes:[plane],clipShadows:true});
    const mesh=new THREE.Mesh(geometry,material);mesh.castShadow=!pane;mesh.receiveShadow=!pane;mesh.userData.level=i;mesh.userData.category=category;g.add(mesh);
   }
   levels.push(g);group.add(g);
  }
 }
 function frame(){
  if(!group.visible)return;
  const box=new THREE.Box3().setFromObject(group),target=box.getCenter(new THREE.Vector3());
  const vector=new THREE.Vector3(...[[.62,.48,-1],[-.66,.48,1],[.0001,1,-.01],[.01,.12,-1]][direction]).normalize();
  const right=new THREE.Vector3().crossVectors(new THREE.Vector3(0,1,0),vector).normalize(),up=new THREE.Vector3().crossVectors(vector,right).normalize();
  const compact=innerWidth<=760,horizontal=(innerWidth>960?.75:.90),vertical=compact?.52:.73;
  camera.clearViewOffset();camera.fov=35;camera.near=.1;camera.far=1800;camera.updateProjectionMatrix();
  const tv=Math.tan(camera.fov*Math.PI/360),th=tv*camera.aspect;
  let radius=0;
  for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){
   const p=new THREE.Vector3(x,y,z).sub(target),depth=p.dot(vector);
   radius=Math.max(radius,Math.abs(p.dot(right))/(th*horizontal)+depth,Math.abs(p.dot(up))/(tv*vertical)+depth);
  }
  const w=renderer.domElement.clientWidth,h=renderer.domElement.clientHeight;
  if(w>960)camera.setViewOffset(w,h,w*.084,0,w,h);
  if(compact)camera.setViewOffset(w,h,0,h*.091,w,h);
  controls.minDistance=2;controls.maxDistance=800;controls.maxPolarAngle=Math.PI*.499;
  controls.target.copy(target);camera.position.copy(target).addScaledVector(vector,radius);
  const damp=controls.enableDamping;controls.enableDamping=false;controls.update();controls.enableDamping=damp;invalidate();
 }
 function layout(reframe=true){
  if(!group.visible)return;
  selected=Number(select.value);const spacing=Number(gap.value);
  el('s7-gap-text').textContent=spacing===0?'ללא רווח':spacing.toFixed(1)+' מ׳';
  el('s7-clip-text').textContent=cut.value==='0'?'ללא חיתוך':cut.value+'%';
  const reverse=direction===1;
  plane.normal.set(0,0,reverse?-1:1);plane.constant=(reverse?34:26)-Number(cut.value)*.61;
  for(const [i,o]of levels.entries()){
   o.position.y=(i-6)*spacing;
   if(selected>=0)o.position.y+=Math.sign(i-selected)*Math.max(3,spacing);
   for(const m of o.children){
    const c=m.userData.category;
    m.material.color.set(i===selected?(c===0?'#c46735':c===1?'#ffda9b':c===4?'#65b5c1':'#8b4927'):palette[c]);
    m.material.emissive.set(i===selected?'#371509':'#000000');
   }
  }
  el('s7-to-floor').disabled=selected<0;el('s7-to-floor').textContent=selected<0?'בחירת מפלס במודל':'פתיחת '+floors[selected].label.replace(/ — .*/,'');
  group.updateMatrixWorld(true);renderer.shadowMap.needsUpdate=true;if(reframe)frame();else invalidate();
 }
 const canvas=renderer.domElement;
 canvas.addEventListener('pointerdown',e=>{if(group.visible)lastDown=[e.clientX,e.clientY];});
 canvas.addEventListener('pointerup',e=>{
  if(!group.visible||!lastDown||Math.hypot(e.clientX-lastDown[0],e.clientY-lastDown[1])>6)return;
  const rect=canvas.getBoundingClientRect(),p={x:2*(e.clientX-rect.left)/rect.width-1,y:1-2*(e.clientY-rect.top)/rect.height};
  ray.setFromCamera(p,camera);
  const hit=ray.intersectObject(group,true).find(r=>plane.distanceToPoint(r.point)>=0);
  if(hit){select.value=String(hit.object.userData.level);layout(false);}
 });
 gap.oninput=()=>layout();cut.oninput=()=>layout(false);select.onchange=()=>layout();tilt.onchange=()=>{direction=Number(tilt.value);layout();};
 el('s7-to-floor').onclick=()=>{if(selected>=0)openFloor(selected);};
 el('s7-stack-close').onclick=close;
 function hide(){group.visible=false;panel.hidden=true;lastDown=null;}
 async function show(query,current){
  ready??=prepare().catch(err=>{ready=null;throw err;});await ready;
  if(!current())return;
  const index=floors.findIndex(f=>f.id===query?.get('floor'));select.value=String(index);
  if(query){
   for(const [k,field]of [['gap',gap],['clip',cut]])if(query.has(k)&&Number.isFinite(+query.get(k)))field.value=query.get(k);
   if(/^[0-3]$/.test(query.get('bearing')||''))tilt.value=query.get('bearing');
  }
  direction=Number(tilt.value);
  lighting.setMode('floor-overview');visual.setMode('cutaway');panel.hidden=false;group.visible=true;layout();
 }
 return{show,hide,frame,snapshot:()=>({visible:group.visible,levels:levels.length,floor:floors[selected]?.id||null,gap:+gap.value,clip:+cut.value,bearing:direction})};
}

import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
const $=id=>document.getElementById(id);
export async function init(unavailable){
 const root=$('viewport'), renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
 renderer.domElement.addEventListener('webglcontextlost', event => {event.preventDefault(); unavailable();});
 root.append(renderer.domElement);renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.86;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 const scene=new T.Scene();scene.background=new T.Color('#e1eaee');
 const pmrem=new T.PMREMGenerator(renderer),studio=new RoomEnvironment(),map=pmrem.fromScene(studio,.045);
 scene.environment=map.texture;scene.environmentIntensity=.62;studio.dispose();pmrem.dispose();
 const key=new T.DirectionalLight(0xffedcf,2.0);key.position.set(-6,10,7);scene.add(key);
 key.castShadow=true;key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-9,right:9,top:10,bottom:-8,near:.5,far:40});key.shadow.camera.updateProjectionMatrix();key.shadow.normalBias=.02;
 const fill=new T.HemisphereLight(0xf8fbff,0xb9a996,.46);scene.add(fill);
 const camera=new T.PerspectiveCamera(34,1,.05,220),control=new OrbitControls(camera,renderer.domElement);
 control.enableDamping=false;control.minDistance=1;control.maxDistance=60;control.maxPolarAngle=Math.PI*.92;
 const draw=()=>{if(!root.hidden)renderer.render(scene,camera)};
 function resize(){if(!root.clientWidth||!root.clientHeight)return;renderer.setSize(root.clientWidth,root.clientHeight);camera.aspect=root.clientWidth/root.clientHeight;camera.updateProjectionMatrix();draw()}
 resize();control.addEventListener('change',draw);
 const study=(await new GLTFLoader().loadAsync('models/facade-study.glb')).scene;scene.add(study);
 const names={M01:'המסגרת המינרלית',M02:'זיגוג בגוון מעושן',M03:'פרופילים בגמר גרפיט',M04:'אטמים שקועים',M05:'פסי גמר בגוון שמפניה',M06:'ריצוף קרמי בהיר',M07:'זכוכית המעקה',M08:'תחתית המרפסת',M09:'טיח פנים',M10:'וילונות פשתן',M11:'מפזר אור קווי'};
 const materials=new Map(),counts=new Map();
 study.traverse(o=>{if(!o.isMesh)return;const ids=new Set();for(const mat of [].concat(o.material)){const id=mat.name.match(/^M\d\d/)?.[0];if(!names[id])continue;materials.set(mat,{id,visible:mat.visible});ids.add(id)}for(const id of ids)counts.set(id,(counts.get(id)||0)+1)});
 const chooser=$('material');for(const id of [...counts.keys()].sort())chooser.add(new Option(names[id],id));
 function showMaterial(id){
  // A neutral backdrop keeps isolated light and transparent finishes legible.
  ground.visible=!id;
  scene.background.set(['M01','M05','M06','M07','M08','M09','M10','M11'].includes(id)?'#091b20':'#e1eaee');
  chooser.value=id;for(const [mat,rec] of materials)mat.visible=rec.visible&&(!id||id===rec.id);
  $('material-note').textContent=id?'מוצג רק החומר שנבחר. בחרו ״כל החומרים״ לחזרה.':'כל החומרים מוצגים.';draw();
 }
 function choose(id){showMaterial(id);const u=new URL(location.href);if(id)u.searchParams.set('material',id);else u.searchParams.delete('material');history.replaceState(null,'',u)}
 chooser.onchange=()=>choose(chooser.value);

 study.traverse(o=>{if(o.isMesh){o.receiveShadow=true;o.castShadow=!(o.material.transmission>0)}});
 const box=new T.Box3().setFromObject(study),center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3());
 const ground=new T.Mesh(new T.PlaneGeometry(280,280),new T.MeshStandardMaterial({color:0xc0cacf,roughness:.98}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;ground.position.y=box.min.y-.045;scene.add(ground);
 // Distance fog belongs to the studio floor, not the material sample.
 for(const material of materials.keys())material.fog=false;
 scene.fog=new T.FogExp2(0xe1eaee,.024);
 const req=new URLSearchParams(location.search).get('material');
 showMaterial(counts.has(req)?req:'');
 // Fit every corner of the study within the camera, leaving room for the toolbar.
 function fit(){
  const dir=new T.Vector3(.55,.32,1).normalize();
  control.target.copy(center);
  camera.position.copy(center).add(dir);
  camera.lookAt(center);
  const inverse=camera.quaternion.clone().invert();
  const tangent=Math.tan(T.MathUtils.degToRad(camera.fov/2));
  const height=tangent*Math.max(.5,1-Math.min(205,150+.038*root.clientWidth)/root.clientHeight);
  const width=tangent*camera.aspect*.9;
  let distance=0;
  for(const x of [-.5,.5])for(const y of [-.5,.5])for(const z of [-.5,.5]){
   const corner=new T.Vector3(x,y,z).multiply(size).applyQuaternion(inverse);
   distance=Math.max(distance,corner.z+Math.max(Math.abs(corner.x)/width,Math.abs(corner.y)/height));
  }
  camera.position.copy(center).addScaledVector(dir,distance);
  control.update();
  draw();
 }
 function move(key){
  const pose=new T.Spherical().setFromVector3(camera.position.clone().sub(control.target));
  switch(key){
   case 'Home':fit();return true;
   case 'ArrowRight':pose.theta+=Math.PI/12;break;
   case 'ArrowLeft':pose.theta-=Math.PI/12;break;
   case 'ArrowUp':pose.phi-=Math.PI/18;break;
   case 'ArrowDown':pose.phi+=Math.PI/18;break;
   case '=':case '+':pose.radius/=1.2;break;
   case '-':pose.radius*=1.2;break;
   default:return false;
  }
  pose.makeSafe();
  camera.position.setFromSpherical(pose).add(control.target);
  control.update();
  return true;
 }
 root.addEventListener('keydown',event=>{
  if(!event.altKey&&!event.ctrlKey&&!event.metaKey&&move(event.key))event.preventDefault();
 });
 for(const button of document.querySelectorAll('[data-key]'))button.onclick=()=>move(button.dataset.key);
 $('fit').onclick=fit;
 let portrait=camera.aspect<1;
 new ResizeObserver(()=>{
  resize();
  const next=camera.aspect<1;
  if(next!==portrait)fit();
  portrait=next;
 }).observe(root);
 resize();fit();
}

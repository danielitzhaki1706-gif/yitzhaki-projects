import {siteLight,siteQuality} from '../site-light.js';
import {planting} from '../planting.js';
import {applyNearfieldRefinement,clipLegacyRampPavers} from '../nearfield-refinement.js?v=20261104-nf9';
import * as THREE from 'three';
import {createWalkingPhysics} from './physics.js?v=20261022-r7';
import {applySurfaceFinish} from '../surface-finish.js';
import {applyMaterialDetail} from '../material-detail.js?v=20261024-r8';
import {applyFurnitureRefinement} from '../furniture-refinement.js?v=20261013-r4-final';
import {createContextLayer} from '../context-layer.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {configureModelLoader} from '../model-loader.js?v=20261022-r7';
import {skipTransmissionPass,isFoliageMaterial,orientOpenSurfacesUp} from '../render-passes.js?v=20261022-r7';
import {navigators,doorSegments} from './route.js';
import {batchStatic} from './batching.js?v=20261022-r7';
import {createLighting} from '../lighting.js?v=20261024-r8';
import {createVisualPipeline} from '../visual-pipeline.js?v=20261022-r7';
import {createMap,routePoints,exteriorRoute,zone} from './wayfinding.js?v=20261022-r7';
import {applyShell} from '../studio-shell.js';
import {interiorRig} from '../room-lighting.js';
import {furnish} from '../studio-furniture.js';
import {coherentSlab,officeCeiling} from '../floor-rendering.js';
import {anchors,registerLobby,lens} from './lobby-anchors.js';
import {spaces,roomPhysics,stations,journey,roomMap} from './rooms.js';
const $=id=>document.getElementById(id),viewport=$('viewport');
const response=await fetch('./assets/navigation.json');
if(!response.ok)throw Error('Navigation data unavailable');
const data=registerLobby(await response.json()),nav=navigators(data),door=data.ground.door;
const settings=new URLSearchParams(location.search);
const looks={daylight:'יום',golden:'שעת זהב',twilight:'ערב',morning:'בוקר'};
let currentLook=Object.hasOwn(looks,settings.get('look'))?settings.get('look'):'daylight';
if(settings.get('from')==='view'){
 $('back-to-building').textContent='חזרה';$('back-to-building').setAttribute('aria-label','חזרה למבט הקודם');
 $('back-to-building').title='חזרה למבט הקודם (B)';
 document.querySelector('.overview-link').textContent='חזרה למבט הקודם';
}
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
renderer.setSize(innerWidth,innerHeight);renderer.outputColorSpace=THREE.SRGBColorSpace;
viewport.append(renderer.domElement);
let visualRevision=0;
const scene=new THREE.Scene(),lighting=createLighting(renderer,scene,{onReady:()=>visualRevision++});
const roomRig=interiorRig(scene,()=>visualRevision++);
const camera=new THREE.PerspectiveCamera(65,innerWidth/innerHeight,.05,500);
camera.rotation.order='YXZ';
const visual=createVisualPipeline(renderer,scene,camera),shadowTarget=new THREE.Vector3(),lookDirection=new THREE.Vector3();
if(['balanced','high','ultra','low'].includes(settings.get('quality')))visual.setQuality(settings.get('quality'));
lighting.setQuality(visual.snapshot().effectiveQuality);
function atmosphere(){
 lighting.setLook(currentLook);$('mood').textContent='תאורה · '+looks[currentLook];
 document.body.dataset.look=currentLook;visualRevision++;
}
atmosphere();
$('mood').onclick=()=>{
 const keys=Object.keys(looks);currentLook=keys[(keys.indexOf(currentLook)+1)%keys.length];atmosphere();
 notice('אור להמחשה · '+looks[currentLook]);viewport.focus();
};
renderer.localClippingEnabled=true;
function finishModel(root){root.traverse(o=>{if(!o.isMesh)return;const materials=Array.isArray(o.material)?o.material:[o.material];o.castShadow=materials.every(m=>!(m.transmission>.05||m.opacity<.95));o.receiveShadow=true;});}
const loader=configureModelLoader(THREE,new GLTFLoader()),models={},meshes={},physics={},doorParts=[];
let siteContext=null,visualContext=null;
const map=createMap(data,$('minimap')),path=routePoints(data);
let mode='ground',position=[...data.ground.spawn],feet=0,yaw=0,pitch=0,ready=false,loading=false;
let doorProgress=0,doorTarget=0,tour=null,lookPointer=null,stickId=null,lastPointer=[0,0];
const keys=new Set(),stick=[0,0];
let noticeTimer,lastHud=0;
function notice(text){$('notice').textContent=text;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('notice').textContent='',3200);}
function stopTour(){tour=null;$('journey').setAttribute('aria-pressed','false');$('journey').textContent='סיור הלוך ושוב';$('exterior-tour').textContent='הקפה חיצונית';$('exterior-tour').setAttribute('aria-pressed','false');$('guided').textContent='מסלול כניסה מודרך';$('guided').setAttribute('aria-pressed','false');}
function clearInput(){keys.clear();stick.fill(0);lookPointer=null;stickId=null;$('stick').style.transform='';stopTour();}
function setLoadText(text){$('load-text').textContent=text;}
function isWalkSurface(mesh){return mesh.isMesh&&!mesh.name.startsWith('Presentation_batch_')&&!isFoliageMaterial(mesh.material);}
async function loadLegacyNearfield(){
 // Fallback only: used when the accepted surroundings cannot be displayed.
 const response=await fetch('../assets/context/manifest.json');
 if(!response.ok)throw Error('Site context manifest unavailable');
 const manifest=await response.json();
 if(manifest.accepted!==true||manifest.nearfield!=='./assets/context/nearfield.mo.glb')throw Error('Unaccepted site context');
 const context=(await loader.loadAsync('../assets/context/nearfield.mo.glb')).scene;
 await applySurfaceFinish(context,THREE,manifest.surfaceMaterials);
 applyFurnitureRefinement(context,THREE);
 await applyMaterialDetail(context,THREE,{kind:'context'});
 context.traverse(o=>{if(o.isMesh){o.receiveShadow=true;const mats=Array.isArray(o.material)?o.material:[o.material];o.castShadow=mats.every(m=>!(m.transmission>.05||m.opacity<.95));}});
 return {context,manifest};
}
async function load(which){
 if(which==='meeting'){await load('office');physics.meeting=physics.office;return;}
 if(models[which])return;
 if(which!=='ground'){
  const space=spaces[which],configuration=await (await fetch('../assets/viewer.json')).json();
  const ref=configuration[space.model];setLoadText('מכינים את '+space.label+' על פי מודל הקומה');
  const {scene:room}=await loader.loadAsync('../'+ref.model.replace(/^\.\//,''));
  await furnish(THREE,loader,room,space.model);
  const list=[];
  room.traverse(m=>{if(m.isMesh){
   if(/source.plan.*underlay/i.test(m.name)){m.visible=false;return;}
   const fix=coherentSlab(THREE,m);if(fix)m.geometry=fix.display;
   list.push(m);
  }});
  applyFurnitureRefinement(room,THREE);
  await applyMaterialDetail(room,THREE,{kind:'interior'});finishModel(room);
  physics[which]=roomPhysics(THREE,list,space,data.radius);
  const batch=batchStatic(room);
  if(which==='office'){
   const ceiling=officeCeiling(THREE,{floor:{id:'office-4',base:19.55},root:room});
   if(ceiling){ceiling.group.visible=true;room.add(ceiling.group);}
  }
  viewport.dataset[which+'Batches']=batch.batches;
  models[which]=room;room.visible=false;scene.add(room);
  return;
 }
 const viewerConfig=which==='ground'?await (await fetch('../assets/viewer.json')).json():null;
 const modelUrl=which==='ground'?'../'+viewerConfig.exterior.model.replace(/^\.\//,''):'../assets/models/interior.glb';
 let surroundings=null;
 if(which==='ground'){
  // The walk stands on the same accepted surroundings the atlas displays. They
  // download alongside the building instead of after it.
  visualContext=createContextLayer(THREE,scene,{loadAsync:path=>loader.loadAsync('../'+path.replace(/^\.\//,''))},new THREE.Object3D(),{
   fetcher:path=>fetch('../'+path.replace(/^\.\//,'')),
   prepareNearfield:async(object,manifest)=>{await applyShell(THREE,loader,object,'context');await applyNearfieldRefinement(object,THREE);if(manifest.surfaceMaterials?.length)await applySurfaceFinish(object,THREE,manifest.surfaceMaterials);applyFurnitureRefinement(object,THREE);await applyMaterialDetail(object,THREE,{kind:'context'});await Promise.all([planting(THREE,object),siteLight(THREE,object,level,()=>visualRevision++)]);finishModel(object);object.updateMatrixWorld(true);orientOpenSurfacesUp(object);batchStatic(object);
    object.traverse(o=>{if(o.isMesh&&o.name.startsWith('Presentation_batch_')&&isFoliageMaterial(o.material))skipTransmissionPass(o,()=>renderer.getRenderTarget()===visual.target);});},
   onChange:status=>{visualRevision++;if(siteContext)siteContext.visible=mode==='ground'&&!status.ready;renderer.shadowMap.needsUpdate=true;}
  });
  surroundings=visualContext.load();
 }
 const gltf=await loader.loadAsync(modelUrl,e=>{
  if(e.total)setLoadText(e.loaded>e.total?'טוענים את המודל ומכינים לתצוגה…':'טוענים את המודל · '+Math.round(100*e.loaded/e.total)+'%');
 });
 setLoadText('מכינים את חומרי המבנה…');
 if(which==='ground'){await clipLegacyRampPavers(gltf.scene,THREE);await applySurfaceFinish(gltf.scene,THREE);}
 await furnish(THREE,loader,gltf.scene,'exterior');
 applyFurnitureRefinement(gltf.scene,THREE);
 await applyMaterialDetail(gltf.scene,THREE,{kind:which==='ground'?'building':'interior'});
 finishModel(gltf.scene);
 const replacements=new Set(),contextMeshes=[];
 let context=null,replacedNames=[];
 if(which==='ground'){
  setLoadText('טוענים את סביבת הבניין…');
  visualContext.setBuilding(gltf.scene);
  const displayed=await surroundings,state=visualContext.getState();
  if(displayed&&state.near){
   replacedNames=state.manifest.replacesNodes;
   state.near.updateMatrixWorld(true);state.near.traverse(o=>{if(isWalkSurface(o))contextMeshes.push(o);});
  }else{
   const legacy=await loadLegacyNearfield();context=legacy.context;replacedNames=legacy.manifest.replacesNodes;
  }
  for(const name of replacedNames){
   const node=gltf.scene.getObjectByName(name);if(!node)throw Error('Missing site replacement');
   node.visible=false;node.traverse(o=>{if(o.isMesh)replacements.add(o);});
  }
 }
 setLoadText('מכינים את מסלול ההליכה…');
 models[which]=gltf.scene;meshes[which]=[];
 gltf.scene.traverse(o=>{if(o.isMesh&&!replacements.has(o))meshes[which].push(o);});
 scene.add(gltf.scene);gltf.scene.updateMatrixWorld(true);
 const doorHardware=meshes[which].filter(o=>o.userData.slider);
 for(const o of doorHardware)doorParts.push({object:o,sign:o.userData.slider,rest:o.position.clone()});
 const batching=batchStatic(gltf.scene,which==='ground'?[...door.leafNames,door.meetingName,...doorHardware.map(o=>o.name)]:[]);
 viewport.dataset[which+'Batches']=batching.batches;viewport.dataset[which+'Originals']=batching.originals;
 if(which==='ground')for(const [name,sign]of [[door.leafNames[0],-1],[door.leafNames[1],1],[door.meetingName,-1]]){
  const object=gltf.scene.getObjectByName(name);if(!object)throw Error('Door source geometry missing');
  doorParts.push({object,sign,rest:object.position.clone()});
 }
 let floorMeshes=[...meshes[which]];
 if(context){
  context.updateMatrixWorld(true);
  context.traverse(o=>{if(o.isMesh){meshes[which].push(o);if(!o.name.startsWith('Nearfield_geometry_'))floorMeshes.push(o);}});
  batchStatic(context);scene.add(context);siteContext=context;context.visible=false;
 }
 for(const o of contextMeshes){meshes[which].push(o);floorMeshes.push(o);}
 // Curb seams of a few centimetres between pavings are bridged; real holes are not.
 physics[which]=createWalkingPhysics(THREE,{meshes:meshes[which],floorMeshes,dynamicMeshes:doorParts.map(p=>p.object),navigator:nav[which],radius:data.radius,maxHeight:which==='ground'?8:Infinity,seamTolerance:contextMeshes.length?.04:0});
 gltf.scene.visible=false;
}

let anchor=null,queued=null;
function reset(walkPath=null,point=null){
 anchor=point;lens(camera,anchor,innerWidth,innerHeight);
 clearInput();const station=stations[mode];position=[...(walkPath?.[0]??(mode==='ground'?data.ground.spawn:station.points[0]))];
 if(!walkPath&&mode==='ground')position=[27.628,-3.7];
 if(mode==='ground'&&!nav.ground.canOccupy(position))throw Error('Starting position failed clearance validation');
 feet=station.level;const floor=physics[mode].supportAt(position,feet);if(floor===null)throw Error('אין תמיכת רצפה בעמדת הפתיחה');feet=floor;
 const target=walkPath?.[1]??(mode==='ground'?[25.53,4.8]:station.eye);yaw=Math.atan2(-(target[0]-position[0]),-(target[1]-position[1]));pitch=mode==='office'?-.073:mode==='ground'?-.042:0;
 if(mode==='ground')doorTarget=0;
 if(anchor)pitch=0;
}
async function switchMode(which,leg=-1,launch=null){
 if(loading){queued=[which,leg,launch];return;}clearInput();document.exitPointerLock?.();loading=true;ready=false;
 $('loading').hidden=false;$('error').hidden=true;setLoadText(leg<0?stations[which].label:leg===0?'מתחילים ברחוב':leg===4?'חזרה למבואה בקומת הקרקע':'מעבר לתחנה נפרדת · '+stations[which].label);
 try{
 await load(which);mode=which;
 for(const [key,obj]of Object.entries(models))obj.visible=key===(mode==='meeting'?'office':mode);
 if(siteContext)siteContext.visible=mode==='ground'&&!visualContext?.getState().ready;visualContext?.setMode(mode==='ground'?'exterior':'floor');lighting.setMode(['ground','lobby'].includes(mode)?'exterior':'floor-inside');visual.setMode(['ground','lobby'].includes(mode)?'exterior':'enclosed');renderer.transmissionResolutionScale=1; // eye level, right at the glazing
 roomRig.set(mode==='ground'?'ground':mode==='lobby'?null:'office');
 visualRevision++;const points=[...stations[mode].points];if(leg>2)points.reverse();
 const entry=Object.hasOwn(anchors,launch)?anchors[launch]:null;
 reset(entry?[entry.position,entry.eye]:leg<0?null:points,entry);
 document.body.dataset.station=entry?launch:which;
 $('salon').hidden=which!=='office';
 $('salon').textContent=launch==='salon'?'חזרה לעמדות העבודה':'פינת הישיבה';
 $('from-entry').hidden=!['office','meeting'].includes(which);
 $('from-entry').textContent=which==='meeting'?'מבט מסף חדר הישיבות':'מבט ממעבר המשרד';
 for(const btn of document.querySelectorAll('[data-stop]'))btn.setAttribute('aria-pressed',String(btn.dataset.stop===mode));
 $('map-title').textContent=mode==='ground'?'גבולות הסיור':'מרחב ההליכה';
 $('scope-note').textContent=mode==='ground'?'כניסה ראשית · הקבלה להמחשה':mode==='lobby'?'תחנה נפרדת · רחבה במפלס משתנה':'קומה 04 · ריהוט מוצע · תחנה נפרדת';
 if(leg>=0){
  tour={index:1,phase:leg>2?'out':'in',kind:'journey',path:points,leg,pause:leg===0?.42:1};
  if(mode==='ground'&&leg===4)doorTarget=1;
  $('journey').setAttribute('aria-pressed','true');$('journey').textContent='עצירה';
  notice(['יוצאים מהרחוב אל הקבלה','מעבר נפרד לקומה 04 · חלל העבודה','כניסה לתחנת חדר הישיבות','בחזרה לחלל העבודה','בחזרה לקבלה · יציאה לרחוב'][leg]);
 }
 window.parent!==window&&window.parent.postMessage({type:'heller07-walk',station:entry?launch:mode},location.origin);

 $('route-prev').disabled=mode==='ground';$('route-next').textContent=mode==='meeting'?'לרחוב':mode==='ground'?'למשרד':mode==='office'?'לישיבות':'לרחוב';
 $('guided').hidden=mode!=='ground';$('exterior-tour').hidden=mode!=='ground';$('loading').hidden=true;ready=true;viewport.focus();
 renderer.shadowMap.needsUpdate=true;
 }catch(error){$('loading').hidden=true;$('error').hidden=false;$('error-text').textContent=error.message;}
 finally{loading=false;if(queued){const next=queued;queued=null;void switchMode(...next);}}
}
function toggleDoor(){
 if(mode!=='ground'||Math.hypot(position[0]-door.center[0],position[1]-door.center[1])>2.7)return;
 if(doorTarget&&Math.hypot(position[0]-door.center[0],position[1]-door.center[1])<1.9){notice('התרחק מעט מהדלת כדי לסגור אותה');return;}
 stopTour();doorTarget=1-doorTarget;
}
function animateDoor(dt){
 const old=doorProgress;
 doorProgress=THREE.MathUtils.clamp(doorProgress+Math.sign(doorTarget-doorProgress)*Math.min(dt/.9,Math.abs(doorTarget-doorProgress)),0,1);
 if(old===doorProgress)return;
 for(const {object,rest,sign}of doorParts){
 object.position.copy(rest);object.position.x+=sign*door.tangent[0]*door.travel*doorProgress;
 object.position.z+=sign*door.tangent[1]*door.travel*doorProgress;
 object.updateMatrixWorld(true);
 }
 renderer.shadowMap.needsUpdate=true;
}
function walk(delta){
 const result=physics[mode].move(position,feet,delta,mode==='ground'?doorSegments(door,doorProgress):[]);
 position=result.position;feet=result.feet;return result;
}
function startTour(kind='entrance'){
 if(!ready||mode!=='ground')return;
 if(tour){stopTour();notice('המסלול הושהה · אפשר להמשיך ללכת חופשי');return;}
 reset([data.ground.spawn,stations.ground.eye]);doorTarget=kind==='outside'?0:1;tour={index:1,phase:'in',kind,path:kind==='outside'?exteriorRoute(data):path};
 if(kind==='outside'){$('exterior-tour').textContent='עצירת ההקפה';$('exterior-tour').setAttribute('aria-pressed','true');}
 else {$('guided').textContent='עצירת המסלול';$('guided').setAttribute('aria-pressed','true');}
 viewport.focus();notice(kind==='outside'?'הקפה סביב המבנה · כל תנועה ידנית עוצרת את ההדרכה.':'הדלת נפתחת · הליכה פנימה וחזרה. כל תנועה ידנית עוצרת את ההדרכה.');
}
window.addEventListener('blur',clearInput);
document.addEventListener('visibilitychange',clearInput);
const movement=['KeyQ','KeyR','KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
document.addEventListener('keydown',event=>{
 if(event.code==='Escape'){clearInput();document.exitPointerLock?.();return;}
 if($('help').open||!ready||/INPUT|TEXTAREA|SELECT|BUTTON/.test(event.target.tagName))return;
 if(movement.includes(event.code)){event.preventDefault();stopTour();keys.add(event.code);}
 if(event.code==='KeyE'&&!event.repeat)toggleDoor();
});
document.addEventListener('keyup',event=>keys.delete(event.code));
viewport.addEventListener('pointerdown',e=>{
 if(e.button!==0||!ready||$('help').open)return;
 stopTour();viewport.focus();lookPointer=e.pointerId;lastPointer=[e.clientX,e.clientY];viewport.setPointerCapture(e.pointerId);
});
viewport.addEventListener('pointermove',e=>{
 let dx,dy;
 if(document.pointerLockElement===viewport){dx=e.movementX;dy=e.movementY;}
 else if(e.pointerId===lookPointer){dx=e.clientX-lastPointer[0];dy=e.clientY-lastPointer[1];lastPointer=[e.clientX,e.clientY];}
 else return;
 yaw-=dx*.003;pitch=THREE.MathUtils.clamp(pitch-dy*.003,-1.35,1.35);
});
for(const event of ['pointerup','pointercancel','lostpointercapture'])viewport.addEventListener(event,()=>lookPointer=null);
const joystick=$('touch-move');let stickCenter=[0,0];
function moveStick(e){
 let x=(e.clientX-stickCenter[0])/38,z=(e.clientY-stickCenter[1])/38,l=Math.max(1,Math.hypot(x,z));
 stick[0]=x/l;stick[1]=z/l;$('stick').style.transform='translate('+stick[0]*30+'px,'+stick[1]*30+'px)';
}
joystick.addEventListener('pointerdown',e=>{
 if(!ready||$('help').open||stickId!==null)return;
 e.preventDefault();stopTour();stickId=e.pointerId;joystick.setPointerCapture(e.pointerId);
 const box=joystick.getBoundingClientRect();stickCenter=[box.left+box.width/2,box.top+box.height/2];moveStick(e);
});
joystick.addEventListener('pointermove',e=>{if(e.pointerId===stickId)moveStick(e);});
for(const event of ['pointerup','pointercancel','lostpointercapture'])joystick.addEventListener(event,e=>{
 if(e.pointerId!==stickId)return;stickId=null;stick.fill(0);$('stick').style.transform='';
});
const choose=key=>{if(Object.hasOwn(stations,key))switchMode(key,-1,key);};
$('salon').onclick=()=>{if(!loading)switchMode('office',-1,anchor===anchors.salon?'office':'salon');};
$('from-entry').onclick=()=>{if(!loading&&['office','meeting'].includes(mode))switchMode(mode);};
document.querySelectorAll('[data-stop]').forEach(b=>b.onclick=()=>choose(b.dataset.stop));
$('journey').onclick=()=>{if(tour){stopTour();viewport.focus();return;}switchMode('ground',0);};
$('route-prev').onclick=()=>choose(mode==='meeting'?'office':'ground');
$('route-next').onclick=()=>choose(mode==='ground'?'office':mode==='office'?'meeting':'ground');
$('map-toggle').onclick=()=>{const hide=!$('map-card').hidden;$('map-card').hidden=hide;if(!hide&&ready)lastHudState='';$('map-toggle').setAttribute('aria-pressed',String(!hide));viewport.focus();};
if(matchMedia('(max-width:700px),(max-height:530px)').matches)$('map-toggle').click();
$('back-to-building').onclick=()=>document.querySelector('.overview-link').click();
document.addEventListener('keydown',e=>{
 if(!ready||e.repeat||$('help').open||e.altKey||e.ctrlKey||e.metaKey)return;
 if(/^Digit[1-4]$/.test(e.code))choose(['ground','office','meeting','lobby'][Number(e.code.slice(-1))-1]);
 if(e.code==='KeyJ')$('journey').click();
 if(e.code==='KeyM')$('map-toggle').click();
 if(e.code==='KeyL')$('mood').click();
 if(e.code==='KeyB')$('back-to-building').click();
 if(e.code==='PageDown'||e.code==='PageUp'){e.preventDefault();$(e.code==='PageDown'?'route-next':'route-prev').click();}
});
document.querySelector('.overview-link')?.addEventListener('click',event=>{try{const leave=window.parent!==window&&window.parent.document.getElementById('leave-walk');if(leave){event.preventDefault();leave.click();}}catch{/* Opened on its own: follow the link. */}});

$('reset').onclick=()=>{if(anchor)reset([anchor.position,anchor.eye],anchor);else reset();viewport.focus();};
$('door-button').onclick=()=>{toggleDoor();viewport.focus();};
$('guided').onclick=()=>startTour('entrance');$('exterior-tour').onclick=()=>startTour('outside');$('reload').onclick=()=>location.reload();
$('help-button').onclick=()=>{clearInput();document.exitPointerLock?.();$('help').showModal();};
$('close-help').onclick=()=>$('help').close();
$('help').addEventListener('close',()=>viewport.focus());
$('look-lock').onclick=async()=>{try{stopTour();await viewport.requestPointerLock();}catch{notice('אפשר לגרור את המבט עם העכבר');}finally{viewport.focus();}};
document.addEventListener('pointerlockerror',()=>notice('אפשר לגרור את המבט עם העכבר'));
let level=visual.snapshot().effectiveQuality;
const names={low:'קלה',balanced:'מאוזנת',high:'גבוהה',ultra:'מרבית'};
let highQuality=level!=='low';
renderer.setPixelRatio(Math.min(devicePixelRatio||1,highQuality?1.5:1));renderer.setSize(innerWidth,innerHeight);visual.resize(innerWidth,innerHeight);
$('quality').textContent='איכות · '+names[level];
$('quality').onclick=()=>{const keys=Object.keys(names);level=keys[(keys.indexOf(level)+1)%keys.length];highQuality=level!=='low';renderer.setPixelRatio(Math.min(devicePixelRatio||1,highQuality?1.5:1));renderer.setSize(innerWidth,innerHeight);const effective=visual.setQuality(level);visual.resize(innerWidth,innerHeight);lighting.setQuality(effective);level=effective;siteQuality(visualContext?.getState()?.near,level,()=>visualRevision++);visualRevision++;$('quality').textContent='איכות · '+names[level];renderer.shadowMap.needsUpdate=true;viewport.focus();};
window.addEventListener('resize',()=>{lens(camera,anchor,innerWidth,innerHeight);renderer.setSize(innerWidth,innerHeight);visual.resize(innerWidth,innerHeight);visualRevision++;});
renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false;clearInput();$('error').hidden=false;$('error-text').textContent='התצוגה נעצרה. יש לטעון מחדש.';});
renderer.shadowMap.autoUpdate=false;
let last=performance.now(),blockedAt=0,frameCount=0,fpsAt=last,lastRenderState='',lastDoorState='',lastHudState='';
renderer.setAnimationLoop(now=>{
 const dt=Math.min(.05,(now-last)/1000);last=now;if(!ready||document.hidden)return;
 animateDoor(dt);
 if(now-fpsAt>1000){viewport.dataset.fps=(1000*frameCount/(now-fpsAt)).toFixed(1);frameCount=0;fpsAt=now;}
 if(!$('help').open){
 let delta=[0,0];
 if(tour?.kind==='journey'&&mode==='ground'&&Math.hypot(position[0]-door.center[0],position[1]-door.center[1])<2.65)doorTarget=1;
 if(tour?.kind==='journey'&&tour.pause>0){
  tour.pause-=dt;
  if(tour.pause<=0&&tour.reached){
   if(tour.leg===journey.length-1){stopTour();notice('חזרנו לרחוב');doorTarget=0;}
   else{const next=tour.leg+1;switchMode(journey[next],next);return;}
  }
 }else if(tour&&(tour.kind==='outside'||(tour.kind==='journey'&&(mode!=='ground'||!doorTarget))||doorProgress>=.999)){
 const target=tour.path[tour.index],dx=target[0]-position[0],dz=target[1]-position[1],distance=Math.hypot(dx,dz);
 if(distance<.06){
 if(tour.kind==='journey'){
  if(tour.index===tour.path.length-1){tour.reached=true;tour.pause=mode==='meeting'?2.2:1.2;const [x,z]=stations[mode].eye;if(mode!=='ground'){yaw=Math.atan2(position[0]-x,position[1]-z);pitch=-.115;}}
  else tour.index++;
 }
 else if(tour.kind==='outside'&&tour.index===tour.path.length-1){stopTour();notice('ההקפה הסתיימה · אפשר להמשיך ללכת בחופשיות');}
 else if(tour.phase==='in'&&tour.index===tour.path.length-1){tour.phase='out';tour.index--;notice('בעמדת הקבלה · חוזרים דרך אותה דלת');}
 else if(tour.phase==='out'&&tour.index===0){stopTour();notice('הסיור הושלם · אפשר להמשיך ללכת חופשי');}
 else tour.index+=tour.phase==='in'?1:-1;
 }else{
 const targetYaw=Math.atan2(-dx,-dz),angle=Math.atan2(Math.sin(targetYaw-yaw),Math.cos(targetYaw-yaw));
 yaw+=angle*Math.min(1,dt*5);pitch*=Math.max(0,1-dt*5);
 const step=Math.min(distance,dt*1.05);delta=[dx/distance*step,dz/distance*step];
 }
 }else if(!tour){
 yaw+=dt*1.25*((keys.has('KeyQ')?1:0)-(keys.has('KeyR')?1:0));
 let forward=(keys.has('KeyW')||keys.has('ArrowUp')?1:0)-(keys.has('KeyS')||keys.has('ArrowDown')?1:0)-stick[1];
 let right=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0)+stick[0];
 const length=Math.max(1,Math.hypot(forward,right));forward/=length;right/=length;
 delta=[(-Math.sin(yaw)*forward+Math.cos(yaw)*right)*dt*1.6,(-Math.cos(yaw)*forward-Math.sin(yaw)*right)*dt*1.6];
 }
 if(Math.hypot(...delta)>0){
 const result=walk(delta);
 if(result.blocked){if(tour){stopTour();notice('המסלול נעצר מול חסימה · אפשר לאפס או להמשיך ידנית');}
 else if(now-blockedAt>3000){notice('המעבר חסום או מחוץ לאזור הסיור');blockedAt=now;}}
 }
 }
 camera.position.set(position[0],feet+(anchor?.height??data.eyeHeight),position[1]);camera.rotation.set(pitch,yaw,0);
 const distance=Math.hypot(position[0]-door.center[0],position[1]-door.center[1]),near=mode==='ground'&&distance<2.7;
 const doorState=near+'|'+doorTarget;if(doorState!==lastDoorState){lastDoorState=doorState;$('door-prompt').hidden=!near;$('door-button').textContent=(doorTarget?'סגירת דלת':'פתיחת דלת')+(matchMedia('(pointer:coarse)').matches?'':' · E');}
 const hudState=[mode,position[0].toFixed(2),position[1].toFixed(2),yaw.toFixed(3),doorProgress.toFixed(3),tour?tour.phase:'off'].join('|');
 if(now-lastHud>150&&hudState!==lastHudState){
 lastHud=now;lastHudState=hudState;if(!$('map-card').hidden){if(mode==='ground')map.draw(mode,position,yaw,doorProgress);else roomMap($('minimap'),mode,position,yaw,physics[mode]);}
 $('zone-label').textContent=mode==='ground'?zone(data,mode,position):anchor===anchors.salon?'פינת הישיבה · 04':stations[mode].label;
 viewport.dataset.leg=tour?.leg??-1;
 viewport.dataset.blocked=physics[mode].stats.blocked??0;
 const height=(anchor?.height??data.eyeHeight).toFixed(3).replace(/0$/,'');
 $('location-detail').textContent=(mode==='ground'?distance.toFixed(1)+' מ׳ מהכניסה · ':'')+'גובה עיניים '+height+' מ׳';
 // Read-only, local QA observability; not a camera-control or teleport interface.
 viewport.dataset.eyeHeight=camera.position.y.toFixed(3);viewport.dataset.position=position.map(v=>v.toFixed(3)).join(',');
 viewport.dataset.feet=feet.toFixed(3);viewport.dataset.mode=mode;viewport.dataset.door=doorProgress.toFixed(3);
 viewport.dataset.tour=tour?tour.phase:'off';
 }
 // Continue physics/input at animation cadence, but leave the GPU idle when
 // the camera, doors, scene, quality and HDR have not changed.
 const renderState=[mode,...camera.position.toArray(),yaw,pitch,doorProgress,visualRevision].join('|');
 if(renderState===lastRenderState){viewport.dataset.renderState='idle';return;}
 lastRenderState=renderState;viewport.dataset.renderState='active';frameCount++;
 camera.getWorldDirection(lookDirection);shadowTarget.copy(camera.position).addScaledVector(lookDirection,6);shadowTarget.y=feet+1;lighting.update(camera,shadowTarget);
 visual.render();
});
const search=new URL(location.href).searchParams,initial=search.get('station');
await switchMode(initial==='salon'?'office':Object.hasOwn(stations,initial)?initial:'ground',-1,initial);
document.addEventListener('click',e=>{if(!e.target.closest('#more summary'))$('more').open=false;});
document.addEventListener('keydown',e=>{if(e.key==='Escape')$('more').open=false;});

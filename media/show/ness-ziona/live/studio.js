import {fetchModel as download} from '../../../../transport.js?v=1201';
import * as T from 'three';
import {rail09} from './route09.js';
import {refineSkin} from './skin09.js';
import {overhead09} from './core09.js?v=1201';
import {bindTouchControls} from './touch-controls.js';
import { EXTRA8 } from './assets/detail/additions.js';
import { reviseRoom } from './room-adjustments.js?v=1201';
import { EXTRA } from './assets/detail/manifest.js';
import { correctBoardroomCeiling } from './ceiling-correction-v06.db8b886c.js';
import { correctServiceOpenings } from './service-openings-v061.e15d9558.js';

// Additive local visualization. Distances in model metres, Y up. Separate floor meshes
// retain their native origins. No authoring or writeback to source GLBs.
export function studioTools({ui,state,reducedMotion,lowQuality,selectView,applyCamera,applyVisibility,applyLighting,requestRender,resize,setMapOpen,switchTab,presentationMode,objectRole,sectionLabels,GLTFLoader,MeshoptDecoder,active}){
 const menu=bindTouchControls(ui,state,pause);
 const additions=['ground','floor-4','floor-5'].map(level=>({id:'room9-'+level,level,role:'furniture',isolated:true,modern:true}));
 // Three decorative foliage batches from the master GLB. Keep their native positions,
 // UVs and lighting, but request them only after the exterior can be used.
 const foliage={id:'context-leaves',role:'context',url:'./assets/models/context-leaves.22d39203.glb'};
 const ALL_DETAILS=EXTRA.concat(EXTRA8,additions,foliage,{id:'legacy4-9',level:'floor-4',role:'furniture',isolated:true,modern:true});
 const $=id=>ui[id], on=(id,fn,event='click')=>$(id).addEventListener(event,fn);
 const set=(id,key,val)=>$(id).setAttribute('aria-'+key,String(val));
 const flags={furnish:true,cut:false,axis:'z',stack:false,quality:'auto',stops:0};
 const extras=new Map(),layer=new T.Group(),slices=new T.Group(),ray=new T.Raycaster(),plane=new T.Plane();
 const lights=[new T.PointLight(0xffdfbd,0,8,2),new T.PointLight(0xffecd5,0,7,2)];
 const route=[['full-building','arrival','מבט מהרחוב'],['entrance','entry','הליכה ברגל'],['lobby','eye','לובי וקבלה'],['floor-4','overview','קומה 4'],['floor-4','workspace','עמדת המזכירות'],['meeting-4','eye','חדר הישיבות']];
 let floorList=[],loading=null,tour=-1,playing=false,navigate=false,origin=null,timer=null,check=null,cutItems=new Set(),safe=null,aim=null,disposed=false,lastClip=null;
 let section=null;
 // Keep every plant, spike and flower. At viewing distances where a blade
 // is less than a pixel wide, one area-corrected triangle spans its endpoints.
 const cover09=[];
 function cacheCover(n){
  const full=n.geometry,faces=full.index?.array;
  if(!n.isInstancedMesh||!/^Groundcover_[012]$/.test(n.name)|| !faces)return;
  const compact=full.clone(),p=compact.attributes.position,list=[];
  for(let i=0;i<faces.length;){
   const a=faces[i],b=faces[i+1];
   if(i+8<faces.length&&p.getY(a)<0&&p.getY(b)<0&&a===faces[i+3]&&faces[i+2]===faces[i+4]){
    const end=faces[i+8],u=new T.Vector3().fromBufferAttribute(p,a),v=new T.Vector3().fromBufferAttribute(p,b);
    // The pivot of the lower edge stays fixed as its area is redistributed.
    const half=u.clone().sub(v).multiplyScalar(.315);
    u.add(half);v.sub(half);p.setXYZ(a,u.x,u.y,u.z);p.setXYZ(b,v.x,v.y,v.z);
    list.push(a,b,end);i+=9
   }else{list.push(a,b,faces[i+2]);i+=3}
  }
  compact.setIndex(list);compact.computeBoundingSphere();compact.computeBoundingBox();
  n.computeBoundingBox();n.updateWorldMatrix(true,false);
  const bounds=n.boundingBox.clone().applyMatrix4(n.matrixWorld);
  cover09.push({n,full,compact,bounds})
 }
 function siteDistance(camera){
  if(!extras.get('site')?.root?.visible)return;
  const fine=['high','ultra'].includes(state.preferredQuality);
  for(const {n,full,compact,bounds}of cover09){
   const detailed=fine||bounds.distanceToPoint(camera.position)<(n.geometry===compact?27:32);
   const g=detailed?full:compact;
   if(n.geometry!==g){n.geometry=g;active().renderer.shadowMap.needsUpdate=true}
  }
 }
 function coverStats(){
  let instances=0,original=0,active=0;
  for(const {n,full}of cover09){
   instances+=n.count;original+=n.count*full.index.count/3;active+=n.count*n.geometry.index.count/3
  }
  return {instances,original,active}
 }
 const rail=rail09({ui,active,state,requestRender,pause,done:()=>{
  if(playing&&tour===1)timer=setTimeout(()=>{if(playing&&tour===1)goto(2)},1600)
 }});
 function initialize(){
  const {scene,renderer}=active();
  scene.add(layer,slices,...lights);slices.visible=false;
  renderer.localClippingEnabled=true;
  layer.name='08 | proposed details';
  for(const lamp of lights)lamp.userData.proposal=true;
  quality();
 }
 async function slab(root,id){
  if(await overhead09(root,id,new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),state.project.models))return;
  if(id==='technical-roof'){
   // The complete stairs are already in full-building and in floor 5 of the
   // exploded stack. Only the isolated roof needs the two upper flights.
   if(root.userData.arrival08)return;
   const {ARRIVAL}=await import('./assets/detail/arrival.js');
   const areas=root.userData.room08?.byZone||{};
   const stats={source:ARRIVAL.source,triangles:0,landings:[]};
   for(const {P,I,s,t,id:key,metal} of ARRIVAL.flights){
    if(!areas[key==='A'?'roofExitA':'roofB'])continue;
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Int16BufferAttribute(P,3,true));g.setIndex(I);g.computeVertexNormals();
    const m=new T.MeshStandardMaterial({color:metal?0x515957:0xd2cab9,roughness:metal?.28:.54,metalness:metal?.8:0,side:T.DoubleSide,flatShading:true});
    m.name=metal?'metal':'stone';
    const node=new T.Mesh(g,m);node.scale.fromArray(s);node.position.fromArray(t);
    node.name='stairs__08_reference_'+key+'_'+m.name;
    node.userData={role:'stairs',source_class:metal?'illustrative':'derived',};
    root.add(node);stats.triangles+=I.length/3;
    if(!metal)stats.landings.push(key)
   }
   root.userData.arrival08=stats;return
  }
  if(!/^floor-[1-4]$/.test(id)||root.userData.slab07)return;
  // The isolated levels omit their overhead structure. Reuse the exact next
  // level slab. The full model and the exploded groups have their own plates.
  const {PLATES}=await import('./assets/detail/plates.js');
  const {from,source}=PLATES[id][0];
  let triangles=0;
  for(const {P,I,s,t} of PLATES[id]){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Int16BufferAttribute(P,3,true));
  g.setIndex(I);g.computeVertexNormals();
  const m=new T.MeshStandardMaterial({color:0xf1ede4,roughness:.81,side:T.DoubleSide,flatShading:true});
  const obj=new T.Mesh(g,m);
  obj.position.fromArray(t);obj.scale.fromArray(s);
  obj.name='ceiling__08_reference_'+source;
  obj.userData={role:'ceiling',source_class:'derived',};
  root.add(obj);
  triangles+=I.length/3;
  }
  root.userData.slab07={from,source,triangles};
 }
 async function seam(root,id){

   await reviseRoom(root,id,new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),state.project.models);
   refineSkin(root,id,state.project.models);
   if(root.userData.room08?.wallFallback)$('extras-state').textContent='שכבת השלמה לא נטענה. במקטע זה נשמר המודל הקודם.';
 }
 function quality(){
  const {renderer,lighting,pipeline}=active();
  if(!renderer||!pipeline)return;
  flags.quality=$('quality').value;
  const q=flags.quality==='auto'?(lowQuality?'low':'balanced'):flags.quality;
  const ratio=Math.min({low:1,balanced:1.3,high:1.65,ultra:2}[q],Math.max({low:.85,balanced:1,high:1.15,ultra:1.65}[q],devicePixelRatio),Math.sqrt(5650000/(innerWidth*innerHeight)));
  renderer.setPixelRatio(ratio);
  lighting.setQuality(q==='ultra'?'high':q);
  state.preferredQuality=q;
  state.urbanContext?.setQuality?.(q);
  const effective=pipeline.setQuality(q==='ultra'?'high':q);
  $('quality-note').textContent=({low:'חסכונית',balanced:'רגילה',high:q==='ultra'?'מרבית':'גבוהה'})[effective]+' · צל '+lighting.sun.shadow.mapSize.x+' פיקסלים';
  resize();applyLighting();requestRender()
 }
 function detailStatus(){
   if(state.gltf?.scene.userData.room08?.wallFallback){
    $('extras-state').textContent='שכבת השלמה לא נטענה. במקטע זה נשמר המודל הקודם.';return
   }
   const incomplete=[...extras.values()].filter(d=>d.failed);
   $('extras-state').textContent=incomplete.length?'חלק מפרטי הגמר לא נטענו. ניתן לרענן.':'';
 }
 function syncDetails(){
  if(!state.gltf||disposed){layer.visible=false;return}
  const key=state.model.id;
  layer.visible=true;layer.position.y=0;
  for(const spec of ALL_DETAILS){
   const {id,role,level}=spec;
   const match=spec.isolated ? !flags.stack&&(key===level||state.selectedId==='entrance'&&level==='ground') : flags.stack ? role!=='context'&&role!=='ceiling' :
       key===level||key==='full-building'&&(['context','entrance'].includes(role)||state.selectedId==='entrance'&&level==='ground');
   const enabled=id==='island8'?!state.urbanContext?.diagnostics?.survey09:spec.modern?!!state.gltf.scene.userData.core09:!(id==='floor-48'&&state.gltf.scene.userData.core09);
   const visible=enabled&&match&&(role!=='furniture'||flags.furnish)&&(role!=='ceiling'||!state.roofOpen)&&(role!=='entrance'||!state.wallsOpen);
   if(!extras.has(id)&&visible&&(spec!==foliage||state.phase==='ready')){
    const d={id,root:null,failed:false,count:0};extras.set(id,d);
    const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const url=new URL(spec.url || './assets/detail/'+id+'.glb',import.meta.url);
    const data=spec===foliage
      ?download(url.href).then(bytes=>loader.parseAsync(bytes,new URL('.',url).href))
      :loader.loadAsync(url.href);
    data.then(({scene:asset})=>{
      if(disposed){tidy(asset);asset.traverse(n=>n.geometry?.dispose());return}
      const root=new T.Group();root.add(asset);root.name='08 '+id+' / detail proposal';root.userData={role,source_class:'illustrative'};
      asset.traverse(n=>{if(!n.isMesh)return;
       n.castShadow=!n.material?.transparent;n.receiveShadow=true;
       if(id==='site')cacheCover(n);
       d.count+=n.isInstancedMesh?n.count:1;
       for(const m of [].concat(n.material)){
         if(m.map)m.map.anisotropy=lowQuality?2:8;
         if(m.transmission>.2)n.castShadow=false;
       }
      });
      d.root=root;layer.add(root);syncDetails();if(flags.cut)updateCut();active().renderer.shadowMap.needsUpdate=true;requestRender()
    }).catch(e=>{d.failed=true;detailStatus();console.warn('Missing finishing detail: '+id,e)})
   }
   const d=extras.get(id);if(!d?.root)continue;
   d.root.visible=visible;
   if(!visible)continue;
   const f=flags.stack&&floorList.find(f=>f.m.id===level);
   d.root.position.y=(spec.offset||0)+(f?f.root.position.y-f.m.buildingElevation:-(state.model.buildingElevation||0));
  }
 }
 function sync(){
  menu.sync();
  const {interiorV06,servicesV061,renderer}=active();
  if(!renderer)return;
  const model=state.model?.id,room=!flags.cut&&presentationMode()==='interior',elev=state.model?.buildingElevation||0;
  const board=model==='floor-4'&&['eye','reverse','meeting','shot-meeting'].includes(state.cameraPresetId);
  const night=state.light==='evening',warm=state.light==='golden',lobby=model==='ground';
  const c=state.view?.cameraPresets?.find(p=>p.id===state.cameraPresetId)?.cameraPosition;
  for(let i=0;i<2;i++){
   const l=lights[i];
   l.visible=!!(room&&model&&!flags.stack);
   if(!l.visible)continue;
   if(lobby)l.position.set(i?18.8:16.2,i?3.12:4.38,i?19.1:22.8);
   else if(board)l.position.set(i?25.85:22.45,2.61,1.52);
   else if(c)l.position.set(c[0]+(i?1:-1),2.7,c[2]);
   l.color.setHex(night?0xffc58e:warm?0xffdcaf:0xffeada);
   l.intensity=(night?1.55:warm?1.18:1)*(lobby?(i?5.8:12.3):board?2.65:1.4);
  }
  if(state.gltf?.presentation?.contact09)state.gltf.presentation.contact09.weight.value=flags.furnish?1:0;
  if(state.gltf)state.gltf.scene.visible=!flags.stack;
  if(interiorV06&&(!flags.furnish||flags.stack))interiorV06.rootObject.visible=false;
  if(servicesV061&&flags.stack)servicesV061.rootObject.visible=false;
  if(flags.stack){
   for(const x of [state.presentationLayer,state.workspacePresentationLayer,state.urbanContext])if(x)x.rootObject.visible=false;
   for(const f of floorList)for(const {node,role} of f.parts)node.visible=isShown(node,role)&&!['ceiling'].includes(role);
  }
  if(flags.cut&&model!=='full-building'){
   if(state.urbanContext)state.urbanContext.rootObject.visible=false;
   active().lighting.setMode('floor-overview');active().pipeline?.setMode('floor-overview')
  }
  syncDetails();
  if(flags.cut)updateCut();
  $('furnish').disabled=!flags.stack&&!state.meshes.some(({node,role})=>isMovable(node,role))&&!interiorV06?.snapshot().visibleLevels?.length;
  for(const id of ['explode','cut','walk'])$(id).disabled=!state.gltf;
 }
 const isMovable=(node,role)=>role==='furniture'&&!/(CORE|lift|level.display)/i.test(node.name)&&!node.userData?.permanentFinish;
 function isShown(node,role){return flags.furnish||!isMovable(node,role)}
 function dismiss(){ $('studio').hidden=true;set('studio-toggle','expanded',false);pause(); }
 function openTools(){
  if(!$('studio').hidden){dismiss();return}
  setMapOpen(false);if(state.sourceOpen)$('source-close').click();pause();
  $('studio').hidden=false;set('studio-toggle','expanded',true)
 }
 function reveal(){
  if(reducedMotion)return;
  const canvas=active().renderer?.domElement;
  canvas?.animate([{opacity:.2},{opacity:1}],{duration:410,easing:'ease-out'})
 }
 function pause(){
  rail.stop();clearTimeout(timer);playing=false;$('playwalk').textContent='ניגון';set('playwalk','label','ניגון הסיור');
 }
 function schedule(){
  clearTimeout(timer);if(!playing||tour<0)return;
  if(tour===0){goto(1);return}
  if(tour===1&&rail.active){rail.play();return}
  timer=setTimeout(()=>{if(playing&&state.phase==='ready')goto(tour+1);else pause()},5400);
 }
 function stopTour(){
  rail.choose(false);pause();tour=-1;$('walkbar').hidden=true;set('walk','expanded',false);
 }
 async function goto(n){
  rail.choose(false);
  if(n<0||n>=route.length){
   const dest=origin;origin=null;stopTour();
   if(dest){const done=selectView(dest.id,'replace',dest.camera),token=state.sequence;await done;if(state.sequence===token){restore(dest.saved);reveal()}}
   return
  }
  if(tour<0)origin={id:state.selectedId,camera:state.cameraPresetId,saved:capture()};
  setMapOpen(false);if(state.sourceOpen)$('source-close').click();
  if(!$('studio').hidden)dismiss();
  if(flags.stack||loading)leaveStack(false);
  toggleCut(false);clearTimeout(timer);
  const [v,c,t]=route[n];tour=n;$('walkbar').hidden=false;set('walk','expanded',true);
  $('walktitle').textContent=t;
  [...$('stops08').children].forEach((button,i)=>button.setAttribute('aria-current',i===n?'step':'false'));
  $('walkinfo').textContent=n===0?'ניגון להליכה ברצף':'תחנה '+(n+1)+' מתוך '+route.length;
  $('walkprev').disabled=n===0;
  $('walknext').textContent=n===route.length-1?'חזרה':'הבא';
  navigate=true;const pending=selectView(v,'replace',c);navigate=false;await pending;
  if(tour===n){reveal();if(state.phase==='ready'){if(n===1)rail.choose(true);schedule()}else pause()}
 }
 function capture(){
  const {camera,controls}=active();
  if(flags.stack||flags.cut||!camera||!controls||state.phase!=='ready')return null;
  return {eye:camera.position.clone(),target:controls.target.clone(),zoom:camera.zoom,roof:state.roofOpen,walls:state.wallsOpen,top:state.topView}
 }
 function restore(saved){
  if(!saved||state.phase!=='ready')return;
  if(saved.top!==state.topView)$('top-button').click();
  const {camera,controls}=active();
  state.roofOpen=saved.roof;state.wallsOpen=saved.walls;
  state.cameraInteracted=true;
  controls.target.copy(saved.target);camera.position.copy(saved.eye);camera.zoom=saved.zoom;
  camera.updateProjectionMatrix();controls.update();
  safe=aim=null;
  applyVisibility();requestRender()
 }
 function moveView(amount){
   const {camera,controls}=active();
   if(!camera||!controls||state.phase!=='ready'||flags.stack)return;
   pause();state.cameraInteracted=true;
   if(camera.isOrthographicCamera){
    camera.zoom=T.MathUtils.clamp(camera.zoom*amount,.2,12);
    camera.updateProjectionMatrix()
   }else{
    const offset=camera.position.clone().sub(controls.target);
    const dist=T.MathUtils.clamp(offset.length()/amount,controls.minDistance,controls.maxDistance);
    camera.position.copy(controls.target).add(offset.setLength(dist));
   }
   controls.update();requestRender()
 }
 function monitor(controls){
  safe=aim=null;
  controls.addEventListener('start',pause);
  controls.zoomSpeed=.77;
 }
 function frame(){
  const {camera,controls}=active();if(!camera||!controls)return;
  if(flags.stack){project();return}
  siteDistance(camera);
  // Resizing the viewport can reinstall the original photograph's off-axis
  // projection. Keep the section centered without resetting manual zoom/pan.
  if(flags.cut&&section){
   if(section.w!==ui.viewport.clientWidth||section.h!==ui.viewport.clientHeight)fitCut();
   else if(camera.view?.enabled||camera.fov!==section.fov)cutLens(camera);
  }
  if(state.urbanContext?.rootObject.visible&&state.urbanContext.updateDistance?.(camera.position,state.preferredQuality))active().renderer.shadowMap.needsUpdate=true;
  if(check!==camera){safe=aim=null;check=camera}
  if(presentationMode()!=='interior'||flags.cut||state.wallsOpen||state.roofOpen||state.topView){safe=aim=null;return}
  if(!safe||!state.cameraInteracted){safe=camera.position.clone();aim=controls.target.clone();return}
  const d=camera.position.clone().sub(safe),dist=d.length();
  if(dist<.0005)return;
  // Test the actual travelled segment plus a small clearance. Reject an invalid
  // move rather than guessing the other side of a wall or teleporting a floor.
  ray.set(safe,d.normalize());ray.near=.002;ray.far=dist+.125;
  const obstacles=state.meshes.filter(({node,role})=>node.visible&&['door','wall','floor','glass','ceiling','stairs','furniture'].includes(role)).map(x=>x.node);
  for(const group of [active().interiorV06.rootObject,active().servicesV061.rootObject,layer])group.traverseVisible(x=>{if(x.isMesh)obstacles.push(x)});
  if(camera.position.y<.34||ray.intersectObjects(obstacles,false).length){
   flags.stops++;camera.position.copy(safe);controls.target.copy(aim);camera.lookAt(aim);
  }else{safe.copy(camera.position);aim.copy(controls.target)}
 }
 function sectionBox(){
  if(state.model.id!=='full-building')return state.bounds.clone();
  // The full GLB includes the driveway. Use registered storey footprints so
  // that both ends of the depth slider coincide with the actual envelope.
  const box=new T.Box3();
  for(const m of state.project.models)if(m.id!=='full-building'&&m.buildingElevation>=0){
   box.expandByPoint(new T.Vector3().fromArray(m.bounds.min));
   box.expandByPoint(new T.Vector3().fromArray(m.bounds.max));
  }
  box.min.y=0;box.max.y=state.model.bounds.max[1];return box
 }
 function cutLens(camera){
  state.cameraInteracted=true;state.cameraLevel=false;state.shift=0;state.framing=null;
  camera.clearViewOffset();camera.fov=section.fov;camera.near=.5;camera.updateProjectionMatrix()
 }
 function fitCut(){
  const {camera,controls}=active(),w=ui.viewport.clientWidth,h=ui.viewport.clientHeight;
  if(!w||!h||!camera.isPerspectiveCamera||!lastClip)return;
  const {axis,value}=lastClip,box=section.box.clone();
  box.max[axis]=value;
  const target=box.getCenter(new T.Vector3());
  // The clipping plane discards the positive side. Face its exposed edge
  // from there, with a steeper inclination for a single floor.
  const rise=state.model.id==='full-building'?.185:.68;
  const back=(axis==='x'?new T.Vector3(1,rise,-.17):new T.Vector3(.17,rise,1)).normalize();
  const right=new T.Vector3().crossVectors(camera.up,back).normalize();
  const up=new T.Vector3().crossVectors(back,right);
  section.w=w;section.h=h;section.fov=w<h?64:38;
  cutLens(camera);
  const tanY=Math.tan(T.MathUtils.degToRad(camera.fov/2)),tanX=tanY*w/h;
  const fillY=T.MathUtils.clamp(1-310/h,.45,.77);
  let distance=1;
  for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){
   const p=new T.Vector3(x,y,z).sub(target);
   distance=Math.max(distance,p.dot(back)+Math.max(Math.abs(p.dot(right))/(tanX*.92),Math.abs(p.dot(up))/(tanY*fillY)))
  }
  // Drain any residual orbit inertia before installing the new pose.
  const damping=controls.enableDamping;controls.enableDamping=false;controls.update();controls.enableDamping=damping;
  controls.target.copy(target);camera.position.copy(target).addScaledVector(back,distance);
  controls.update();requestRender()
 }
 function updateCut(){
  if(!flags.cut)return;
  const f=Number($('cutdepth').value)/100,axis=flags.axis,b=section.box;
  const value=T.MathUtils.lerp(b.min[axis],b.max[axis],f);
  plane.normal.set(axis==='x'?-1:0,0,axis==='z'?-1:0);plane.constant=value;
  const {interiorV06,servicesV061,renderer}=active();
  for(const root of [state.gltf?.scene,layer,interiorV06.rootObject,servicesV061.rootObject,state.presentationLayer?.rootObject,state.workspacePresentationLayer?.rootObject]){
   root?.traverse(x=>{if(!x.isMesh)return;
    for(const m of [].concat(x.material))if(!cutItems.has(m)){cutItems.add(m);m.clippingPlanes=[plane];m.clipShadows=true;m.needsUpdate=true}
   })
  }
  renderer.shadowMap.needsUpdate=true;
  const refit=lastClip?.axis!==axis;
  lastClip={axis,value};
  if(refit)fitCut();
  requestRender()
 }
 function toggleCut(enabled,returnToOrigin=true){
  if(enabled===flags.cut)return;
  if(enabled){
   if(!state.gltf||state.phase!=='ready')return;
   if(flags.stack||loading)leaveStack(true);stopTour();
   section={saved:capture(),box:sectionBox(),interacted:state.cameraInteracted};
   if(state.topView)applyCamera(state.view);
   dismiss()
  }
  flags.cut=enabled;ui.app.classList.toggle('cutactive',enabled);
  sectionLabels.setEnabled(!enabled&&$('labels-button').getAttribute('aria-pressed')==='true');
  $('labels-button').disabled=enabled;set('cut','pressed',enabled);$('cutbar').hidden=!enabled;
  if(enabled){
   if(/^(ground|floor-|basement-)/.test(state.model.id))state.roofOpen=true;
   state.wallsOpen=false;applyVisibility()
  }
  else{
   for(const m of cutItems){m.clippingPlanes=null;m.clipShadows=false;m.needsUpdate=true}
   cutItems.clear();lastClip=null;
   const previous=section;section=null;
   if(returnToOrigin&&previous&&state.gltf){
    applyCamera(state.view);restore(previous.saved);state.cameraInteracted=previous.interacted;
   }
   if(active().renderer)active().renderer.shadowMap.needsUpdate=true;requestRender()
  }
 }
 // Lazy exploded model: each source group is independently decoded. A neutral
 // material palette keeps the comparison legible and limits GPU memory use.
 const palette={wall:0xeadfce,glass:0x76989d,floor:0xb4aea2,roof:0xa0b3b0,stairs:0x958c79,door:0x95683f,furniture:0x9a6745,ceiling:0xdfdfdf};
 const materials={};
 function mat(role){
  if(materials[role])return materials[role];
  const glazed=role==='glass';
  return materials[role]=new T.MeshStandardMaterial({color:palette[role]??0xa5b3ae,side:T.DoubleSide,roughness:.77,transparent:glazed,opacity:glazed?.46:1,depthWrite:!glazed})
 }
 function tidy(root){
  const old=new Set();
  root.traverse(n=>{if(n.isMesh)for(const m of [].concat(n.material)){old.add(m);for(const v of Object.values(m))if(v?.isTexture)old.add(v)}});
  for(const asset of old){asset.image?.close?.();asset.dispose()}
 }
 function disposeStack(){
  for(const f of floorList){f.button.remove();f.root.traverse(x=>x.geometry?.dispose());f.root.removeFromParent()}
  floorList=[];slices.clear();
 }
 async function explode(){
  if(flags.stack||loading){leaveStack(true);return}
  if(!state.gltf)return;
  if(state.topView||presentationMode()==='interior'||state.cameraLevel||state.shift){applyCamera(state.view)}
  stopTour();toggleCut(false);
  const job=loading=new AbortController();
  set('explode','pressed',true);$('explode').textContent='ביטול הפרדה';
  const models=state.project.models.filter(m=>m.id!=='full-building').sort((a,b)=>a.buildingElevation-b.buildingElevation);
  try{
   if(!floorList.length){
    const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    for(let i=0;i<models.length;i++){
     const m=models[i];
     $('explode-state').textContent='טוען מפלס '+(i+1)+' מתוך '+models.length;
     const url=new URL(m.url,location.href);if(url.origin!==location.origin)throw Error('Local floors only');
     const response=await fetch(url,{signal:job.signal});
     if(!response.ok)throw Error(String(response.status));
     const {scene:root}=await loader.parseAsync(await response.arrayBuffer(),new URL('.',url).href);
     await seam(root,m.id);tidy(root);
     if(job.signal.aborted){root.traverse(x=>x.geometry?.dispose());return}
     correctServiceOpenings(root,m);correctBoardroomCeiling(root,m);
     const parts=[];
     root.traverse(node=>{
      if(!node.isMesh)return;
      const role=objectRole(node,root);parts.push({node,role});node.material=mat(role);node.castShadow=false;node.receiveShadow=false;
     });
     const button=document.createElement('button');
     button.className='level';button.textContent=m.id==='ground'?'קרקע':m.id==='technical-roof'?'גג טכני':m.id==='upper-roof'?'גג עליון':m.id.includes('basement')?'−'+m.id.slice(-1):'קומה '+m.id.slice(-1);
     button.onclick=()=>selectView(m.id,'push','overview');if(m.id.startsWith('basement-'))button.dir='ltr';button.title=m.label;
     $('level-names').append(button);
     floorList.push({root,parts,button,m});slices.add(root)
    }
   }
   if(job.signal.aborted)return;
   loading=null;flags.stack=true;dismiss();$('explode-state').textContent='';$('explode').textContent='סיום הפרדה';
   $('stackbar').hidden=false;ui.app.classList.add('stacked');slices.visible=true;
   sectionLabels.setEnabled(false);sync();applyLighting();fitStack();reveal();
  }catch(e){
   if(!job.signal.aborted){leaveStack(false);$('explode-state').textContent='לא כל המפלסים נטענו. אפשר לנסות שוב.';console.warn(e)}
  }
 }
 function fitStack(){
  if(!flags.stack)return;
  const {controls,camera}=active(),gap=+$('spread').value;
  for(const [i,f] of floorList.entries())f.root.position.y=f.m.buildingElevation+gap*i;
  syncDetails();
  const from=floorList[0].root.position.y,to=floorList.at(-1).root.position.y+1;
  const aim=new T.Vector3(18,(from+to)/2,16);
  const aspect=ui.viewport.clientWidth/ui.viewport.clientHeight;
  state.cameraInteracted=true;
  if(camera.isPerspectiveCamera){
   camera.clearViewOffset();
   const viewSize=Math.max((to-from+15)*1.28,71/aspect);
   const dist=viewSize/(2*Math.tan(T.MathUtils.degToRad(camera.fov*.5)));
   camera.position.copy(aim).addScaledVector(new T.Vector3(.43,.23,1).normalize(),dist);
   controls.target.copy(aim);camera.updateProjectionMatrix();controls.update();
  }
  requestRender()
 }
 function project(){
  const {camera}=active(),w=$('viewport').clientWidth,h=$('viewport').clientHeight;
  camera.updateMatrixWorld();
  for(const f of floorList){
   const v=new T.Vector3(18,f.root.position.y+1,16).project(camera);
   const y=(1-v.y)*h*.5;
   f.button.hidden=y<(h<520?60:80)||y>h-70||Math.abs(v.z)>1;
   f.button.style.top=y+'px';
   f.button.style.left=Math.min(w-78,Math.max(10,(v.x+1)*w*.5+Math.min(w*.29,h*.19)))+'px'
  }
 }
 function leaveStack(restore=true){
  if(loading){loading.abort();loading=null;disposeStack()}
  const was=flags.stack;flags.stack=false;slices.visible=false;
  ui.app.classList.remove('stacked');$('stackbar').hidden=true;
  set('explode','pressed',false);$('explode').textContent='הפרדת 11 מפלסים';$('explode-state').textContent='';
  if(was){
   sectionLabels.setEnabled($('labels-button').getAttribute('aria-pressed')==='true');
   if(state.gltf)state.gltf.scene.visible=true;
   if(restore&&state.gltf)applyCamera(state.view);
  }
 }
 function beforeView(){menu.close();if(!navigate)stopTour();if(flags.stack||loading)leaveStack(false);toggleCut(false,false);safe=aim=null}
 function beforeCamera(){if(rail.active){pause();rail.choose(false)}if(flags.stack||loading)leaveStack(false);toggleCut(false,false);safe=aim=null}
 function onReady(){sync();detailStatus();reveal()}
 function dispose(){disposed=true;for(const {n,full,compact}of cover09){(n.geometry===compact?full:compact).dispose();n.dispose()}cover09.length=0;stopTour();loading?.abort();disposeStack();Object.values(materials).forEach(m=>m.dispose());layer.traverse(x=>{x.geometry?.dispose();x.material?.dispose()})}
 on('fallback-gallery',e=>{e.preventDefault();switchTab('gallery')});
 on('studio-toggle',openTools);on('close-tools',dismiss);on('morning-button',()=>{state.light='morning';applyLighting()});
 on('quality',quality,'change');
 on('furnish',()=>{flags.furnish=!flags.furnish;set('furnish','pressed',flags.furnish);$('furnish').textContent=flags.furnish?'הסתרת ריהוט':'הצגת ריהוט';applyVisibility();sync();dismiss();$('studio-toggle').focus({preventScroll:true})});
 on('cut',()=>toggleCut(!flags.cut));on('cut-close',()=>toggleCut(false));on('cutdepth',updateCut,'input');
 on('cutaxis',()=>{flags.axis=flags.axis==='z'?'x':'z';updateCut()});
 on('explode',()=>{if(state.topView&&!flags.stack)applyCamera(state.view);explode()});on('stack-close',()=>leaveStack());on('spread',fitStack,'input');on('stack-next',()=>setMapOpen(true));
 for(const [i,[,,label]] of route.entries()){
  const button=document.createElement('button');
  button.textContent=String(i+1);button.title=label;button.setAttribute('aria-label','תחנה '+(i+1)+' · '+label);
  button.addEventListener('click',()=>{if(tour!==i)goto(i)});
  $('stops08').append(button)
 }
 on('nearer',()=>moveView(1.17));on('farther',()=>moveView(1/1.17));
 on('focus08',()=>{pause();$('reset-button').click()});
 on('walk',()=>{if(tour>=0)goto(-1);else goto(0)});on('walknext',()=>goto(tour+1));on('walkprev',()=>goto(tour-1));on('endwalk',()=>goto(-1));
 on('playwalk',()=>{if(playing)pause();else{playing=true;$('playwalk').textContent='עצירה';set('playwalk','label','עצירת הסיור');schedule()}});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&state.tab==='gallery'&&!ui['image-dialog'].open){switchTab('model');return}
  if(state.tab!=='model'||e.defaultPrevented||e.target.matches('select,input,textarea')||ui['image-dialog'].open)return;
  if(e.altKey||e.ctrlKey||e.metaKey||e.isComposing||e.target.isContentEditable)return;
  if(state.phase==='ready'&&!state.sourceOpen&&!ui.sidebar.classList.contains('open')&&ui.studio.hidden&&!flags.stack){
   const action={Equal:'nearer',NumpadAdd:'nearer',Minus:'farther',NumpadSubtract:'farther',Digit0:'focus08',Numpad0:'focus08',KeyF:'fullscreen-button',KeyT:'walk'}[e.code];
   if(action){
    e.preventDefault();
    if(!e.repeat||action==='nearer'||action==='farther')$(action).click();
    return
   }
  }
  if(e.key==='Escape'){
   if(ui.sidebar.classList.contains('open'))return;
   if(!ui.studio.hidden)dismiss();
   else if(state.sourceOpen)$('source-close').click();
   else if(flags.cut)toggleCut(false);
   else if(flags.stack||loading)leaveStack();
   else if(tour>=0)goto(-1);
  }
  if(tour>=0&&!state.sourceOpen&&!ui.sidebar.classList.contains('open')){
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
    e.stopImmediatePropagation();e.preventDefault();goto(e.key==='ArrowLeft'?tour+1:Math.max(0,tour-1))
   }
  }
 },true);
 document.addEventListener('pointerdown',e=>{if(!e.target.closest('#studio,#studio-toggle')&&!ui.studio.hidden)dismiss()});
 return {menu,seam,slab,initialize,monitor,beforeView,beforeCamera,frame,onReady,sync,isShown,stopTour,reveal,dismiss,dispose,fitStack,get stacked(){return flags.stack},
  snapshot:()=>({...flags,groundcover09:coverStats(),rail09:rail.snapshot(),skin09:state.gltf?.scene.userData.skin09,core09:state.gltf?.scene.userData.core09,overhead09:state.gltf?.scene.userData.overhead09,details:[...extras.values()].map(d=>({id:d.id,loaded:!!d.root,visible:d.root?.visible,count:d.count,failed:d.failed})),corner:state.gltf?.scene.userData.corner08||false,room08:state.gltf?.scene.userData.room08||null,slab:state.gltf?.scene.userData.slab07||null,arrival:state.gltf?.scene.userData.arrival08||null,tour,playing,clip:lastClip,loading:!!loading,levels:floorList.map(f=>[f.m.id,f.root.position.y]),lights:lights.map(l=>l.visible?l.intensity:0)})};
}



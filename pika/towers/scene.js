import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

import {record} from './record.js';
const root=document.getElementById('viewport');
async function exterior(){
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),45000);
  try{
    const response=await fetch('./exterior.bin',{signal:controller.signal});
    if(!response.ok)throw Error('Exterior unavailable');
    const packed=await response.blob();
    if(packed.size!==record[2])throw Error('Incomplete transfer');
    const worker=new Worker('../../unpack.js?v=1201');
    try{
      return await new Promise((resolve,reject)=>{
        worker.onmessage=({data})=>data.error?reject(Error(data.error)):resolve(data.bytes);
        worker.onerror=()=>reject(Error('Decoder unavailable'));
        controller.signal.onabort=()=>reject(Error('Decoder timeout'));
        worker.postMessage({packed,record});
      });
    }finally{worker.terminate()}
  }finally{clearTimeout(timer)}
}
function fail(error){
  document.body.dataset.model='error';
  console.error(error);
}

const v=(x,y,z)=>new T.Vector3(x,z,-y); // model coordinates, Blender Z up
const clamp=T.MathUtils.clamp, northAngle=Math.atan2(.276,.961);
const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');

async function start(){
  const bytes=exterior();
  bytes.catch(()=>{});
  const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance',alpha:false});
  root.appendChild(renderer.domElement);
  renderer.domElement.setAttribute('aria-hidden','true');
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=.99;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;
  renderer.shadowMap.needsUpdate=true;
  renderer.domElement.addEventListener('webglcontextlost',event=>{event.preventDefault(); fail('Context lost');});
  const scene=new T.Scene();
  scene.background=new T.Color(0xcfdfe5);
  scene.fog=new T.Fog(0xcad9e0,245,550);
  const pmrem=new T.PMREMGenerator(renderer), room=new RoomEnvironment();
  const env=pmrem.fromScene(room,.033);
  scene.environment=env.texture;
  scene.environmentIntensity=.37;
  room.dispose();
  pmrem.dispose();
  const ambient=new T.HemisphereLight(0xf4faff,0xd6bc9b,.84);
  const sun=new T.DirectionalLight(0xffefda,2.42);
  sun.castShadow=true;
  sun.target.position.copy(v(7,-49,24));
  sun.position.copy(v(138,-167,196));
  const shadowRes=innerWidth<630?2048:Math.min(4096,renderer.capabilities.maxTextureSize);
  sun.shadow.mapSize.set(shadowRes,shadowRes);
  Object.assign(sun.shadow.camera,{left:-131,right:131,top:131,bottom:-131,near:.6,far:535});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias=-.000076;
  sun.shadow.normalBias=.035;
  scene.add(sun,sun.target,ambient);
  const atmosphere=new T.ShaderMaterial({
    uniforms:{horizon:{value:new T.Color(0xcad9e0)},topColor:{value:new T.Color(0x76acd0)}},
    vertexShader:'varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader:[
      'varying vec3 ray;uniform vec3 horizon;uniform vec3 topColor;',
      'void main(){float a=clamp(normalize(ray).y*1.8,0.,1.);',
      'gl_FragColor=vec4(mix(horizon,topColor,pow(a,.58)),1.);',
      '#include <colorspace_fragment>',
      '}'
    ].join('\n'),
    side:T.BackSide,depthWrite:false,toneMapped:false});
  const sky=new T.Mesh(new T.SphereGeometry(2300,32,20),atmosphere);
  sky.renderOrder=-1000;
  sky.frustumCulled=false;
  scene.add(sky);

  const camera3=new T.PerspectiveCamera(40,1,.15,3200);
  const camera2=new T.OrthographicCamera(-120,120,120,-120,.5,3200);
  camera3.position.copy(v(95,-230,112));
  camera2.position.set(0,350,.02);
  const orbit3=new OrbitControls(camera3,renderer.domElement),orbit2=new OrbitControls(camera2,renderer.domElement);
  Object.assign(orbit3,{enableDamping:false,minDistance:3.4,maxDistance:550,minPolarAngle:.019,
    maxPolarAngle:Math.PI*.76,rotateSpeed:.64,panSpeed:.83,zoomSpeed:1.0,screenSpacePanning:true});
  Object.assign(orbit2,{enabled:false,enableRotate:false,minZoom:.55,maxZoom:14,screenSpacePanning:true});
  orbit2.mouseButtons.LEFT=T.MOUSE.PAN;
  orbit2.touches.ONE=T.TOUCH.PAN;
  let cam=camera3,orbit=orbit3,view='pair',isReady=false,dirty=false,
      frame=0,flight=0,silent=false,aspect=1,entry=false,detail=false,soloFlag=true;
  function draw(){
    if(!isReady||!dirty)return;
    dirty=false;
    const d=cam.position.distanceTo(orbit.target);
    if(cam===camera3)cam.position.y=Math.max(cam.position.y,1.15-.00319774208*cam.position.x+.00811643749*cam.position.z);
    sky.position.copy(cam.position);
    scene.fog.near=d+84;
    scene.fog.far=d+454;
    renderer.render(scene,cam);
  }
  function invalidate(){
    dirty=true;
    if(!frame && isReady)frame=requestAnimationFrame(()=>{frame=0;draw();});
  }
  function stop(){if(flight)cancelAnimationFrame(flight);flight=0;}
  function onChange(){
    if(!silent)invalidate();
  }
  for(const c of [orbit2,orbit3]){
    c.addEventListener('start',stop);
    c.addEventListener('change',onChange);
  }
  const loader=new GLTFLoader();
  let project=await loader.parseAsync(await bytes,'');
  const design=project.scene;
  design.updateMatrixWorld(true);
  const groups={east:[],west:[]};
  const bounds={
    east:new T.Box3(v(16,.25,0),v(57,-44.55,124.97)),
    west:new T.Box3(v(-37.72,-28.75,0),v(-20.72,-105.3,96.88))
  };
  const sides=new Map(),batches=new Map(),compiled=new T.Group();
  const globals=new T.Vector3();
  let count=0;
  design.traverse(o=>{
    const id=/^East/i.test(o.name)?'east':/^West/i.test(o.name)?'west':sides.get(o.parent);
    if(id)sides.set(o,id);
    if(!o.isMesh)return;
    const materials=Array.isArray(o.material)?o.material:[o.material];
    if(!o.geometry.hasAttribute('normal')){
      // Shadow offsets use vertex normals, even when surfaces use face normals.
      o.geometry.computeVertexNormals();
      for(const m of materials){
        if(!m.flatShading){m.flatShading=true;m.needsUpdate=true;}
      }
    }
    // GLB plant and car nodes share primitive buffers. Group by material,
    // parcel and a coarse cell so distant clusters can still be culled.
    globals.setFromMatrixPosition(o.matrixWorld);
    const tile=[Math.floor((globals.x+90)/230),Math.floor((globals.z+35)/230)];
    const hash=[id||'city',o.geometry.uuid,...materials.map(m=>m.uuid),...tile].join('/');
    if(!batches.has(hash))batches.set(hash,{original:o,id,matrices:[]});
    batches.get(hash).matrices.push(o.matrixWorld.clone());
    count++;
  });
  let instanced=0;
  for(const {original,id,matrices} of batches.values()){
    const {geometry,material}=original;
    let mesh;
    if(matrices.length>1){
      mesh=new T.InstancedMesh(geometry,material,matrices.length);
      matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));
      mesh.instanceMatrix.needsUpdate=true;
      mesh.computeBoundingSphere();
      instanced+=matrices.length;
    }else{
      mesh=new T.Mesh(geometry,material);
      mesh.matrixAutoUpdate=false;
      mesh.matrix.copy(matrices[0]);
    }
    mesh.name=original.name;
    const materials=Array.isArray(material)?material:[material];
    mesh.castShadow=!materials.every(m=>m.transparent||m.opacity<.65);
    mesh.receiveShadow=true;
    if(id)groups[id].push(mesh);
    compiled.add(mesh);
  }
  root.dataset.primitives=String(count);
  root.dataset.instanced=String(instanced);
  root.dataset.batches=String(compiled.children.length);
  scene.add(compiled);
  renderer.shadowMap.needsUpdate=true;
  sides.clear();batches.clear();
  project=null;
  // The inspector reads aggregate counts only. No source paths or private metadata.
  root.dataset.east=String(groups.east.length);
  root.dataset.west=String(groups.west.length);

  function layers(){
    let changed=false;
    for(const key of ['east','west']){
      const show=!soloFlag || (view!=='east'&&view!=='west') || view===key;
      for(const o of groups[key]){if(o.visible!==show){o.visible=show;changed=true;}}
    }
    if(changed)renderer.shadowMap.needsUpdate=true;
    invalidate();
  }
  function corners(b){
    let p=[];
    for(const x of [b.min.x,b.max.x])
      for(const y of [b.min.y,b.max.y])
        for(const z of [b.min.z,b.max.z])p.push(new T.Vector3(x,y,z));
    return p;
  }
  function preset(id,reverse=false){
    if(id==='street'){
      return {at:v(-.62,17.94,1.88),focus:v(-.46,-39.2,14.61),fov:aspect<.86?76:58};
    }
    if(id==='plan'){
      const focus=v(21,-51,.1);
      return {at:focus.clone().add(new T.Vector3(0,355,.01)),focus,fov:40};
    }
    const pair=id==='pair';
    const boxes=pair?[bounds.east,bounds.west]:[bounds[id]];
    const points=boxes.flatMap(corners);
    if(pair)points.push(v(-40,-106,0),v(58,-1,0));
    if(id==='west')points.push(v(-37,-28,0),v(-19,-104,0));
    if(id==='east')points.push(v(13,-45,0),v(68,2,0));
    const all=new T.Box3().setFromPoints(points);
    const focus=all.getCenter(new T.Vector3());
    const pairDir=reverse?(aspect<.78?v(-8,178,70):v(-64,178,44)):aspect<.78?v(12,-178,74):v(95,-178,72);
    const dir=(pair?pairDir:id==='east'?v(-1,-.46,.32):v(1,.47,.33)).normalize();
    const right=new T.Vector3().crossVectors(new T.Vector3(0,1,0),dir).normalize();
    const up=new T.Vector3().crossVectors(dir,right);
    const fov=pair?40:36;
    const half=Math.tan(fov*Math.PI/360);
    // Keep the podium clear of the extra controls in the camera chooser.
    const compact=innerHeight<=530 && aspect>1;
    const top=compact?40:innerWidth<=710?75:69;
    const bottom=compact?125:innerWidth<=710?192:180;
    const margin=clamp((bottom-top)/innerHeight,0,.24);
    const maxV=viewPicker ? clamp(1-(top+bottom)/innerHeight,.39,.76) :
      innerHeight<520?.70:aspect<.8?.75:.79;
    const maxH=aspect<.8?.86:.90;
    function distance(){
      let result=1;
      for(const p of points){
        const delta=p.clone().sub(focus);
        result=Math.max(result,delta.dot(dir)+Math.max(
          Math.abs(delta.dot(right))/(half*aspect*maxH),
          Math.abs(delta.dot(up))/(half*maxV)));
      }
      return result;
    }
    // Re-centre perspective projections on the deck as well as the skyline.
    for(let i=0;i<4;i++){
      const d=distance(),us=[],vs=[];
      for(const p of points){
        const delta=p.clone().sub(focus),scale=d/(d-delta.dot(dir));
        us.push(delta.dot(right)*scale);
        vs.push(delta.dot(up)*scale);
      }
      focus.addScaledVector(right,(Math.min(...us)+Math.max(...us))*.5);
      focus.addScaledVector(up,(Math.min(...vs)+Math.max(...vs))*.5-d*half*(viewPicker?margin:.034));
    }
    return {at:focus.clone().addScaledVector(dir,distance()),focus,fov};
  }
  function pose(at,focus,fov){
    silent=true;
    orbit.target.copy(focus);
    cam.position.copy(at);
    if(cam===camera3){cam.fov=fov;cam.near=view==='street'?.055:.15;}
    cam.updateProjectionMatrix();
    orbit.update();
    silent=false;
    invalidate();
  }
  function fly(goal,motion){
    stop();
    if(!motion||reduced.matches||cam===camera2){
      pose(goal.at,goal.focus,goal.fov);return;
    }
    const initial=orbit.target.clone(),fov=cam.fov;
    const a=new T.Spherical().setFromVector3(cam.position.clone().sub(initial));
    const b=new T.Spherical().setFromVector3(goal.at.clone().sub(goal.focus));
    const angle=Math.atan2(Math.sin(b.theta-a.theta),Math.cos(b.theta-a.theta));
    const start=performance.now();
    function tick(now){
      const t=clamp((now-start)/770,0,1),s=t*t*(3-2*t);
      const focus=initial.clone().lerp(goal.focus,s);
      const spherical=new T.Spherical(T.MathUtils.lerp(a.radius,b.radius,s),
        T.MathUtils.lerp(a.phi,b.phi,s)-Math.min(.18,.055*Math.abs(angle))*Math.sin(Math.PI*s),a.theta+angle*s);
      pose(new T.Vector3().setFromSpherical(spherical).add(focus),focus,T.MathUtils.lerp(fov,goal.fov,s));
      flight=t<1?requestAnimationFrame(tick):0;
    }
    flight=requestAnimationFrame(tick);
  }

  let viewPicker=false;
  function setView(id,motion,picker=viewPicker){
    viewPicker=picker;
    entry=false;detail=false;
    const previous=view;
    view=id;
    layers();
    orbit3.enabled=view!=='plan';
    orbit2.enabled=view==='plan';
    orbit=view==='plan'?orbit2:orbit3;
    cam=orbit.object;
    cam.zoom=1;
    fly(preset(view),motion&&![previous,view].some(key=>key==='street'||key==='plan'));
  }
  function setDetail(enabled){
    if(!enabled){setView(view,false);return;}
    stop();detail=true;entry=false;
    if(view==='pair'){
      const p=preset('pair',true);pose(p.at,p.focus,p.fov);return;
    }
    const narrow=aspect<.85;
    if(view==='east')pose(v(3,-71,22),v(25.6,-33,11),narrow?70:49);
    else if(view==='west')pose(v(9,-19,27),v(-28,-55,10),narrow?71:47);
    else if(view==='street')pose(v(-14.94,-25.3,2.05),v(-25,-54,8.8),narrow?75:57);
  }
  function setEntry(enabled){
    detail=false;
    if(!enabled){setView(view,false);return;}
    stop();entry=true;
    const fov=aspect<.85?72:54;
    if(view==='west')pose(v(-9.27,-80.6,2.25),v(-20.7,-85,4.01),fov);
    else pose(v(34.6,7.76,1.65),v(38.4,-4.55,3.42),fov);
  }
  function resize(){
    const width=root.clientWidth,height=root.clientHeight;
    if(!width||!height)return;
    const old=aspect;
    aspect=width/height;
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,width<680?1.65:1.5,Math.sqrt(3800000/(width*height))));
    renderer.setSize(width,height);
    camera3.aspect=aspect;
    const h=Math.max(161,176/aspect);
    Object.assign(camera2,{left:-h*aspect*.5,right:h*aspect*.5,top:h*.5,bottom:-h*.5});
    camera2.updateProjectionMatrix();camera3.updateProjectionMatrix();
    if(isReady&&view!=='plan'&&Math.abs(Math.log(old/aspect))>.17){if(entry)setEntry(true);else if(detail)setDetail(true);else setView(view,false);}
    invalidate();
  }
  function zoom(factor){
    stop();
    if(cam===camera2){
      cam.zoom=clamp(cam.zoom/factor,orbit.minZoom,orbit.maxZoom);
      cam.updateProjectionMatrix();orbit.update();invalidate();
    }else{
      const offset=cam.position.clone().sub(orbit.target);
      const radius=clamp(offset.length()*factor,orbit.minDistance,orbit.maxDistance);
      cam.position.copy(orbit.target).add(offset.setLength(radius));
      cam.position.y=Math.max(cam.position.y,1.15-.00319774208*cam.position.x+.00811643749*cam.position.z);
      orbit.update();
    }
  }
  function turn(key){
    stop();
    const x=key==='ArrowRight'?1:key==='ArrowLeft'?-1:0;
    const y=key==='ArrowUp'?1:key==='ArrowDown'?-1:0;
    if(cam===camera2){
      const delta=new T.Vector3(x,0,-y).multiplyScalar(9/cam.zoom);
      orbit.target.add(delta);cam.position.add(delta);
    }else{
      const s=new T.Spherical().setFromVector3(cam.position.clone().sub(orbit.target));
      s.theta+=x*.11;s.phi=clamp(s.phi-y*.075,.035,Math.PI*.76);
      cam.position.setFromSpherical(s).add(orbit.target);
      cam.position.y=Math.max(cam.position.y,1.15-.00319774208*cam.position.x+.00811643749*cam.position.z);
    }
    orbit.update();invalidate();
  }
  function north(){
    const focus=orbit.target.clone();
    const s=new T.Spherical().setFromVector3(cam.position.clone().sub(focus));
    s.theta=northAngle;
    fly({focus,at:new T.Vector3().setFromSpherical(s).add(focus),fov:cam.fov},view!=='street');
  }
  function light(warm){
    sun.position.copy(warm?v(-155,-160,105):v(138,-167,196));
    sun.color.setHex(warm?0xffc486:0xffefda);
    sun.intensity=warm?2.95:2.42;
    ambient.intensity=warm?.68:.84;
    scene.environmentIntensity=warm?.32:.37;
    scene.fog.color.setHex(warm?0xf1ddc8:0xcad9e0);
    atmosphere.uniforms.horizon.value.copy(scene.fog.color);
    atmosphere.uniforms.topColor.value.setHex(warm?0x8eabbf:0x76acd0);
    renderer.shadowMap.needsUpdate=true;
    invalidate();
  }
  function shadows(enabled){
    sun.castShadow=enabled;
    renderer.shadowMap.needsUpdate=true;
    invalidate();
  }
  function solo(flag){soloFlag=flag;layers();}
  resize();
  new ResizeObserver(resize).observe(root);
  isReady=true;
  setView('pair',false);
  window.exterior={setView,setEntry,setDetail,light,zoom,north,turn,shadows,solo};
  document.body.dataset.model='ready';
  draw();
}
if(window===window.top)location.replace('../../tours/model.html?v=1501#pika');
else start().catch(fail);

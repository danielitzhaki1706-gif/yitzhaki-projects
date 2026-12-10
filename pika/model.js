import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
const $=id=>document.getElementById(id);
async function init(){
 const root=$('viewport'), renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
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
 const draw=()=>{if(!$('model').hidden)renderer.render(scene,camera)};
 function resize(){if(!root.clientWidth||!root.clientHeight)return;renderer.setSize(root.clientWidth,root.clientHeight);camera.aspect=root.clientWidth/root.clientHeight;camera.updateProjectionMatrix();draw()}
 resize();control.addEventListener('change',draw);let ready=false, current='overview';
 const study=(await new GLTFLoader().loadAsync('models/facade-study.glb')).scene;scene.add(study);
 const names={M01:'המסגרת המינרלית',M02:'זיגוג בגוון מעושן',M03:'פרופילים בגמר גרפיט',M04:'אטמים שקועים',M05:'פסי גמר בגוון שמפניה',M06:'ריצוף קרמי בהיר',M07:'זכוכית המעקה',M08:'תחתית המרפסת',M09:'טיח פנים',M10:'וילונות פשתן',M11:'מפזר אור קווי'};
 const materials=new Map(),counts=new Map();
 study.traverse(o=>{if(!o.isMesh)return;const ids=new Set();for(const mat of [].concat(o.material)){const id=mat.name.match(/^M\d\d/)?.[0];if(!names[id])continue;materials.set(mat,{id,visible:mat.visible});ids.add(id)}for(const id of ids)counts.set(id,(counts.get(id)||0)+1)});
 const chooser=$('material');for(const id of [...counts.keys()].sort())chooser.add(new Option(names[id],id));
 function showMaterial(id){
  chooser.value=id;for(const [mat,rec] of materials)mat.visible=rec.visible&&(!id||id===rec.id);
  $('all-materials').hidden=!id;$('material-note').textContent=id?names[id]+' · מיקום החומר בפרט. יתר החומרים מוסתרים עד להחזרת החזית השלמה.':'בחרו חומר כדי לראות היכן הוא מופיע בפרט החזית.';draw();
 }
 function choose(id){showMaterial(id);const u=new URL(location.href);if(id)u.searchParams.set('material',id);else u.searchParams.delete('material');history.replaceState(null,'',u)}
 chooser.onchange=()=>choose(chooser.value);
 $('all-materials').onclick=()=>choose('');
 if(counts.size){$('layers').hidden=false;const req=new URLSearchParams(location.search).get('material');if(counts.has(req))$('layers').open=true;showMaterial(counts.has(req)?req:'')}
 study.traverse(o=>{if(o.isMesh){o.receiveShadow=true;o.castShadow=!(o.material.transmission>0)}});
 const box=new T.Box3().setFromObject(study),center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3());
 const ground=new T.Mesh(new T.PlaneGeometry(280,280),new T.MeshStandardMaterial({color:0xc0cacf,roughness:.98}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;ground.position.y=box.min.y-.045;scene.add(ground);
 scene.fog=new T.FogExp2(0xe1eaee,.024);
 function view(key){
  current=key;const target=center.clone(),dir=new T.Vector3();let scale=1;
  if(key==='balcony'){target.set(1.9,1.15,.65);dir.set(.32,.12,1);scale=.43}
  else if(key==='front'){dir.set(.001,.07,1)}
  else{dir.set(.55,.32,1)}
  const distance=Math.max(Math.max(size.x,size.z)/(Math.min(camera.aspect,2)*2*Math.tan(T.MathUtils.degToRad(17))),size.y/(2*Math.tan(T.MathUtils.degToRad(17))))*(camera.aspect<.8?1.24:1.34)*scale;
  control.target.copy(target);camera.position.copy(target).addScaledVector(dir.normalize(),distance);control.update();draw();
  for(const b of document.querySelectorAll('[data-view]'))b.setAttribute('aria-pressed',String(b.dataset.view===key));
 }
 document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>view(b.dataset.view));$('fit').onclick=()=>view('overview');
 let portrait=camera.aspect<1;function adapt(){resize();if(!root.clientWidth)return;const next=camera.aspect<1;if(ready&&next!==portrait)view(current);portrait=next}
 new ResizeObserver(adapt).observe(root);window.addEventListener('resize',adapt);renderer.domElement.addEventListener('webglcontextlost',evt=>{evt.preventDefault();$('fallback').hidden=false});
 ready=true;view('overview');document.body.dataset.model='ready';$('status').hidden=true;
}
init().catch(error=>{console.error('Material study',error);$('status').hidden=true;$('fallback').hidden=false;document.body.dataset.model='unavailable'});

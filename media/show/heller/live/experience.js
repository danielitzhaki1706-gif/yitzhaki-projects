import * as THREE from 'three';

export const SCENES = [
 {id:'signature',label:'החזית',subtitle:'קווים, זכוכית ואור',direction:[1,.12,-1.38],targetY:21,look:null},
 {id:'entry',label:'הכניסה',subtitle:'דלת הכניסה והמבואה',location:[30.55,1.68,-17.85],target:[26.04,2.51,1.7]},
 {id:'terraces',label:'מאחור',subtitle:'החזית השנייה של המבנה',direction:[.82,.28,1.28],targetY:21,look:null},
 {id:'crown',label:'מעל הגג',subtitle:'המרחב שבין המבנה לשמיים',direction:[.72,1.1,-.95],targetY:21,look:null},
 {id:'context',label:'הסביבה',subtitle:'בית הלר וסביבתו הקרובה',direction:[1,1.1,-1.1],targetY:17,scale:1.65,look:null}
];

// Frame real model bounds; no scale, geometry or coordinate changes.
export function composeArchitecture(object,camera,preset) {
 if(preset.location)return {position:new THREE.Vector3(...preset.location),target:new THREE.Vector3(...preset.target)};
 const bounds=new THREE.Box3().setFromObject(object),target=bounds.getCenter(new THREE.Vector3());
 target.y=preset.targetY??target.y;
 const direction=new THREE.Vector3(...preset.direction).normalize();
 const right=new THREE.Vector3().crossVectors(new THREE.Vector3(0,1,0),direction).normalize();
 const up=new THREE.Vector3().crossVectors(direction,right).normalize();
 const tanV=Math.tan(THREE.MathUtils.degToRad(camera.fov*.5)),tanH=tanV*camera.aspect;
 let distance=0;
 for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z]){
  const p=new THREE.Vector3(x,y,z).sub(target),depth=p.dot(direction);
  distance=Math.max(distance,Math.abs(p.dot(right))/(tanH*.78)+depth,Math.abs(p.dot(up))/(tanV*.73)+depth);
 }
 distance*=preset.scale||(camera.aspect<.72?.80:.97);
 return {position:target.clone().addScaledVector(direction,distance),target};
}

// One 76-second, closed orbit. Radius and elevation are measured from the
// fitted camera for this aspect ratio. No elapsed time accumulates while hidden.
export const routeDuration=76;
export function orbitPose(home,progress){
 const s=Math.min(1,Math.max(0,progress)),p=home.position.clone().sub(home.target);
 if(s===0||s===1)return home.position.clone();
 const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
 const ramp=t=>t<.05?.5*t-.025/Math.PI*Math.sin(t*Math.PI/.05):t-.025;
 const travel=s<=.5?ramp(s)/.95:1-ramp(1-s)/.95;
 const angle=Math.atan2(p.x,p.z)+Math.PI*2*travel;
 const lift=smooth(s/.155)*smooth((1-s)/.145);
 const pitch=Math.atan2(p.y,Math.hypot(p.x,p.z))+lift*(.49+.124*Math.cos(4*Math.PI*s+.38));
 const length=p.length()*(1+lift*.148+.025*Math.sin(3*Math.PI*s)**2);
 return new THREE.Vector3(Math.sin(angle)*Math.cos(pitch),Math.sin(pitch),Math.cos(angle)*Math.cos(pitch))
  .multiplyScalar(length).add(home.target);
}

export function createCameraMotion(camera,controls,invalidate) {
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let transition=null,orbit=null,previous=0;
 function stop(){transition=null;orbit=null;controls.autoRotate=false;}
 // Stopping only the orbit keeps an in-flight move; finish() lands it instead of
 // leaving the camera between two views.
 function stopOrbit(){orbit=null;controls.autoRotate=false;}
 function finish(){if(transition){camera.position.copy(transition.to);controls.target.copy(transition.toTarget);controls.update();transition=null;invalidate();}stopOrbit();}
 function move(position,target,{duration=1450,immediate=false}={}){
  transition=null;
  if(immediate||reduced.matches){camera.position.copy(position);controls.target.copy(target);controls.update();invalidate();return;}
  transition={time:performance.now(),duration,from:camera.position.clone(),to:position.clone(),fromTarget:controls.target.clone(),toTarget:target.clone()};invalidate();
 }
 function tick(time){
  const dt=previous?Math.min(.05,(time-previous)/1000):0;previous=time;
  if(transition){const t=Math.min(1,(time-transition.time)/transition.duration),e=t*t*t*(t*(t*6-15)+10);camera.position.lerpVectors(transition.from,transition.to,e);controls.target.lerpVectors(transition.fromTarget,transition.toTarget,e);if(t===1)transition=null;invalidate();}
  if(orbit){
   orbit.elapsed=Math.min(routeDuration,orbit.elapsed+Math.max(0,dt));
   camera.position.copy(orbitPose(orbit.home,orbit.elapsed/routeDuration));
   controls.target.copy(orbit.home.target);invalidate();
   if(orbit.elapsed>=routeDuration){const done=orbit.done;stopOrbit();done();}
  }
 }
 function setOrbit(home,done){transition=null;orbit={home,done,elapsed:0};previous=0;invalidate();}
 return {move,tick,stop,stopOrbit,finish,setOrbit,get active(){return !!transition||!!orbit;},get orbit(){return !!orbit;},get elapsed(){return orbit?.elapsed??0;},get reduced(){return reduced.matches;}};
}

export function mountExperience({onScene,onLook,onPlay,onPanel}) {
 const host=document.getElementById('experience-dock');
 if(!host)return null;
 host.setAttribute('aria-label','מבטים ותאורה');
 host.innerHTML=`<div class="experience-scenes" role="group" aria-label="מבטי האדריכלות">${SCENES.map((s,i)=>`<button class="experience-scene" title="${s.label} · ${i+1}" data-scene="${s.id}" aria-pressed="${i===0}"><span class="scene-number" aria-hidden="true">${String(i+1).padStart(2,'0')}</span><span>${s.label}</span></button>`).join('')}</div><div class="experience-divider"></div><div class="experience-lighting" role="group" aria-label="אווירת התאורה"><button data-look="morning" aria-pressed="false">בוקר</button><button data-look="daylight" aria-pressed="false">יום</button><button data-look="golden" aria-pressed="true">זהב</button><button data-look="twilight" aria-pressed="false">ערב</button></div><button id="cinematic-play" aria-pressed="false"><span aria-hidden="true">▷</span><span>סיבוב אוטומטי</span></button>`;
 host.querySelectorAll('[data-scene]').forEach(b=>b.onclick=()=>onScene(SCENES.find(s=>s.id===b.dataset.scene)));
 host.querySelectorAll('[data-look]').forEach(b=>b.onclick=()=>onLook(b.dataset.look));
 const play=host.querySelector('#cinematic-play'),toggle=document.getElementById('explore-toggle');
 play.onclick=()=>onPlay();if(toggle)toggle.onclick=()=>onPanel();
 return {
  setScene(id){host.querySelectorAll('[data-scene]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.scene===id)));},
  setLook(look){host.querySelectorAll('[data-look]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.look===look)));document.body.dataset.look=look;},
  setPlaying(value,step=0){
   const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
   const label=step?'מבט '+step+' / 8':value?'עצירה':reduced?'סיבוב בשלבים':'סיבוב אוטומטי';
   play.setAttribute('aria-pressed',String(value));play.title=reduced?'לחיצה למבט הבא · חזרה לאחר שמונה תחנות':'צילום מסביב לבניין · לחיצה חוזרת מחזירה למבט ההתחלה';
   play.innerHTML='<span aria-hidden="true">'+(value&&!step?'Ⅱ':'▷')+'</span><span>'+label+'</span>';
  },
  setTab(tab){host.hidden=tab!=='building';if(toggle)toggle.hidden=tab!=='building';},
  setPanel(open){document.body.dataset.panel=open?'open':'closed';if(toggle){toggle.setAttribute('aria-expanded',String(open));const label=toggle.querySelector('span:first-child')||toggle;label.textContent=open?'סגירה':'מבטים';}},
 };
}

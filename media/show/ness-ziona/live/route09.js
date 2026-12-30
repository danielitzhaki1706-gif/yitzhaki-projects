import * as T from 'three';

// Fixed rail along the open portal. Distances are metres in project coordinates.
// The retained OrbitControls can pause the rail to explore any point.
function profile(t){
 const s=T.MathUtils.clamp(t,0,1),u=T.MathUtils.smootherstep(s,.65,1);
 const z=38.31-s*17.76;
 const x=16.28+1.46*T.MathUtils.smootherstep(s,.155,.635);
 // Blend the handrail-side stair trajectory into the surveyed sloping deck
 // without snapping the eye height on individual treads.
 const soft=x=>.5*(x+Math.sqrt(x*x+.018));
 const ascent=(soft(38.14-z)-soft(35.37-z))/2.77;
 const deck=(soft(35.53-z)-soft(24.68-z))/10.85;
 const y=.572+.905*ascent+.138*deck;
 const turn=T.MathUtils.smootherstep(s,0,.73);
 const aim=2.39-.71*turn+.082*u;
 return {eye:[x,y,z],target:[17.82-.16*u,aim,Math.max(17.81,z-7.15)],fov:56+6*turn+4*u}
}
// Integrate the three-dimensional eye path once. Uniform increments of the
// slider then represent distance along the steps, the curve and the deck.
const arc=new Float64Array(257);
let point=profile(0).eye;
for(let i=1;i<arc.length;i++){
 const eye=profile(i/256).eye;
 arc[i]=arc[i-1]+Math.hypot(...eye.map((x,k)=>x-point[k]));
 point=eye
}
export const span09=arc[256];
export function frameAt(t){
 const goal=T.MathUtils.clamp(t,0,1)*span09;
 let lo=0,hi=256;
 while(hi-lo>1){
  const mid=(lo+hi)>>1;
  if(arc[mid]<goal)lo=mid;else hi=mid
 }
 return profile((lo+(goal-arc[lo])/(arc[hi]-arc[lo]))/256)
}
export function rail09({ui,active,state,requestRender,pause,done}){
 let value=0,running=false,fr=0,tick=0,on=false,direction=0;
 const slider=ui['path09'];
 function place(next){
  const {camera,controls}=active();
  if(!camera?.isPerspectiveCamera||state.phase!=='ready'||state.selectedId!=='entrance')return;
  const t=value=T.MathUtils.clamp(next,0,1);
  const {eye,target,fov}=frameAt(t);
  slider.value=String(Math.round(t*1000));
  slider.setAttribute('aria-valuetext',(t*span09).toFixed(1)+' מטר');
  const label=t<.22?'עלייה לרחבה':t<.72?'רחבת הכניסה':t<.80?'מעבר הסף':'אטריום וקבלה';
  if(ui.walktitle.textContent!==label)ui.walktitle.textContent=label;
  ui.walkinfo.textContent=(span09*t).toFixed(1)+' / '+span09.toFixed(1)+' מ׳';
  state.cameraInteracted=true;state.cameraFit='travel';state.cameraLevel=false;state.shift=0;
  camera.clearViewOffset();camera.near=.065;camera.fov=Math.min(82,fov+(camera.aspect<1?17:0));
  camera.position.fromArray(eye);controls.target.fromArray(target);
  camera.lookAt(controls.target);camera.updateProjectionMatrix();controls.update();requestRender()
 }
 function stop(){running=false;direction=0;tick=0;cancelAnimationFrame(fr)}
 function advance(now){
  if(!running||!on||state.phase!=='ready'||state.tab!=='model'||state.selectedId!=='entrance'||document.hidden){stop();return}
  const dt=tick?Math.min(now-tick,74):0;tick=now;
  const speed=1.35*(.49+.51*Math.min(1,.18+Math.sqrt(Math.min(value,1-value)*14)));
  place(value+dt*.001*direction*speed/span09);
  if(direction>0?value>=1:value<=0){stop();done();return}
  fr=requestAnimationFrame(advance)
 }
 function play(){
  if(!on)return;
  stop();if(value>=1)place(0);
  running=true;direction=1;fr=requestAnimationFrame(advance)
 }
 function choose(next){
  stop();on=next;ui['progress09'].hidden=!on;
  if(next)place(0)
 }
 function seek(value){if(on){pause();place(value)}}
 slider.addEventListener('input',()=>seek(+slider.value/1000));
 ui.minus09.addEventListener('click',()=>seek(value-.8/span09));
 ui.plus09.addEventListener('click',()=>seek(value+.8/span09));
 document.addEventListener('keydown',e=>{
  if(!on||state.tab!=='model'||state.phase!=='ready'||state.sourceOpen||ui.sidebar.classList.contains('open')||!ui.studio.hidden||e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||e.target?.matches('input,select,textarea'))return;
  const sign=['KeyW','ArrowUp'].includes(e.code)?1:['KeyS','ArrowDown'].includes(e.code)?-1:0;
  if(!sign)return;
  e.preventDefault();e.stopImmediatePropagation();seek(value+sign*(e.repeat?.116:.44)/span09)
 },true);
 return {choose,play,stop,get active(){return on},snapshot:()=>({active:on,running,value,metres:value*span09})}
}
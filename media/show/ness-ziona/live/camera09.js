import {SHOTS} from './views09.js';
import * as THREE from 'three';

export const requestedShot=()=>{
 const value=new URL(location.href).searchParams.get('shot');
 return Object.hasOwn(SHOTS,value)?SHOTS[value]:null
};
export function activeShot(state){
 const key=state.cameraPresetId?.slice(5);
 return state.cameraPresetId?.startsWith('shot-')&&Object.hasOwn(SHOTS,key)&&SHOTS[key].view===state.selectedId?SHOTS[key]:null
}
export function registerShot(state,spec){
 if(!spec)return;
 const view=state.project.views.find(v=>v.id===spec.view);
 const items=view.cameraPresets.filter(c=>!c.shot);
 view.cameraPresets=[spec,...items];
 state.light=spec.look;
 state.returnTo=spec.shot;
}
// Exact anamorphism-free sensor window. Portrait screens can show additional ground
// and sky. Only the side margins are cropped to avoid an uncontrolled wide angle.
export function fitFilm(camera,spec,w,h,fullscreen){
 const narrow=w<h*.97,short=h<540;
 const full=['street','hero','rise','sky','daylight','golden','dusk'].includes(spec.shot);
 const top=fullscreen?48:(short?92:(w<1150?148:136)),bottom=short?55:78;
 let width=Math.min(w*1.015,(h-bottom-top)*1.6*1.086);
 if(short)width=Math.max(width,Math.min(w,h*1.39));
 if(narrow)width=Math.max(width,Math.min(h*1.07,w*(full?1.28:1.53)));
 width=Math.max(width,h/(2*spec.film*Math.tan(THREE.MathUtils.degToRad(50))));
 width=Math.max(width,1);
 const height=width/1.60;
 const x=(w-width)/2;
 const offset=(top-bottom)*.49;
 const y=(h-height)/2+offset;
 const shift=-spec.sy*width-offset;
 camera.fov=THREE.MathUtils.radToDeg(2*Math.atan(h/(2*width*spec.film)));
 camera.setViewOffset(w,h,spec.sx*width,shift,w,h);
 camera.updateProjectionMatrix();
 return {x,y,width,height,shift:shift/h,shot:spec.shot}
}
export function photoBridge({ui,state,applyCamera,selectView,close}){
 const button=ui['still09'],img=ui['overlay09'],box=ui['image09'],link=ui['return09'],menu=ui['camera09'];
 let request=0;
 for(const s of Object.values(SHOTS)){
  const opt=document.createElement('option');opt.value=s.shot;opt.textContent=s.label;menu.append(opt)
 }
 menu.addEventListener('change',()=>{
  const spec=SHOTS[menu.value];if(!spec)return;
  close();registerShot(state,spec);selectView(spec.view,'push',spec.id)
 });
 function clear(){
  request++;img.hidden=true;box.hidden=true;
  button.setAttribute('aria-pressed','false');button.textContent='הצגת ההדמיה';
  ui['still-note'].textContent=''
 }
 function sync(){
  const current=activeShot(state);
  const target=state.returnTo||current?.shot;


  menu.value=current?.shot||'';
  button.hidden=!current;

  if(!current||state.topView)clear();
  if(!img.hidden&&state.framing?.shot)place();
 }
 function place(){
  const f=state.framing;
  if(!f?.shot)return;
  Object.assign(img.style,{left:f.x+'px',top:f.y+'px',width:f.width+'px',height:f.height+'px'})
 }
 async function show(){
  if(!img.hidden){clear();return}
  const s=activeShot(state);
  if(!s)return;
  state.light=s.look;applyCamera(state.view);
  const id=++request;
  img.alt='הדמיית סטודיו • '+s.label;
  button.textContent='טעינה…';
  try{
   img.src='../media/final-'+s.shot+'.webp';await img.decode();
   if(id!==request||s!==activeShot(state)||state.cameraInteracted||state.topView)return;
   if(!img.naturalWidth)throw Error('No pixels');
   place();img.hidden=false;box.hidden=false;
   button.setAttribute('aria-pressed','true');button.textContent='חזרה למודל';
   ui['still-note'].textContent=s.label+' · רינדור'
  }catch(e){
   if(id===request){
    clear();button.textContent='התמונה לא נטענה';setTimeout(()=>{if(img.hidden)button.textContent='הצגת ההדמיה'},2500)
   }
  }
 }
 button.addEventListener('click',show);
 document.addEventListener('pointerdown',e=>{if(e.target.closest('#still09'))return;clear()},true);
 document.addEventListener('wheel',clear,{capture:true,passive:true});
 document.addEventListener('keydown',e=>{if(e.target!==button||e.code==='Escape')clear()},true);
 return {sync,clear,place}
}
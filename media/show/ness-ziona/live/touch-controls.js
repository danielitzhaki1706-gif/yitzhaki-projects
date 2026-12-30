// The desktop buttons remain the single source of truth. On narrow screens their
// whole groups open as grids, so no choice depends on dragging a clipped strip.
export function bindTouchControls(ui,state,pause) {
 const compact=matchMedia('(max-width:1149px)');
 const names=['choose-view','choose-light','choose-options'];
 const trigger=Object.fromEntries(names.map(id=>[id,ui[id]]));
 const tray=id=>ui[trigger[id].getAttribute('aria-controls')];
 const cameras=()=>Array.from(ui['camera-presets'].querySelectorAll('button'));
 let opened=null;
 function close(focus=false){
  const b=trigger[opened];
  if(!b)return;
  b.setAttribute('aria-expanded','false');
  tray(opened).classList.remove('choices-open');
  opened=null;
  if(focus)b.focus({preventScroll:true})
 }
 function show(id,keyboard){
  if(opened===id){close(true);return}
  close();pause();
  opened=id;trigger[id].setAttribute('aria-expanded','true');
  const box=tray(id);
  box.classList.add('choices-open');
  box.scrollTop=0;
  if(keyboard)(box.querySelector('[aria-pressed=true]:not(:disabled)')||box.querySelector('button:not(:disabled)'))?.focus()
 }
 function sync(){
  if(!compact.matches)return;
  const all=cameras(),idx=all.findIndex(b=>b.dataset.cameraPreset===state.cameraPresetId),c=all[idx];
  const name=state.topView?'מבט על':c?.textContent||'בחירת מבט';
  ui['current-camera'].textContent=name;
  ui['camera-meter'].textContent=idx>=0&&!state.topView?(idx+1)+' / '+all.length:'';
  ui['camera-meter'].hidden=all.length<2||state.topView;
  trigger['choose-view'].setAttribute('aria-label','בחירת מבט. מוצג כעת '+name);
  for(const key of ['view-next','view-previous'])ui[key].hidden=all.length<2;
  trigger['choose-view'].disabled=!all.length;
  const light=ui['light-choices'].querySelector('[aria-pressed=true]')?.textContent||'תאורה';
  ui['light-title'].textContent=light;
  trigger['choose-light'].setAttribute('aria-label','בחירת תאורה. מוצג כעת '+light)
 }
 const change=(step)=>{
  close();
  const all=cameras();
  if(!all.length)return;
  const index=all.findIndex(b=>b.dataset.cameraPreset===state.cameraPresetId);
  all[(index+step+all.length)%all.length]?.click()
 };
 ui['view-next'].addEventListener('click',()=>change(1));
 ui['view-previous'].addEventListener('click',()=>change(-1));
 for(const id of names){
  trigger[id].addEventListener('click',event=>show(id,event.detail===0));
  tray(id).addEventListener('click',event=>{
   if(opened===id&&event.target.closest('button')){close(true);sync()}
  })
 }
 const clickAway=event=>{
  if(opened&&!tray(opened).contains(event.target)&&!trigger[opened].contains(event.target))close()
 };
 document.addEventListener('pointerdown',clickAway,true);
 document.addEventListener('focusin',clickAway,true);
 document.addEventListener('keydown',event=>{
  if(!opened)return;
  if(event.key==='Escape'){
   event.preventDefault();event.stopImmediatePropagation();close(true);return
  }
  if(event.altKey||event.ctrlKey||event.metaKey||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(event.key))return;
  const list=[...tray(opened).querySelectorAll('button:not(:disabled)')];
  if(!list.length)return;
  const columns=getComputedStyle(tray(opened)).gridTemplateColumns.split(' ').length;
  const idx=Math.max(0,list.indexOf(document.activeElement));
  const delta={ArrowLeft:1,ArrowRight:-1,ArrowDown:columns,ArrowUp:-columns}[event.key];
  const next=event.key==='Home'?0:event.key==='End'?list.length-1:(idx+delta+list.length)%list.length;
  event.preventDefault();event.stopImmediatePropagation();list[next].focus()
 },true);
 compact.addEventListener('change',()=>{close();sync()});
 return {close,sync}
}

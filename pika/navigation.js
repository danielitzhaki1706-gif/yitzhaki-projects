const el = id => document.getElementById(id);
for (const button of document.querySelectorAll('button[aria-label]')) {
  button.title = button.getAttribute('aria-label');
}

function options(open) {
  el('options').hidden = !open;
  el('settings').setAttribute('aria-expanded', String(open));
  if (open) el('dismiss').focus();
}
el('settings').onclick = () => options(el('options').hidden);
el('dismiss').onclick = () => {
  options(false);
  el('settings').focus();
};
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !el('options').hidden) el('dismiss').click();
});
document.addEventListener('pointerdown', event => {
  if (!event.target.closest('#options, #settings')) options(false);
});
el('about').onclick = () => {
  options(false);
  el('info').showModal();
};
el('close-info').onclick = () => el('info').close();
el('retry').onclick = () => {
  const target=new URL(location.href);
  target.searchParams.set('view','3d');
  location.replace(target);
};

function unavailable() {
  options(false);
  for (const id of ['loading', 'viewport', 'bottom', 'settings', 'fit']) el(id).hidden = true;
  el('preview').hidden = false;
  el('fallback').hidden = false;
  document.body.dataset.model = 'unavailable';
}

// The opening photograph is rendered from the active camera above the same GLB.
const url=new URL(location.href);
const preview=el('preview'), chooser=el('material');
const resume=url.searchParams.get('view')==='3d';
if (url.searchParams.has('view')) {
  url.searchParams.delete('view');
  history.replaceState(null,'',url);
}
const selection=url.searchParams.get('material');
if([...chooser.options].some(option=>option.value===selection))chooser.value=selection;
let pending,started=false,origin;
function load(){
  if(!pending){
    pending=fetch('models/facade-study.glb',{priority:started?'auto':'low'}).then(response=>{
      if(!response.ok)throw Error('Model request '+response.status);
      return response.arrayBuffer();
    });
    pending.catch(()=>{pending=null});
  }
  return pending;
}
async function activate(key,fromChooser=false){
  if(started)return;
  started=true;
  const viewport=el('viewport');
  document.body.dataset.model='loading';
  el('loading').hidden=false;
  viewport.hidden=false;
  chooser.disabled=el('start').disabled=true;
  try {
    const [module,bytes]=await Promise.all([import('./model.js?v=1201'),load()]);
    pending=null;
    await module.init(unavailable,bytes);
    if(!el('fallback').hidden)return;
    preview.hidden=el('loading').hidden=el('start').hidden=true;
    chooser.disabled=el('settings').hidden=el('fit').hidden=false;
    document.body.dataset.model='ready';
    if(key)viewport.dispatchEvent(new KeyboardEvent('keydown',{key}));
    if(document.activeElement===document.body&&!el('info').open)(fromChooser?chooser:viewport).focus({preventScroll:true});
  } catch(error) {
    console.warn('Material study',error);
    unavailable();
  }
}
el('start').onclick=()=>activate();
chooser.onchange=()=>activate(null,true);
document.addEventListener('keydown',event=>{
  if(started||event.target!==document.body||event.ctrlKey||event.altKey||event.metaKey)return;
  if(['ArrowRight','ArrowLeft','ArrowUp','ArrowDown','+','=','-','Home','Enter',' '].includes(event.key)){
    event.preventDefault();
    activate(event.key);
  }
});
preview.onclick=()=>activate();
preview.onwheel=event=>{if(!event.ctrlKey&&Math.abs(event.deltaY)>2)activate(event.deltaY>0?'-':'+')};
preview.onpointerdown=event=>{if(event.isPrimary&&event.button===0)origin=event.clientX};
preview.onpointermove=event=>{
  if(origin!==undefined&&event.isPrimary&&Math.abs(event.clientX-origin)>12){
    activate(event.clientX>origin?'ArrowRight':'ArrowLeft');origin=undefined;
  }
};
for(const type of ['pointerup','pointercancel'])document.addEventListener(type,()=>{origin=undefined});
document.body.dataset.model='preview';
el('bottom').hidden=false;
if(resume||chooser.value)activate();
else window.addEventListener('load',()=>{
  if(!started&&!navigator.connection?.saveData&&!/(^|-)2g$/.test(navigator.connection?.effectiveType||''))load();
},{once:true});

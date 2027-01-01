(() => {
'use strict';
const $=id=>document.getElementById(id);
const id=location.hash.slice(1);
if(!Object.hasOwn(window.collection,id)){location.replace('../index.html');return}
const project=window.collection[id];
const modes=[...document.querySelectorAll('[data-mode]')];
const icons={
  grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  x:'M6 6l12 12M6 18 18 6',full:'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
  small:'M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5',
  tune:'M3 7h4m4 0h10M3 17h10m4 0h4M7 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0M13 17a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  reset:'M3 11a9 9 0 1 1 2 7M3 5v6h6',
  layers:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  building:'M2 21h20M4 21V6l11-4v19M15 9l5 2v10M8 9v2m3-3v2m-3 5v2m3-3v2',
  walk:'M12 22s7.5-7.1 7.5-12.5a7.5 7.5 0 0 0-15 0C4.5 15 12 22 12 22Zm3-13a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  photos:'M3 4h18v16H3zM3 16l6-6 5 5 3-3 4 4M16.5 8.5a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
  right:'M9 5l7 7-7 7',left:'M15 5l-7 7 7 7',plus:'M12 4v16M4 12h16',minus:'M4 12h16',
  play:'M6 3v18l14-9z',pause:'M6 4h4v16H6zM14 4h4v16h-4z'
};
function icon(key){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
  svg.innerHTML='<path d="'+icons[key]+'"/>';return svg;
}
function label(node,title){
  node.title=title;node.setAttribute('aria-label',title);
}
document.querySelectorAll('[data-i]').forEach(n=>{
  n.prepend(icon(n.dataset.i));if(n.ariaLabel)n.title=n.ariaLabel;
});
$('title').textContent=project.name;
$('place').textContent=project.place;
document.title=project.name+' · פרויקטי יצחקי';
$('home').href='../index.html#'+id;
const gallery=$('gallery'),stage=$('stage');
// Only the opening wait uses the first frame. A floor or tour change never shows the exterior.
const opening=$('loading');
const still=suffix=>'url("'+new URL('../openings/'+id+suffix+'.webp',location.href).href+'")';
opening.style.setProperty('--wide',still(''));
opening.style.setProperty('--portrait',still('-portrait'));
opening.classList.add('opening');
$('credit').hidden=['gavim','rail'].includes(id);
let reader, state={}, frame, alarm, timer, tick, queued, generation=0;
let failed=false, start=performance.now(),restoreFocus='';
function rememberFocus(){
  const el=document.activeElement;
  if(el?.dataset?.control && $('actions').contains(el))restoreFocus=el.dataset.control;
  else if(el?.dataset?.mode)restoreFocus='mode';
}
function resumeFocus(){
  if(!restoreFocus)return;
  if(document.activeElement===document.body&&!gallery.open){
    const dest=[...$('actions').querySelectorAll('[data-control]')].find(n=>n.dataset.control===restoreFocus);
    (dest||modes.find(b=>b.dataset.mode===state.mode))?.focus({preventScroll:true});
  }
  restoreFocus='';
}
const cleanup=[];
function notice(msg){
  clearTimeout(timer);$('notice').textContent=msg;$('notice').hidden=!msg;
  if(msg)timer=setTimeout(()=>notice(''),3600);
}
function tools(open,focus=false){
  $('options').hidden=!open;
  $('settings').setAttribute('aria-expanded',String(open));
  if(open)$('dismiss').focus({preventScroll:true});
  else if(focus)$('settings').focus({preventScroll:true});
}
function loading(busy){
  if(busy===!$('loading').hidden && !failed)return;
  $('loading').hidden=!busy;
  stage.setAttribute('aria-busy',String(busy));stage.inert=busy;
  if(!busy){opening.classList.remove('opening');clearTimeout(alarm);$('retry').hidden=true}
}
function busy(){
  rememberFocus();
  loading(true);
  $('actions').hidden=true;
  modes.forEach(b=>b.disabled=true);
  $('settings').disabled=$('reset').disabled=true;
  document.body.dataset.ready='loading';
  $('status').textContent=opening.classList.contains('opening')?'טוענים את התצוגה בתלת־ממד':'טעינת התצוגה';
  $('retry').hidden=true;
  document.querySelector('.progress').hidden=false;
  clearTimeout(alarm);
  alarm=setTimeout(()=>{
    $('status').textContent='עדיין טוענים. בינתיים אפשר לפתוח את ההדמיות.';
    $('retry').hidden=false;
  },25000);
}
function failure(){
  if(failed)return;
  failed=true;loading(true);clearTimeout(alarm);tools(false);
  $('actions').hidden=true;$('settings').disabled=$('reset').disabled=true;
  modes.forEach(b=>b.disabled=true);
  document.querySelector('.progress').hidden=true;
  $('status').textContent='התלת־ממד לא נטען. אפשר לפתוח את ההדמיות או לנסות שוב.';
  $('retry').hidden=false;
  document.body.dataset.ready='error';
}
// Keep form elements mounted while their live values change, including during touch selection.
function fill(root,items=[]){
  root.hidden=!items.length;
  const key=JSON.stringify(items.map(x=>[x.id,x.label,x.icon,x.options]));
  if(root.layout!==key){
    const focus=root.contains(document.activeElement)&&document.activeElement.dataset.control;
    const elements=items.map(x=>{
      const element=document.createElement(x.options?'select':'button');
      element.dataset.control=x.id;
      if(x.options){
        const wrap=document.createElement('label');
        const title=document.createElement('span');title.textContent=x.label;wrap.append(title,element);
        for(const o of x.options){
          const choice=new Option(o.label,o.value);choice.disabled=!!o.disabled;element.add(choice);
        }
        element.onchange=()=>{element.perform(element.value);refresh()};
        return wrap;
      }
      element.textContent=x.label;
      if(x.icon)element.prepend(icon(x.icon));
      element.onclick=()=>{element.perform();refresh()};
      return element;
    });
    root.replaceChildren(...elements);root.layout=key;
    if(focus)[...root.querySelectorAll('[data-control]')].find(n=>n.dataset.control===focus)?.focus({preventScroll:true});
  }
  root.querySelectorAll('[data-control]').forEach((el,i)=>{
    const x=items[i];el.perform=x.run;el.disabled=!!x.disabled;
    if(x.options&&el.value!==String(x.value))el.value=x.value;
    if(x.active!==undefined)el.setAttribute('aria-pressed',String(x.active));
    else el.removeAttribute('aria-pressed');
  });
}
function refresh(){
  if(!queued)queued=requestAnimationFrame(render);
}
function render(){
  queued=0;
  if(!reader||failed)return;
  let next;
  try{next=reader()}catch(err){console.error(err);failure();return}
  if(next.error){failure();return}
  state=next;
  const ready=!!next.ready;
  if(!ready && $('loading').hidden)busy();
  document.body.dataset.mode=next.mode||'building';
  document.body.dataset.ready=ready?'yes':'loading';
  modes.forEach(b=>{
    b.disabled=!ready;
    b.setAttribute('aria-pressed',String(b.dataset.mode===next.mode));
  });
  $('settings').disabled=!ready;$('reset').disabled=!ready||!next.reset;
  if(!ready)return;
  const announcement=[modes.find(b=>b.dataset.mode===next.mode)?.textContent,
    ...(next.controls||[]).map(x=>x.options?.find(o=>String(o.value)===String(x.value))?.label)].filter(Boolean).join(', ');
  if($('selection').textContent!==announcement)$('selection').textContent=announcement;
  if(!$('loading').hidden){
    loading(false);
    if(!document.body.dataset.loadMs)document.body.dataset.loadMs=Math.round(performance.now()-start);
  }
  $('credit').hidden=!next.credit;
  fill($('actions'),next.controls);
  fill($('custom'),next.tools);
  resumeFocus();
  $('camera').hidden=!next.canvas&&!next.move;
  $('help').textContent=next.hint||'גררו לסיבוב. לקירוב ולהרחקה השתמשו בגלגלת או בצביטה.';
  if(next.mode!=='building' && wantReturn===null)wantReturn='building';
}
let wantReturn=null;
function select(mode,back=false){
  tools(false);
  if(failed||!state.select)return;
  if(mode===state.mode){state.reset?.();refresh();return}
  if(mode==='building')wantReturn=null;
  else if(!back)wantReturn=state.mode;
  state.pause?.();state.select(mode);refresh();
}
function escape(){
  if(!$('options').hidden){tools(false,true);return}
  if(state.mode&&state.mode!=='building'){
    const back=wantReturn&&wantReturn!==state.mode?wantReturn:'building';
    wantReturn=null;select(back,true);
    modes.find(b=>b.dataset.mode===back)?.focus();
  }
}
modes.forEach(b=>b.onclick=()=>select(b.dataset.mode));
$('settings').onclick=()=>tools($('options').hidden);
$('dismiss').onclick=()=>tools(false,true);
$('reset').onclick=()=>{state.reset?.();tools(false);refresh()};
$('screen').hidden=!document.fullscreenEnabled;
$('screen').onclick=async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
  catch{notice('מסך מלא אינו זמין בדפדפן הזה')}
};
document.addEventListener('fullscreenchange',()=>{
  const full=!!document.fullscreenElement;
  label($('screen'),full?'יציאה ממסך מלא':'מסך מלא');
  $('screen').replaceChildren(icon(full?'small':'full'));
});
function move(dir){
  if(state.move)return state.move(dir);
  const c=state.canvas;
  if(!c)return;
  const w=c.ownerDocument.defaultView,r=c.getBoundingClientRect();
  const point={clientX:r.x+r.width/2,clientY:r.y+r.height/2,bubbles:true,cancelable:true};
  if(dir==='plus'||dir==='minus'){
    c.dispatchEvent(new w.WheelEvent('wheel',{...point,deltaY:dir==='plus'?-240:240}));return;
  }
  const step=dir==='right'?1:-1;
  for(const [type,distance] of [['pointerdown',0],['pointermove',step*45],['pointerup',step*45]]){
    c.dispatchEvent(new w.PointerEvent(type,{...point,clientX:point.clientX+distance,buttons:type==='pointerup'?0:1,pointerType:'mouse',pointerId:1,isPrimary:true}));
  }
}
document.querySelectorAll('[data-move]').forEach(b=>b.onclick=()=>move(b.dataset.move));
function key(e){
  if(gallery.open){
    if(e.target.tagName!=='VIDEO'&&['ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault();show(index+(e.key==='ArrowLeft'?1:-1));
    }
    return;
  }
  if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();escape();return}
  if(e.altKey||e.ctrlKey||e.metaKey||e.target.matches('select,input,textarea'))return;
  if(e.code==='Space'&&state.mode==='walk'&&!e.target.closest('button,a,select,input,video,textarea')){
    const play=state.controls?.find(x=>x.icon==='play'||x.icon==='pause');
    if(play&&!play.disabled){e.preventDefault();e.stopImmediatePropagation();play.run();refresh();return}
  }
  if(e.code==='KeyF'&&!$('screen').hidden){e.preventDefault();e.stopImmediatePropagation();$('screen').click()}
}
document.addEventListener('keydown',key,true);
document.addEventListener('pointerdown',e=>{
  if(!e.target.closest('#options,#settings'))tools(false);
},true);
let index=0;
let swipe;
$('media').addEventListener('pointerdown',e=>{
  if(e.target.tagName!=='IMG'||!e.isPrimary){swipe=null;return}
  e.target.setPointerCapture(e.pointerId);
  swipe=[e.clientX,e.clientY];
});
$('media').addEventListener('pointerup',e=>{
  if(!swipe)return;
  const dx=e.clientX-swipe[0],dy=e.clientY-swipe[1];
  swipe=null;
  if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.3)show(index+(dx>0?1:-1));
});
$('media').addEventListener('pointercancel',()=>{swipe=null});
function show(i){
  const list=project.media;
  index=(i+list.length)%list.length;
  const m=list[index],video=m.type==='video';
  const el=document.createElement(video?'video':'img');
  $('media').querySelector('video')?.pause();
  $('media').replaceChildren(el);
  $('film').hidden=!list.some(x=>x.type==='video');
  $('film').replaceChildren(icon(video?'photos':'play'),document.createTextNode(video?'תמונות':'סרט'));
  $('film').onclick=()=>show(video?0:list.findIndex(x=>x.type==='video'));
  $('caption').textContent=m.title;
  $('count').textContent=(index+1)+' מתוך '+list.length;
  if(video){el.controls=true;el.playsInline=true;el.preload='metadata';el.poster='../media/'+m.poster;label(el,m.title)}
  else {el.alt=m.caption||m.title;el.draggable=false}
  el.onerror=()=>{if(el.isConnected)$('media').textContent='הקובץ לא נטען. אפשר לדפדף להדמיה הבאה.'};
  el.src='../media/'+m.src;
}
$('photos').onclick=()=>{
  tools(false);state.pause?.();show(index);gallery.showModal();
  history.pushState({gallery:true},'',location.href);
};
$('prev').onclick=()=>show(index-1);$('next').onclick=()=>show(index+1);
$('close').onclick=()=>gallery.close();
gallery.onclose=()=>{
  $('media').querySelector('video')?.pause();$('media').replaceChildren();
  if(history.state?.gallery)history.back();
  $('photos').focus();
};
addEventListener('popstate',()=>{if(gallery.open&&!history.state?.gallery)gallery.close()});
addEventListener('hashchange',()=>{if(location.hash.slice(1)!==id)location.reload()});
function disconnect(){
  clearInterval(tick);reader=null;state={};
  while(cleanup.length)cleanup.pop()();
}
function connect(){
  const doc=frame.contentDocument;
  if(!doc?.body||!doc.querySelector('script')||/Page not found|Error response/i.test(doc.title)){failure();return}
  disconnect();
  const win=doc.defaultView;
  const listen=(obj,type,fn,capture=false)=>{
    obj.addEventListener(type,fn,capture);
    cleanup.push(()=>obj.removeEventListener(type,fn,capture));
  };
  const css=(source,target=doc)=>{
    const sheet=new target.defaultView.CSSStyleSheet();sheet.replaceSync(source);
    target.adoptedStyleSheets=[...target.adoptedStyleSheets,sheet];
  };
  const by=id=>doc.getElementById(id);
  const click=id=>by(id)?.click();
  const pressed=n=>n?.getAttribute('aria-pressed')==='true';
  const option=(value,label)=>({value,label});
  const field=(id,label,format=o=>o.textContent.trim())=>{
    const node=by(id);
    return {id,label,options:[...node.options].map(o=>({...option(o.value,format(o)),disabled:o.disabled})),
      value:node.value,disabled:node.disabled,run:v=>{
        node.value=v;node.dispatchEvent(new win.Event('change',{bubbles:true}));
      }};
  };
  win.history.pushState=(...args)=>win.history.replaceState(...args);
  listen(win,'pagehide',e=>{if(!e.persisted){disconnect();busy()}},{once:true});
  listen(win,'keydown',key,true);
  listen(win,'pointerdown',e=>{if(e.isTrusted)tools(false)},true);
  listen(win,'webglcontextlost',failure,true);
  const api={id,frame,win,doc,by,click,pressed,option,field,css,listen,notice,refresh,close:escape,
    hideTools:()=>tools(false),onCleanup:f=>cleanup.push(f)};
  try{
    reader=window.scenes[project.adapter](api);
    win.dispatchEvent(new win.Event('resize'));
    render();tick=setInterval(()=>{if(!document.hidden)refresh()},280);
  }catch(e){console.error(e);failure()}
}
function launch(){
  disconnect();const token=++generation;
  failed=false;start=performance.now();busy();
  stage.replaceChildren();stage.inert=true;stage.setAttribute('aria-busy','true');
  frame=document.createElement('iframe');frame.title='מודל '+project.name;
  frame.onload=()=>{if(token===generation)connect()};
  frame.src='../'+project.scene;
  stage.append(frame);
}
modes.forEach(b=>b.disabled=true);
$('settings').disabled=$('reset').disabled=true;
$('retry').onclick=()=>location.reload();
window.scenes={};
const adapter=document.createElement('script');
adapter.onload=launch;adapter.onerror=failure;
adapter.src='../'+project.adapter+'-controls.js?v=1101';
document.body.append(adapter);
if(new URLSearchParams(location.search).has('media'))$('photos').click();
})();
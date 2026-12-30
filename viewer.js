(() => {
'use strict';
const $=id=>document.getElementById(id), body=document.body;
const live=window.liveSite;if(!live)return;
const pid=live.id, project=window.PORTFOLIO[pid];
const model=window.EDITION.find(p=>p.id===pid)?.model;
if(!project || !model)return;
window.addEventListener('hashchange',()=>{if(location.hash.slice(1)!==pid&&window.PORTFOLIO[location.hash.slice(1)])location.reload()});
const icons={
 grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 x:'m6 6 12 12M18 6 6 18',list:'M4 6h16M4 12h16M4 18h16',
 home:'M3 10 12 3l9 7v11h-7v-7h-4v7H3z',map:'m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2ZM9 3v16M15 5v16',
 layers:'m2 7 10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5',
 photos:'M5 3h16v15H5zM2 6v15h16M5 15l5-5 4 4 2-2 5 4M15 7a1.3 1.3 0 1 1 0 .1',
 full:'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6',small:'M9 3v6H3M15 3v6h6M15 21v-6h6M9 21v-6H3',
 tune:'M3 7h4m4 0h10M3 17h10m4 0h4M7 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0M13 17a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
 spin:'M4 9c-6 6 3 9 9 8s13-6 4-9c-2-1-6-1-9 0m3-4L7 8l5 3',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',
 play:'M6 3 20 12 6 21z',pause:'M7 4v16M17 4v16',back:'M3 12h18m-7-7 7 7-7 7',
 left:'m15 5-7 7 7 7',right:'m9 5 7 7-7 7',
 view:'M2 12S6 5 12 5s10 7 10 7-4 7-10 7S2 12 2 12Zm13 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 drone:'m5 5 14 14M5 19 19 5M2 5a3 3 0 1 0 6 0 3 3 0 1 0-6 0M16 5a3 3 0 1 0 6 0 3 3 0 1 0-6 0M16 19a3 3 0 1 0 6 0 3 3 0 1 0-6 0M2 19a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
 ext:'M14 3h7v7m0-7L10 14M10 4H4v16h16v-6',
 pin:'M12 22S4 14 4 10a8 8 0 1 1 16 0c0 4-8 12-8 12Zm3-12a3 3 0 1 1-6 0 3 3 0 1 1 6 0'
};
function icon(s){const n=document.createElementNS('http://www.w3.org/2000/svg','svg');n.setAttribute('viewBox','0 0 24 24');n.setAttribute('aria-hidden','true');n.innerHTML='<path d="'+icons[s]+'"/>';return n}
function label(b,s,t){b.replaceChildren(icon(s));b.title=t;b.setAttribute('aria-label',t)}
function node(tag,txt,cls){const n=document.createElement(tag);if(txt)n.textContent=txt;if(cls)n.className=cls;return n}
document.querySelectorAll('[data-i]').forEach(el=>el.prepend(icon(el.dataset.i)));
$('title').textContent=project.name;
$('home').href=live.home;
$('public-index').href=$('home').href;
$('loading').firstElementChild.src=live.mediaURL(project.cover);
$('tuning').append($('quality'),$('surround'),$('streetmap'));
$('travel').append($('drive'),$('direction'));
document.title=project.name+' · פרוייקטי יצחקי';
const quick=node('details',null,'glass');quick.id='quick';
const summary=node('summary','מבטים נבחרים');quick.append(summary,$('walkpoints'));
$('bottom').append(quick,$('trip'));
$('walkpoints').addEventListener('click',()=>quick.open=false);
quick.addEventListener('toggle',()=>{if(quick.open){hideSettings();if(compact.matches&&expanded)fold(false)}});
for(const id of ['air','back','native'])$(id).title=$(id).textContent;
const compact=matchMedia('(max-width:1080px), (max-height:570px)');
const tabs=[...document.querySelectorAll('[data-key]')];
const maps=[{name:model.initial?.name||'חזית הרחוב והרחבה',id:'',idx:-1,group:model.initial?.group||'הבניין והסביבה'}];
if(pid!=='rail')maps.push({name:'טיסת רחפן סביב הבניין',id:'flight',group:'סיורים',moving:true},{name:'נסיעה מהרחוב לחניון',id:'drive',group:'סיורים',moving:true});
if(pid==='heller'&&model.driver)maps.push({name:'תקרת החניון מהירידה',id:'ramp43',group:'מרתפים וחניה'});
const tours=['lobby-walk','service-tour','residential-walk','a3-walk','a100-walk',...Object.keys(model.publicWalks||{}),...Object.keys(model.stationWalks||{})];
model.presets.forEach((v,idx)=>{
 const moving=v.path||tours.includes(v.id);
 maps.push({...v,idx,moving,group:moving?'סיורים':v.group});
});
const newViews=(project.actions||[]).map((x,i)=>({...x,id:'a'+i,group:'מבטים וסיורים',moving:/הליכה|סיור/.test(x.name)}));
const plans=project.sources.map((s,i)=>({...s,id:'s'+i}));
if(pid==='gavim'){
 for(const v of maps.filter(x=>['upper','deck-below','lightwell','portal','bay','b1-lighting','threshold','lobby','lifts','dorm-entry-approach','corner','direct-lane'].includes(x.id)))plans.push({...v,local:true});
}
if(pid==='rail'){
 const levels=maps.filter(x=>/^(?:L\d\d|B\d+|inside-|room-|section|explode)/.test(x.id));
 plans.unshift(...levels.map(x=>({...x,local:true,group:'מבטים במודל'})));
}
plans.unshift(...newViews.filter(x=>/חתך|הפרדה|הפרדת|משרד|קומות|דירה/.test(x.name)));

if(pid==='mazkeret'){
 for(const v of maps.filter(v=>/קומה [123]|חתך|מרתף|חניון|מפלס|מבואת|תכנית/.test(v.name)))plans.push({...v,local:true});
}


const medias=project.media.map((m,i)=>({...m,name:m.title,id:m.key||'m'+i,group:m.type==='video'?'סרטים':m.inside?'פנים':'חוץ'}));
const primary={gavim:['residential-walk','deck-below','gavim-crossing-walk','corner'],rail:['walk','section','explode','room-lobby','shot-roof','drive'],rehovot:['east-entry-walk','residential-arrival-threshold','a3-walk','a100-walk','roof']}[pid]||[];
const featured=primary.map(k=>maps.find(x=>x.id===k)).filter(Boolean);
const lists={map:[...newViews,...featured.map(x=>({...x,group:'מבטים וסיורים'})),...maps.filter(x=>!primary.includes(x.id))],plans,media:medias};

const filters={map:{},plans:{},media:{}};
let section='map',results=[],mounted='',selected={map:'',plans:null,media:null},expanded=false,failed=false,ready=false,frame,frameDoc,timeout,activeFlight=false;
// One project, one navigation surface. Only preselected same-origin views are embedded.
let pending=null, detail=null, watchOnly=false;
const tray=node('div',null,'glass');tray.id='detailTools';tray.hidden=true;
$('bottom').prepend(tray);
const launch=node('nav',null,'glass');launch.id='launch';launch.setAttribute('aria-label','סיור וסרט');
$('panel').before(launch);
function action(parent,id,name,art,fn){
 const b=node('button',name);b.id=id;b.title=name;b.setAttribute('aria-label',name);
 b.prepend(icon(art));b.onclick=fn;parent.append(b);return b;
}
const walk=newViews.find(x=>/ברגל|הליכה לכניסה/.test(x.name))||featured.find(x=>x.id.includes('walk'))||maps.find(x=>x.id.includes('walk'));
const premiere=medias.find(x=>x.type==='video');
if(walk)action(launch,'visit','סיור רגלי','pin',()=>{if(section!=='map')change('map',false);goView(walk)});
if(premiere)action(launch,'watch','סרט הפרויקט','play',()=>{
 watchOnly=true;filters.media={group:'סרטים'};selected.media=premiere.id;
 change('media',false);const video=$('layers').querySelector('video');if(video)video.play().catch(()=>{});
});
const surface=node('div');surface.id='presentation';surface.hidden=true;body.append(surface);
const exit=action($('edge'),'leaveDetail','חזרה למפה','back',()=>closeDetail());exit.className='glass';exit.hidden=true;
const restoreUI=action(body,'restoreUI','הצגת כלים','list',()=>toggleClean(false));restoreUI.className='glass';restoreUI.hidden=true;
let mainPanel=false;
window.openProjectAction=(i,feature)=>openDetail({...newViews[i],feature});
const panels=window.createProjectPanel({node,icon,notice,compact,onToggle:togglePanel,onClean:toggleClean,onReady:()=>{
 if(!detail)return;
 const {iframe,wait}=detail;
 clearTimeout(detail.timer);wait.hidden=true;
 iframe.style.visibility='visible';iframe.removeAttribute('inert');
 surface.removeAttribute('aria-busy');
}});
function toggleClean(force){
 const clean=force??!body.classList.contains('quiet');
 body.classList.toggle('quiet',clean);restoreUI.hidden=!clean;
 if(clean)restoreUI.focus({preventScroll:true});
}
function togglePanel(open){
 if(open){
  if(!detail&&!mainPanel){
   if(section!=='map')return;
   panels.start(window.mainProjectControls,{item:{name:'כלי המודל'},close:()=>togglePanel(false)});mainPanel=true;
  }
  fold(false);quick.open=false;
 }
 if(!open&&mainPanel){panels.stop();mainPanel=false}
 panels.open(open,!!detail);
 $('settings').setAttribute('aria-expanded',String(open));
 $('settings').setAttribute('aria-pressed',String(open));
 const visible=open||expanded;
 label($('fold'),visible?'x':'list',visible?'סגירת התפריט':'פתיחת התפריט');
 $('fold').setAttribute('aria-expanded',String(visible));
 $('fold').setAttribute('aria-controls',open?'viewPanel':'panel');
}
function detailKeys(e){
 if(e.altKey||e.ctrlKey||e.metaKey)return;
 if(e.key==='Escape'){
  e.preventDefault();e.stopImmediatePropagation();
  if(!restoreUI.hidden)toggleClean(false);
  else if(detail)closeDetail();else if(panels.visible)togglePanel(false);
 }else if(!e.target.matches('input,select,textarea')&&e.code==='KeyF'&&!$('screen').hidden){
  e.preventDefault();e.stopImmediatePropagation();$('screen').click();
 }
}
function closeDetail(restore=true,fromBrowser=false,replace=false){
 if(!detail)return;
 const last=detail;detail=null;clearTimeout(last.timer);
 panels.stop();toggleClean(false);exit.hidden=true;
 surface.hidden=true;surface.replaceChildren();surface.removeAttribute('aria-busy');
 $('fold').setAttribute('aria-controls','panel');
 if(section==='plans'){selected.plans=null;highlight()}
 body.classList.remove('exploring');delete body.dataset.currentTool;
 $('layers').inert=false;document.querySelector('body>canvas')?.removeAttribute('inert');
 $('settings').setAttribute('aria-pressed','false');
 $('settings').setAttribute('aria-expanded','false');
 if(!replace&&!fromBrowser&&history.state?.focusView)history.back();
 if(restore){
  if(failed&&!body.classList.contains('failed')){failed=false;failure();return}
  fold(last.open&&!compact.matches);sync();
  if(last.place?.isConnected&&last.place.getClientRects().length)last.place.focus({preventScroll:true});
  else $('fold').focus({preventScroll:true});
 }
}
addEventListener('popstate',()=>{if(detail)closeDetail(true,true)});
function openDetail(x){
 if(!x?.view||failed)return;
 if(x.view.startsWith('?')){
  const v=new URLSearchParams(x.view.split('#')[0]).get('view'),target=maps.find(y=>y.id===v);
  if(target){change('map',false);goView(target)}else notice('המבט אינו זמין כרגע');
  return;
 }
 const isLevel=x.embeddedLevel;
 const url=new URL(isLevel?x.view:live.mediaURL(x.view),location.href);
 if(url.origin!==location.origin||!(isLevel?pid==='rehovot'&&url.pathname==='/rehovot-elite/explore.html':url.pathname.includes('/media/show/'+pid+'/')))return;

 const place=detail?.place||document.activeElement;
 const wasOpen=detail?detail.open:expanded;
 const replace=!!detail;
 if(detail)closeDetail(false,false,true);
 if(mainPanel)togglePanel(false);
 if(activeFlight)window.droneFlight?.stop();
 pending=null;pause();hideSettings();quick.open=false;fold(false);
 const wait=node('p','טוען את '+x.name);wait.setAttribute('role','status');
 const iframe=node('iframe');iframe.title=x.name;iframe.allow='fullscreen';
 const token=detail={place,open:wasOpen,item:x,wait,iframe};
 if(!replace&&!history.state?.focusView)history.pushState({focusView:true},'',location.href);
 surface.hidden=false;body.classList.add('exploring');body.dataset.currentTool=x.id;
 $('layers').inert=true;document.querySelector('body>canvas')?.setAttribute('inert','');
 if(section!=='media'){selected[section]=x.id;highlight()}
 const backName=section==='media'?'חזרה להדמיות':section==='plans'?'חזרה לקומות':'חזרה למפה';
 label(exit,'back',backName);exit.append(document.createTextNode(backName));exit.hidden=false;
 $('recenter').disabled=true;
 function waiting(){
  if(detail!==token)return;
  iframe.style.visibility='hidden';iframe.setAttribute('inert','');
  wait.hidden=false;wait.textContent='טוען את '+x.name;
  surface.setAttribute('aria-busy','true');clearTimeout(token.timer);
  token.timer=setTimeout(()=>{wait.textContent='הטעינה מתארכת. אפשר לחזור או לבחור מבט אחר.'},22000);
 }
 function error(){
  if(detail!==token)return;
  clearTimeout(token.timer);surface.removeAttribute('aria-busy');iframe.style.visibility='hidden';
  wait.hidden=false;wait.textContent='המבט לא נטען.';
  const retry=node('button','ניסיון נוסף');retry.onclick=()=>{waiting();iframe.src=url.href};wait.append(retry);
 }
 iframe.onload=()=>{
  if(detail!==token)return;
  const doc=iframe.contentDocument;
  if(!doc?.body||/Page not found|Error response/i.test(doc.title)){error();return}
  if(doc.URL==='about:blank')return;
  const win=iframe.contentWindow;
  const keep=token.connected?panels.visible:!compact.matches&&!expanded;
  token.connected=true;
  win.addEventListener('pagehide',waiting,{once:true});
  win.history.pushState=(...args)=>win.history.replaceState(...args);
  doc.addEventListener('keydown',detailKeys,true);
  doc.addEventListener('pointerdown',e=>{
   if(e.target.matches('canvas, #viewport, #canvas')){if(expanded)fold(false);if(compact.matches&&panels.visible)togglePanel(false)}
  },true);
  try{
   panels.start(window.projectControls[pid],{frame:iframe,item:x,close:()=>closeDetail()});
   if(!expanded)togglePanel(keep);
   else panels.open(false,true);
   win.dispatchEvent(new win.Event('resize'));
  }catch(e){console.error(e);error()}
 };
 iframe.onerror=error;waiting();iframe.src=url.href;
 surface.replaceChildren(iframe,wait);exit.focus({preventScroll:true});
}
function toggleSettings(){
 if(detail&&!panels.connected)return;
 togglePanel(!panels.visible);
}

function zoom(el){
 if($('lightCompare'))return;
 const box=$('layers');
 const active=box.classList.toggle('magnified');
 $('enlarge')?.setAttribute('aria-pressed',String(active));
 el.style.transformOrigin='center';
 el.onpointermove=active?e=>{
  const b=box.getBoundingClientRect();
  el.style.transformOrigin=(100*(e.clientX-b.left)/b.width)+'% '+(100*(e.clientY-b.top)/b.height)+'%';
 }:null;
}
function imageTools(x,el){
 tray.hidden=false;
 if(!failed&&x.view)action(tray,'atView','מעבר למודל','pin',()=>openDetail(x));
 const partner=x.pair&&medias.find(other=>other.src===x.pair);
 if(partner){
  const compare=action(tray,'compareLight','השוואת תאורה','view',()=>{
   if($('lightCompare')){$('lightCompare').remove();compare.setAttribute('aria-pressed','false');return}
   if($('layers').classList.contains('magnified'))zoom(el);
   if(expanded)fold(false);
   const pane=node('div');pane.id='lightCompare';
   const other=node('img');other.alt=partner.name;other.src=live.mediaURL(partner.src);
   const slider=node('input');slider.type='range';slider.min=0;slider.max=100;slider.value=50;slider.dir='ltr';
   slider.setAttribute('aria-label','השוואה בין '+x.name+' לבין '+partner.name);
   slider.oninput=()=>{pane.style.setProperty('--split',slider.value+'%');slider.setAttribute('aria-valuetext',partner.name+' '+slider.value+'%')};
   const legend=node('div',null,'legend');legend.append(node('span',x.name),node('span',partner.name));
   pane.append(other,legend,slider);$('layers').append(pane);
   compare.setAttribute('aria-pressed','true');slider.focus({preventScroll:true});
  });compare.setAttribute('aria-pressed','false');
 }
 const plus=action(tray,'enlarge','הגדלה','search',()=>{if($('lightCompare'))$('compareLight').click();zoom(el)});
 plus.setAttribute('aria-pressed','false');
 if(x.caption&&x.caption!==x.name){
  const info=node('span',x.caption);info.id='contextNote';info.hidden=true;
  const label=action(tray,'readNote','פרטים','list',()=>{info.hidden=!info.hidden;label.setAttribute('aria-expanded',String(!info.hidden))});
  label.setAttribute('aria-expanded','false');tray.append(info);
 }
}


function notice(s,ms=4200){clearTimeout(timeout);$('notice').textContent=s;$('notice').hidden=!s;if(s&&ms)timeout=setTimeout(()=>notice(''),ms)}
function hideSettings(){$('tuning').hidden=true;$('settings').setAttribute('aria-expanded','false')}
function fold(open){
 if(open&&panels.visible)togglePanel(false);
 expanded=open;hideSettings();if(open)quick.open=false;
 $('dock').classList.toggle('expanded',open);
 body.classList.toggle('expanded',open);$('panel').hidden=!open;
 $('fold').setAttribute('aria-expanded',String(open));
 label($('fold'),open?'x':'list',open?'סגירת התפריט':'פתיחת התפריט');
 for(const b of tabs)b.setAttribute('aria-expanded',String(b.dataset.key===section&&open));
 if(open)highlight(section!=='map'||!!selected.map);
}
function norm(s){return s.normalize('NFKC').toLowerCase().replace(/[\u0591-\u05bd׳״'"]/g,'').replace(/[-־–·]/g,' ')}
function highlight(scroll=false){
 for(const row of $('rows').querySelectorAll('.row')){
  const active=row.dataset.id===selected[section];
  row.setAttribute('aria-current',String(active));
  if(active&&scroll&&!$('panel').hidden){
   const box=$('rows').getBoundingClientRect(),r=row.getBoundingClientRect();
   if(r.top<box.top||r.bottom>box.bottom)$('rows').scrollTop+=r.top-box.top-box.height*.32;
  }
 }
}

function draw(filterChanged=false){
 const {text='',group=''}=filters[section];
 $('clear').hidden=!text;
 const words=norm(text).trim().split(/\s+/).filter(Boolean);
 const clusters=new Map();
 results=[];
 for(const record of lists[section]){
  if(group&&group!==record.group)continue;
  const key=norm([record.name,record.group,record.type==='video'?'וידאו סרטון':'',record.moving?'מסלול':''].join(' '));
  if(!words.every(t=>key.includes(t)))continue;
  if(!clusters.has(record.group))clusters.set(record.group,[]);
  clusters.get(record.group).push(record);
 }
 const out=document.createDocumentFragment();
 for(const [name,list] of clusters){
  if(!group)out.append(node('h2',name));
  for(const x of list){
   results.push(x);
   const r=node('button',null,'row');
   r.onclick=()=>activate(x);
   r.dataset.id=x.id;
   if(section==='media'){
    const thumb=node('img');thumb.loading='lazy';thumb.src=live.mediaURL(x.thumb||x.poster||x.src);thumb.alt='';r.append(thumb);
   }else r.append(icon(x.id==='flight'||x.id==='drone'?'drone':x.moving?'play':section==='plans'?'layers':x.id===''?'home':'view'));
   const span=node('span',x.name);
   if(section==='media'){
    if(x.type==='video'){span.append(node('small',x.duration||'סרט'));r.append(icon('play'))}
    else if(x.kind==='ai')span.append(node('small','המחשת AI'));
    else if(x.pair)span.append(node('small','השוואת תאורה'));
   }
   r.append(span);
   
   out.append(r);
  }
 }
 if(!results.length){
  const p=node('p','אין תוצאות מתאימות');const clear=node('button','ניקוי סינון');
  clear.onclick=()=>{filters[section]={};render()};p.append(node('br'),clear);out.append(p)
 }
 $('count').textContent=results.length+' מתוך '+lists[section].length;
 $('rows').replaceChildren(out);$('rows').scrollTop=0;
 if(section==='media'){
  if(filterChanged&&results.length&&!results.some(x=>x.id===mounted))showMedia(results[0],false);
  $('prev').hidden=$('next').hidden=results.length<2;
 }
 highlight();
}
function render(){
 const f=filters[section];
 for(const b of tabs)b.setAttribute('aria-pressed',String(b.dataset.key===section));
 const media=section==='media';
 $('query').value=f.text||'';
 $('query').placeholder={map:'חיפוש מבט או מסלול',plans:'חיפוש קומה או חלל',media:'חיפוש בהדמיות'}[section];
 const groups=[...new Set(lists[section].map(m=>m.group))];
 $('group').replaceChildren(new Option(section==='map'?'כל האזורים':'כל הקבוצות',''),...groups.map(g=>new Option(g,g)));
 $('group').value=f.group||'';$('group').hidden=media;
 $('chips').replaceChildren();$('chips').hidden=!media;
 if(media)for(const g of ['',...['חוץ','סרטים','פנים'].filter(x=>groups.includes(x))]){
  const chip=node('button',g||'הכול');chip.setAttribute('aria-pressed',String((f.group||'')===g));
  chip.onclick=()=>{f.group=g;render();const result=results[0];if(result&&!results.some(m=>m.id===mounted))showMedia(result,false)};
  $('chips').append(chip);
 }
 draw()
}
function clean(){
 if(mainPanel)togglePanel(false);
 closeDetail(false);
 document.getElementById('lightCompare')?.remove();
 $('detailTools').replaceChildren();$('detailTools').hidden=true;
 $('layers').querySelector('video')?.pause();
 frame=null;frameDoc=null;
 $('layers').replaceChildren();$('layers').hidden=true;$('layers').classList.remove('cover','magnified');
 body.classList.remove('native','video');
 $('native').hidden=$('pages').hidden=true;mounted='';notice('');
}
function pause(){
 if($('turn').getAttribute('aria-pressed')==='true')$('turn').click();
 if($('pause').getAttribute('aria-pressed')==='true')$('pause').click();
 window.dispatchEvent(new Event('tour:pause'));window.droneFlight?.pause();
}
function change(mode,open=true){
 if(failed&&mode!=='media'){notice('המודל דורש תמיכה בתלת־ממד. ההדמיות זמינות כאן.');return}
 const same=section===mode;
 if(mode==='map'&&section!=='map')live.canonical?.(null);
 section=mode;
 if(mode!=='map')pause();
 if(mode!=='map')pending=null; if(mode!=='media'&&watchOnly){watchOnly=false;filters.media={};selected.media=null}
 clean();
 body.dataset.mode=mode;
 $('back').hidden=mode==='map'||failed;
 render();fold(open);
 if(mode==='media')showMedia(results.find(x=>x.id===selected.media)||results.find(x=>x.type!=='video')||results[0]||medias[0],false);
 if(mode==='plans'&&!same){selected.plans=null;highlight()}
 if(mode==='map')sync();
}
function goView(x){
 if(x?.view){openDetail(x);return}
 if(detail)closeDetail(false);if(mainPanel)togglePanel(false);
 if(!x)return;
 if(!ready){pending=x;fold(false);notice('המבט ייפתח עם סיום הטעינה');return}
 if(activeFlight)window.droneFlight?.stop();
 if(x.id==='flight'){
  if(window.droneFlight){window.droneFlight.play();fold(false)}
  else notice('טיסת הרחפן אינה זמינה במצב הזה');
  return;
 }
 if(x.id==='drive'&&pid!=='rail'){
  if(body.dataset.driving!=='yes')$('drive').click();
 }else if(x.id==='ramp43'){location.href='?q='+$('quality').value+'&view=drive&station=43&play=0#heller';return}
 else if(x.idx===-1)$('reset').click();
 else{$('angles').value=String(x.idx);$('angles').dispatchEvent(new Event('change',{bubbles:true}))}
 selected.map=x.id;highlight();
 if(compact.matches||x.moving)fold(false)
}
function showMedia(x,play){
 if(!x)return;
 clean();const video=x.type==='video';
 const el=node(video?'video':'img');el.setAttribute('aria-label',x.name);
 if(video){
  el.controls=true;el.playsInline=true;el.muted=true;
  el.poster=live.mediaURL(x.poster);el.preload='metadata';body.classList.add('video');
 }else{
  el.alt=x.name;
  el.draggable=false;
  el.onclick=()=>{if(!el.isConnected)return;if(expanded)fold(false);else zoom(el)};
  let start;
  el.onpointerdown=e=>{if(!$('layers').classList.contains('magnified'))start=e.clientX};
  el.onpointerup=e=>{if(start!=null&&Math.abs(e.clientX-start)>48)step(e.clientX>start?1:-1);start=null};
 }
 el.onerror=()=>{if(el.isConnected)notice('לא ניתן לפתוח את הקובץ. אפשר לבחור הדמיה אחרת.',0)};
 $('layers').append(el);$('layers').hidden=false;el.src=live.mediaURL(x.src);
 mounted=selected.media=x.id;
 $('pages').hidden=false;$('caption').textContent=x.name+(x.kind==='ai'?' · AI':'');
 $('caption').title=x.caption||x.name;
 if(!video)imageTools(x,el);
 $('prev').hidden=$('next').hidden=results.length<2;
 if(video&&play)el.play().catch(()=>{});
 if(play)fold(false);highlight(true)
}
function step(delta){
 const options=section==='media'?results:[];
 if(!options.length)return;
 const x=options[(options.findIndex(m=>m.id===mounted)+delta+options.length)%options.length];
 if(section==='media')showMedia(x,true);else showLayer(x);
}
function showLayer(x){
 if(x.view){openDetail(x);return}
 if(pid==='rehovot'&&x.layer){openDetail({...x,view:x.layer,embeddedLevel:true});return}
 if(x.local){change('map',false);goView(x);return}
}
function activate(x){
 if(section==='media')showMedia(x,true);else if(section==='plans')showLayer(x);else goView(x);
}
function back(){
 if(detail){closeDetail();return}
 if($('lightCompare')){$('lightCompare').remove();$('compareLight')?.setAttribute('aria-pressed','false');return}
 if(section!=='map'&&!failed)change('map',false);else fold(false);
 $('fold').focus({preventScroll:true});
}
function sync(state){
 ready=body.dataset.ready==='yes'||!!state?.ready;
 if(!ready)return;
 if(pending){const target=pending;pending=null;requestAnimationFrame(()=>goView(target))}
 $('loading').hidden=true;$('air').hidden=!window.droneFlight&&pid!=='rail';
 $('spin').hidden=$('turn').hidden||$('turn').disabled;
 $('spin').setAttribute('aria-pressed',$('turn').getAttribute('aria-pressed')||'false');
 const k=$('angles').value;
 selected.map=activeFlight?'flight':(body.dataset.driving==='yes'&&k===''?'drive':k===''?'':model.presets[+k]?.id);
 if(detail&&section==='map')selected.map=detail.item.id;
 if(section==='map')highlight();
}
function failure(){
 if(failed)return;if(detail){failed=true;return}failed=true;ready=false;body.classList.add('failed');$('loading').hidden=true;
 change('media',false);notice('תלת־ממד לא זמין כרגע. אפשר לדפדף בתמונות ובסרטים.',6500)
}
$('query').oninput=e=>{filters[section].text=e.target.value;draw(true)};
$('group').onchange=e=>{filters[section].group=e.target.value;draw()};
$('clear').onclick=()=>{$('query').value='';filters[section].text='';draw();$('query').focus()};
$('fold').onclick=()=>panels.visible?togglePanel(false):fold(!expanded);
for(const b of tabs)b.onclick=()=>{
 const key=b.dataset.key;
 if(detail&&key==='media'&&section==='media'){closeDetail();return}
 if(key===section)fold(!expanded);else change(key)
};
$('settings').onclick=toggleSettings;
$('settings').append(node('span','כלי המודל'));
$('settings').title='כלי המודל';
$('settings').setAttribute('aria-label','כלי המודל');
$('settings').setAttribute('aria-controls','viewPanel');
$('spin').onclick=()=>$('turn').click();
$('recenter').onclick=()=>{if(detail){panels.reset();return}if(activeFlight)window.droneFlight.stop();$('reset').click();sync()};
$('air').onclick=()=>goView(maps.find(v=>v.id===(pid==='rail'?'drone':'flight')));
$('screen').onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
 catch{notice('מסך מלא אינו זמין בדפדפן הזה')}
};
if(!document.fullscreenEnabled)$('screen').hidden=true;
document.addEventListener('fullscreenchange',()=>label($('screen'),document.fullscreenElement?'small':'full',document.fullscreenElement?'יציאה ממסך מלא':'מסך מלא'));
$('back').onclick=()=>change('map',false);
$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);
const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
window.addEventListener('tour:flight',({detail:d})=>{
 if(activeFlight!==d.active){activeFlight=d.active;body.classList.toggle('flying',activeFlight);sync()}
 $('flight').hidden=!d.active;
 if(!d.active)return;
 $('elapsed').max=d.duration;$('elapsed').value=d.time;
 const stamp=clock(d.time)+' / '+clock(d.duration);
 if($('timer').textContent!==stamp)$('timer').textContent=stamp;
 const b=$('flyToggle');
 if(b.dataset.playing!==String(d.playing)){label(b,d.playing?'pause':'play',d.playing?'השהיה':'הפעלה');b.dataset.playing=String(d.playing)}
});
$('flyToggle').onclick=()=>{const f=window.droneFlight;if(f.playing)f.pause();else f.play()};
$('land').onclick=()=>window.droneFlight.stop();$('elapsed').oninput=e=>window.droneFlight.seek(+e.target.value);
document.addEventListener('pointerdown',e=>{
 if(!$('edge').contains(e.target)&&!panels.visible)hideSettings();
 if(!quick.contains(e.target))quick.open=false;
 if(e.target.tagName==='CANVAS'){if(expanded)fold(false);if(panels.visible&&compact.matches)togglePanel(false)}
},true);
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){
  if(!restoreUI.hidden){toggleClean(false);e.stopImmediatePropagation();return}
  if(panels.visible&&!detail){togglePanel(false);e.stopImmediatePropagation();return}
  if(detail||$('lightCompare')){e.stopImmediatePropagation();back();return}
  if(quick.open){quick.open=false;summary.focus();return}
  if(!$('tuning').hidden){hideSettings();return}
  if(expanded||section!=='map'){e.stopImmediatePropagation();if(expanded)fold(false);else back();return}
  if(activeFlight)window.droneFlight.stop();
  else if(pid==='rail'&&body.dataset.driving==='yes'){e.stopImmediatePropagation();$('drive').click()}
 }
 if(!e.target.matches('input,select,textarea')&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&e.code==='KeyF'){detailKeys(e);return}
 if(detail){if(e.key==='/'&&!e.target.matches('input,select')){e.preventDefault();fold(true);$('query').focus()}return}
 if(section!=='map'&&e.code==='Space'&&e.target===body){e.preventDefault();e.stopImmediatePropagation();return}
 if(e.target.matches('input,select,video')||e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.key==='/'){e.preventDefault();fold(true);$('query').focus()}
 if((e.key==='ArrowRight'||e.key==='ArrowLeft')&&!$('pages').hidden){e.preventDefault();step(e.key==='ArrowLeft'?1:-1)}
},true);
window.addEventListener('tour:view',e=>sync(e.detail));
new MutationObserver(()=>{if(body.dataset.ready==='error')failure();else sync()}).observe(body,{attributes:true,attributeFilter:['data-ready','data-driving','data-view-ready']});
new MutationObserver(()=>sync()).observe($('turn'),{attributes:true,attributeFilter:['aria-pressed','disabled','hidden']});
$('walkpoints').addEventListener('click',()=>requestAnimationFrame(()=>sync()));
window.addEventListener('pagehide',()=>{pause();$('layers').querySelector('video')?.pause()});
compact.addEventListener('change',()=>{if(panels.visible)togglePanel(false);fold(!compact.matches&&section==='map'&&!detail)});
render();fold(!compact.matches&&!new URLSearchParams(location.search).has('view'));
if(live.media)change('media');
else if(live.source>=0){change('plans',false);showLayer(plans[live.source])}
setTimeout(()=>{if(!ready&&!failed&&section==='map')notice('המודל עדיין בטעינה. אפשר לצפות בהדמיות בינתיים.')},12000);
})();

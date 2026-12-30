/* Common project controls. The three specialist views supply operations, never a second HUD. */
window.projectControls = Object.create(null);
window.createProjectPanel = function createProjectPanel({node,icon,notice,compact,onToggle,onClean,onReady}){

 const $=id=>document.getElementById(id);
 const opener=node('button',null,'glass');opener.id='viewTools';opener.hidden=true;
 const heading=node('span');const arrow=icon('left');opener.append(icon('tune'),heading,arrow);
 const panel=node('aside',null,'glass');panel.id='viewPanel';panel.hidden=true;panel.setAttribute('aria-label','כלי המבט');
 const content=node('div');content.id='viewSections';panel.append(content);
 $('panel').before(opener,panel);opener.setAttribute('aria-controls',panel.id);
 opener.onclick=()=>onToggle(panel.hidden);
 const playback=node('section',null,'glass');playback.id='viewPlayback';playback.hidden=true;
 playback.setAttribute('aria-label','פקדי הסיור');
 $('bottom').prepend(playback);
 const credit=node('div',null,'glass');credit.id='viewCredit';credit.hidden=true;document.body.append(credit);
 let active=null,current={},scheduled=0,interacting=null;
 const text=(n,s)=>{s=String(s??'');if(n.textContent!==s)n.textContent=s};
 function pressed(b,value){
  const attr=value==null?null:String(!!value);
  if(attr!==b.getAttribute('aria-pressed')){if(attr==null)b.removeAttribute('aria-pressed');else b.setAttribute('aria-pressed',attr)}
 }
 function linkCredit(s){
  if(s===credit.dataset.copy)return;
  credit.dataset.copy=s;credit.hidden=!s;credit.replaceChildren();
  if(!s)return;
  for(const word of s.split(/(OpenStreetMap(?: contributors)?)/g)){
   if(!word.startsWith('OpenStreetMap')){credit.append(word);continue}
   const link=node('a',word);link.target='_blank';link.rel='noopener noreferrer';link.href='https://www.openstreetmap.org/copyright';credit.append(link);
  }
 }
 function run(el,v){
  try{
   const result=el.info?.run?.(v);
   if(result?.catch)result.catch(()=>notice('לא ניתן לבצע את הפעולה. אפשר לנסות שוב.'));
   refresh();
  }catch(e){console.error(e);notice('לא ניתן לבצע את הפעולה. אפשר לנסות שוב.')}
 }
 const type=x=>x.options?'select':x.min!=null?'range':x.text!=null?'text':'button';
 function build(x){
  const kind=type(x);
  const w=node(kind==='button'?'button':kind==='text'?'p':'label',null,'control control-'+kind);
  w.dataset.control=x.id||'note';w.info=x;
  if(kind==='button')w.onclick=()=>run(w);
  if(kind==='range'||kind==='select'){
   const input=node(kind==='range'?'input':'select');const title=node('span');w.append(title,input);
   if(kind==='range'){
    input.type='range';input.dir='ltr';input.oninput=()=>run(w,input.value);
    input.onpointerdown=()=>{interacting=input};
    input.onpointerup=input.onpointercancel=input.onblur=()=>{interacting=null;refresh()};
    w.append(node('output'));
   }else input.onchange=()=>run(w,input.value);
  }
  return w;
 }
 function update(w,x){
  w.info=x;
  const kind=type(x);
  if(kind==='text'){text(w,x.text);return}
  const label=x.label||x.id;
  if(kind==='button'){
   text(w,label);pressed(w,x.active);w.disabled=!!x.disabled;
   if(x.title)w.title=x.title;
   return;
  }
  const input=w.children[1];
  text(w.firstChild,label);input.setAttribute('aria-label',label);input.disabled=!!x.disabled;
  if(kind==='select'){
   const key=JSON.stringify(x.options);
   if(key!==w.optionsKey){w.optionsKey=key;input.replaceChildren(...x.options.map(o=>{
    const part=new Option(o.label,o.value);part.disabled=!!o.disabled;return part;
   }))}
  }else{
   for(const key of ['min','max','step'])if(input[key]!==String(x[key]??1))input[key]=String(x[key]??1);
   text(w.lastChild,x.suffix?x.value+x.suffix:'');w.lastChild.hidden=!x.suffix;
  }
  if(interacting!==input&&input.value!==String(x.value))input.value=x.value??'';
 }
 function fill(root,sections){
  const structure=sections.map(s=>s.items.map(x=>(x.id||'text')+type(x)).join('|')).join('/');
  if(root.structure!==structure){
   const top=root.scrollTop,focused=document.activeElement?.closest('[data-control]')?.dataset?.control;
   const own=root.contains(document.activeElement);
   const frag=document.createDocumentFragment();
   for(const sec of sections){
    const group=node('section',null,'controlGroup');group.append(node('h2',sec.title));
    const line=node('div',null,'controlItems');group.append(line);
    for(const item of sec.items)line.append(build(item));
    frag.append(group);
   }
   root.replaceChildren(frag);root.structure=structure;root.scrollTop=top;
   if(own&&focused){
    const match=[...root.querySelectorAll('[data-control]')].find(b=>b.dataset.control===focused);
    (match?.querySelector('input,select')||match)?.focus({preventScroll:true});
   }
  }
  sections.forEach((s,i)=>{
   const group=root.children[i];text(group.firstChild,s.title);group.firstChild.hidden=!s.title;
   s.items.forEach((x,j)=>update(group.lastChild.children[j],x));
  });
 }
 function render(){
  scheduled=0;
  if(!active||!active.value)return;
  const session=active;
  const next=typeof session.value==='function'?session.value():session.value;
  if(session!==active||!next)return;
  current=next;
  const isReady=next.ready!==false;
  const sections=(next.sections||[]).filter(x=>x?.items?.length);
  if(session.detail&&next.reset&&sections.length){
   const items=[{id:'resetDetail',label:'איפוס מבט',run:next.reset}];
   if(!sections.some(g=>g.items.some(x=>x.label==='מבט נקי')))items.push({id:'clean',label:'מבט נקי',run:onClean});
   const i=Math.max(0,sections.findIndex(g=>g.title==='מבט במודל'||g.title==='כלי תצוגה'||g.title==='אפשרויות המבט'));
   const g=sections[i];sections[i]={...g,items:[...g.items,...items]};
  }
  text(heading,next.title||session.name||'כלי המודל');
  if(isReady){
   if(!session.shown){session.shown=true;onReady(next)}
   const inline=!panel.hidden&&matchMedia('(max-width:690px)').matches;
   if(!panel.hidden){
    if(next.transport?.items?.length&&inline)sections.unshift(next.transport);
    fill(content,sections.length?sections:[{title:'',items:[{text:'אפשר לבחור מבט נוסף במפת הבניין.'}]}]);
   }
   if(next.transport?.items?.length&&!inline){fill(playback,[next.transport]);playback.hidden=false}
   else {playback.hidden=true;fill(playback,[])}
   linkCredit(next.credit||'');
  }else if(!session.shown){
   fill(content,[{title:'',items:[{text:'טוען את המבט…'}]}]);playback.hidden=true;linkCredit('');
  }
  $('recenter').disabled=!next.reset;
 }
 function refresh(){if(!scheduled)scheduled=requestAnimationFrame(render)}
 function stop(){
  const s=active;active=null;
  if(s){clearInterval(s.tick);for(const cleanup of s.dispose){try{cleanup()}catch{}}}
  current={};interacting=null;cancelAnimationFrame(scheduled);scheduled=0;
  opener.hidden=panel.hidden=playback.hidden=true;linkCredit('');
  fill(content,[]);fill(playback,[]);$('recenter').disabled=false;
  document.body.classList.remove('controls-open');
 }
 function start(connect,{frame,item,close}){
  stop();
  const doc=frame?frame.contentDocument:document;
  const s=active={detail:!!frame,name:item.name,dispose:[],shown:false};
  const css=(source,where=doc)=>{
   const style=new where.defaultView.CSSStyleSheet();style.replaceSync(source);
   where.adoptedStyleSheets=[...where.adoptedStyleSheets,style];
   s.dispose.push(()=>{where.adoptedStyleSheets=where.adoptedStyleSheets.filter(x=>x!==style)});
  };
  const api={doc,win:doc.defaultView,frame,item,close,clean:onClean,notice,css,
    hide:(selector,target)=>css(selector+'{display:none!important}',target),
    set:value=>{if(active===s){s.value=value;refresh()}},refresh,onCleanup:f=>s.dispose.push(f)};
  connect(api);
  render();
  s.tick=setInterval(()=>{if(!document.hidden&&(frame||!panel.hidden))refresh()},280);
 }
 function open(yes,sticky){
  panel.hidden=!yes;opener.hidden=!yes&&!sticky;
  opener.setAttribute('aria-expanded',String(yes));
  document.body.classList.toggle('controls-open',yes);
  if(!yes)fill(content,[]);
  if(active)render();
 }
 return {start,stop,open,refresh,reset:()=>{current.reset?.();refresh()},get visible(){return !panel.hidden},get connected(){return !!active}};
};

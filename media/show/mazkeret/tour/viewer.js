(() => {
  'use strict';
  const $ = id => document.getElementById(id), body = document.body;
  const model = window.EDITION[0].model;
  const paths = {
    list:'M4 6h16M4 12h16M4 18h16', x:'m6 6 12 12M18 6 6 18',
    home:'M3 10 12 3l9 7v11h-7v-7h-4v7H3z',
    spin:'M4 9c-6 6 3 9 9 8s13-6 4-9c-2-1-6-1-9 0m3-4L7 8l5 3',
    tune:'M3 7h4m4 0h10M3 17h10m4 0h4M7 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0M13 17a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
    search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',
    play:'M6 3 20 12 6 21z', pause:'M7 4v16M17 4v16',
    view:'M2 12S6 5 12 5s10 7 10 7-4 7-10 7S2 12 2 12Zm13 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0'
  };
  function icon(kind){
    const n = document.createElementNS('http://www.w3.org/2000/svg','svg');
    n.setAttribute('viewBox','0 0 24 24');
    n.setAttribute('aria-hidden','true');
    n.innerHTML = '<path d="'+paths[kind]+'"/>';
    return n;
  }
  document.querySelectorAll('[data-i]').forEach(el => el.prepend(icon(el.dataset.i)));
  $('travel').append($('drive'),$('direction'));
  $('tuning').replaceChildren($('details07'),$('quality'));
  $('bottom').append($('trip'));
  const trips = new Set(['drive','flight','service-tour','residential-walk',...Object.keys(model.publicWalks),...Object.keys(model.stationWalks)]);
  const views = [
    {id:'campus', name:'מבט פתיחה', group:'הבניין והסביבה'},
    {id:'drive', name:'נסיעה לחניון', group:'סיורים'},
    {id:'flight', name:'טיסה מעל המתחם', group:'סיורים'},
    ...model.presets.map((v,index)=>({...v,index,group:trips.has(v.id)?'סיורים':v.group}))
  ];
  let active = 'campus', timer;
  function notice(text){
    clearTimeout(timer);
    $('notice').textContent = text;
    $('notice').hidden = false;
    timer = setTimeout(()=>$('notice').hidden=true,3700);
  }
  function tune(open){
    $('tuning').hidden = !open;
    $('settings').setAttribute('aria-expanded', String(open));
  }
  function fold(open){
    tune(false);
    $('panel').hidden = !open;
    $('fold').setAttribute('aria-expanded', String(open));
    $('fold').replaceChildren(icon(open?'x':'list'),open?'סגירה':'כל המבטים');
    $('fold').title=open?'סגירת התפריט':'בחירת נקודת מבט';
    body.classList.toggle('expanded',open);
    $('dock').classList.toggle('expanded',open);
    if(open) draw();
  }
  function go(id){
    const v = views.find(entry=>entry.id===(id||'campus'));
    if(!v || body.dataset.ready!=='yes')return notice('הסיור בטעינה');
    if(window.droneFlight?.active)window.droneFlight.stop();
    fold(false);
    if(v.id==='drive'){
      if(body.dataset.driving==='yes') $('reset').click();
      $('drive').click();
    }else if(v.id==='flight'){
      if(window.droneFlight)window.droneFlight.play();
      else notice('הטיסה אינה זמינה כעת');
    }else if(v.id==='campus'){
      $('reset').click();
    }else{
      $('angles').value = String(v.index);
      $('angles').dispatchEvent(new Event('change',{bubbles:true}));
    }
    sync();
  }
  function draw(){
    const group = $('group').value;
    const terms = $('query').value.trim().toLowerCase().split(/\s+/);
    $('clear').hidden = !$('query').value;
    const filtered = views.filter(v=>(!group||v.group===group)&&terms.every(q=>(v.group+' '+v.name).toLowerCase().includes(q)));
    $('count').textContent = filtered.length+' מתוך '+views.length;
    $('rows').replaceChildren();
    for(const topic of new Set(filtered.map(v=>v.group))){
      const h = document.createElement('h2');
      h.textContent = topic;
      $('rows').append(h);
      for(const v of filtered.filter(v=>v.group===topic)){
        const button = document.createElement('button');
        button.className = 'row';
        button.dataset.id = v.id;
        button.append(icon(trips.has(v.id)?'play':'view'),v.name);
        button.setAttribute('aria-current',String(active===v.id));
        button.onclick=()=>{go(v.id);$('fold').focus({preventScroll:true})};
        $('rows').append(button);
      }
    }
    if(!filtered.length) $('rows').textContent='אין תוצאות מתאימות';
    $('rows').scrollTop=0;
  }
  function sync(){
    if(body.dataset.ready==='error'){
      body.classList.add('failed');
      $('loading').lastElementChild.textContent='הסיור לא נטען. אפשר לחזור לתמונות ולסרט.';
      return;
    }
    if(body.dataset.ready!=='yes')return;
    $('loading').hidden=true;
    $('spin').hidden=$('turn').hidden||$('turn').disabled;
    $('spin').setAttribute('aria-pressed',$('turn').getAttribute('aria-pressed')||'false');
    const k = $('angles').value;
    active = body.classList.contains('flying')?'flight':k===''?(body.dataset.driving==='yes'?'drive':'campus'):model.presets[+k]?.id;
    for(const row of $('rows').querySelectorAll('.row'))row.setAttribute('aria-current',String(row.dataset.id===active));
  }
  $('group').replaceChildren(new Option('כל האזורים',''),...[...new Set(views.map(v=>v.group))].map(g=>new Option(g,g)));
  $('group').onchange=$('query').oninput=draw;
  $('clear').onclick=()=>{$('query').value='';draw();$('query').focus()};
  $('fold').onclick=()=>fold($('panel').hidden);
  $('settings').onclick=()=>{const open=$('tuning').hidden;fold(false);tune(open)};
  $('spin').onclick=()=>$('turn').click();
  $('recenter').onclick=()=>go('campus');
  const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
  window.addEventListener('tour:flight',({detail:d})=>{
    body.classList.toggle('flying',d.active);
    $('flight').hidden=!d.active;
    if(!d.active)return;
    $('elapsed').max=d.duration;$('elapsed').value=d.time;
    $('timer').textContent=clock(d.time)+' / '+clock(d.duration);
    if($('flyToggle').dataset.playing!==String(d.playing)){
      $('flyToggle').dataset.playing=String(d.playing);
      $('flyToggle').replaceChildren(icon(d.playing?'pause':'play'));
      $('flyToggle').setAttribute('aria-label',d.playing?'השהיה':'הפעלה');
    }
  });
  $('flyToggle').onclick=()=>{const f=window.droneFlight; if(f.playing)f.pause();else f.play()};
  $('land').onclick=()=>window.droneFlight.stop();
  $('elapsed').oninput=e=>window.droneFlight.seek(+e.target.value);
  document.addEventListener('pointerdown',e=>{
    if(!$('edge').contains(e.target))tune(false);
    if(e.target.tagName==='CANVAS'&&!$('panel').hidden)fold(false);
  },true);
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'){
      if(!$('panel').hidden){fold(false);$('fold').focus()}
      else if(!$('tuning').hidden){tune(false);$('settings').focus()}
      else if(body.classList.contains('flying'))window.droneFlight.stop();
      else if(body.dataset.driving==='yes')go('campus');
      return;
    }
    if(e.key==='/'&&!e.target.matches('input,select')){e.preventDefault();fold(true);$('query').focus()}
  },true);
  window.addEventListener('tour:view',sync);
  new MutationObserver(sync).observe(body,{attributes:true,attributeFilter:['data-ready','data-driving','data-view-ready']});
  new MutationObserver(sync).observe($('turn'),{attributes:true,attributeFilter:['aria-pressed','disabled','hidden']});
  window.controls07={go,fold,notice};
})();

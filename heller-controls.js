// The Heller scene and the nested first-person camera keep their native model state.
// Read from their live controls so keyboard, touch and automatic changes stay in sync.
window.projectControls.heller = function heller(api) {
  'use strict';
  const { doc, win } = api;
  const by = (id, d = doc) => d.getElementById(id);
  const pressed = node => node?.getAttribute('aria-pressed') === 'true';
  const text = node => node?.textContent.trim() || '';
  const caption = node => text(node).replace(/\s*—.*$/, '').replace(/\s*←$/, '');
  const walkFrame = by('walk-frame');
  const lights = [['morning','בוקר'],['daylight','יום'],['golden','שעת זהב'],['twilight','ערב']];
  const quality = [['low','קלה'],['balanced','מאוזנת'],['high','גבוהה'],['ultra','מרבית']];
  const attribution = '© OpenStreetMap contributors';
  const listen = (obj, name, fn, options) => {
    obj.addEventListener(name, fn, options);
    api.onCleanup(() => obj.removeEventListener(name, fn, options));
  };
  const button = (id, label, run, active, disabled) => ({ id, label, run, active, disabled });
  function proxy(node, label, id) {
    return button(id || node.id, label || caption(node), () => node.click(),
      node.hasAttribute('aria-pressed') ? pressed(node) : undefined, node.disabled);
  }
  function setField(node, value, event = 'change') {
    node.value = value;
    node.dispatchEvent(new node.ownerDocument.defaultView.Event(event, {bubbles:true}));
  }
  function select(id, label) {
    const field = by(id);
    return {id, label, value:field.value, disabled:field.disabled,
      options:[...field.options].map(o => ({value:o.value, label:caption(o)})),
      run:value => setField(field, value)};
  }
  function range(id, label, suffix) {
    const node = by(id);
    return {id, label, min:+node.min, max:+node.max, step:+node.step || 1, value:+node.value,
      disabled:node.disabled, suffix, run:value => setField(node, value, 'input')};
  }
  const section = (title, ...items) => ({title, items:items.filter(Boolean)});
  function optionsFor(nodes, id, label) {
    const ids = nodes.map(n => n.dataset.view ?? n.dataset.floorId ?? 'all');
    const options = nodes.map((n,i) => ({value:ids[i],label:caption(n).replace(/^\d{2}(?=\D)/,'')}));
    const active = nodes.findIndex(pressed);
    if (active < 0) options.unshift({value:'',label:'בחירת מבט'});
    return {id, label, options, value:ids[active] ?? '', run:value => nodes[ids.indexOf(value)]?.click()};
  }
  function illumination(d, change) {
    return section('תאורה', ...lights.map(([key,label]) =>
      button('light-'+key, label, () => change(key), d.body.dataset.look === key)));
  }

  // Keep the original viewport, its hit targets and the attributed model. The
  // portal supplies all menus. An inner walk scene is styled before reveal.
  doc.documentElement.id = 'heller-scene';
  api.css(`
    html#heller-scene,html#heller-scene body{margin:0!important;overflow:hidden!important;height:100%!important}
    #heller-scene#heller-scene body :is(header.topbar,.sidebar,.stage-heading,#floor-quickbar,
      #tour-quickbar,#stage-footer,#thumbnail-strip,#experience-dock,.presentation-tools,.site-compass,
      .cutaway-control,.basement-controls,#s7-stack,#s7-tools,#osm-guest,.floor-studio>:not(.fs-hotspots)){
      display:none!important}
    #heller-scene#heller-scene body :is(.workspace,.stage,#viewport,#walk-frame,.floor-studio,.fs-hotspots){
      position:absolute!important;inset:0!important;width:100%!important;height:100%!important;
      max-height:none!important;max-width:none!important;min-height:0!important;min-width:0!important;
      padding:0!important;margin:0!important;border:none!important;border-radius:0!important;
      box-shadow:none!important;transform:none!important}
    #heller-scene#heller-scene body :is(.workspace,.stage){display:block!important;overflow:hidden!important}
    #heller-scene#heller-scene #walk-frame:not([data-integrated]){visibility:hidden!important}
    #heller-scene#heller-scene body[data-hide-labels] .fs-hotspots{display:none!important}
    #heller-scene .floor-studio .fs-hotspot{color:#162f34!important;font-family:Assistant,Arial,sans-serif!important}
    #heller-scene .floor-studio .fs-hotspot-dot{background:#194849!important;border-color:#f6faf9!important}
    #heller-scene #viewer-error:not([hidden]){background:#f3f8f7;color:#162f34}
    #heller-scene #viewer-error button{background:#194849;color:white;border-radius:8px}
    #heller-scene #loading:not([hidden]){inset:0!important;height:100%!important;background:#dae6e6}
    #heller-scene #loading:not([hidden])>div{padding:12px 16px!important;backdrop-filter:blur(18px);background:#f6fbfae6!important;border-radius:13px!important;color:#162f34!important}
  `);
  const pressKey = event => {
    if (event.code === 'KeyK' && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.stopImmediatePropagation(); event.preventDefault();
      api.notice('כלי התצוגה נמצאים בתפריט הפרויקט');
    }
  };
  listen(doc, 'keydown', pressKey, true);
  let walkDoc;
  function skinWalk() {
    const d = walkFrame.contentDocument;
    if (!d?.getElementById('journey') || d === walkDoc) return;
    walkDoc = d;
    api.css(`
      body.walk-guest :is(header,footer,#scope,#touch-caption,.map-credit){display:none!important}
      body.walk-guest :is(#notice,#door-prompt,#map-card,#touch-move,#stick,#loading,#error){
        --ink:#194849;--paper:#f6fbfae8;--soft:#31535133}
      body.walk-guest #touch-move{left:max(14px,env(safe-area-inset-left));bottom:calc(124px + env(safe-area-inset-bottom));background:#f6fbfa91;border-color:#19484988}
      body.walk-guest #stick{background:#194849dc}
      body.walk-guest #door-prompt{left:auto;right:max(16px,env(safe-area-inset-right));bottom:calc(131px + env(safe-area-inset-bottom));transform:none;max-width:calc(100% - 160px)}
      body.walk-guest #door-button{background:#194849;color:white;border-radius:10px;padding:8px 13px}
      body.walk-guest #door-prompt small{border-radius:8px;color:#162f34;background:#f6fbfae8}
      body.walk-guest :is(#error,#loading){background:#dce9e9;color:#162f34}
      body.walk-guest :is(#notice,#map-card){backdrop-filter:blur(16px);border-radius:12px;background:#f6fbfadb;border:1px solid #ffffff90;box-shadow:0 4px 20px #08293317}
      body.walk-guest #map-card:not([hidden]){display:block;right:auto;top:150px;left:10px;width:171px;padding:6px}
      body.walk-guest #minimap{width:100%;height:auto}
      body.walk-guest #notice:not(:empty){top:22%;width:max-content;max-width:min(78vw,400px);bottom:auto}
      @media(max-width:860px),(max-height:530px){
       body.walk-guest #map-card:not([hidden]){left:auto;right:9px;top:calc(220px + env(safe-area-inset-top));width:134px}
       body.walk-guest #notice:not(:empty){top:42%;font-size:12px}
      }
      @media(min-width:691px){
       body.walk-guest #door-prompt{right:50%;transform:translateX(50%)}
      }
      @media(max-height:630px){
       body.walk-guest #map-card:not([hidden]){width:105px;top:auto;bottom:128px;right:10px;left:auto}
       body.walk-guest #map-card .map-title,body.walk-guest #location-detail{display:none}
       body.walk-guest #door-prompt{right:50%;transform:translateX(50%);bottom:129px}
       body.walk-guest #door-prompt small{display:none}
      }
      @media(min-width:610px) and (max-height:440px){
       body.walk-guest #map-card:not([hidden]){right:auto;left:calc(150px + env(safe-area-inset-left));bottom:auto;top:9px;max-height:none}
      }
    `,d);
    walkFrame.dataset.integrated = 'true';
    listen(d, 'keydown', e => {
      if (e.key === 'Escape' && !d.pointerLockElement) { e.preventDefault();api.close(); }
    });
    listen(d.defaultView, 'pagehide', () => { delete walkFrame.dataset.integrated; });
  }
  listen(walkFrame, 'load', skinWalk);
  skinWalk();
  win.dispatchEvent(new win.Event('resize'));

  // Refresh state owned by the hidden settings dialog without ever displaying
  // its separate interface. This also resolves whether the model has furniture.
  let settingsFor = '';
  function syncTools() {
    const panel = by('s7-tools'), settings = by('s7-settings');
    if (!settings?.onclick || !panel || !by('loading').hidden) return;
    const key = [doc.body.dataset.tab, text(by('view-title')), by('area-quick-select')?.value, by('floor-quick-select')?.value].join('|');
    if (settingsFor === key) return;
    settingsFor = key;
    settings.click();
    if (panel.open) panel.close();
  }
  // Use the model's own zoom handling so camera limits and the interaction
  // that stops a running orbit remain identical to scrolling on the canvas.
  function zoom(deltaY) {
    const canvas = doc.querySelector('#viewport canvas');
    const {x,y,width,height} = canvas.getBoundingClientRect();
    canvas.dispatchEvent(new win.WheelEvent('wheel', {
      deltaY, clientX:x+width/2, clientY:y+height/2, bubbles:true, cancelable:true
    }));
  }
  function cabinet(tab) {
    const qualitySelect = select('visual-quality', 'איכות');
    const furniture = by('s7-furnish');
    const controls = [qualitySelect];
    if (tab==='floors' && doc.querySelector('.fs-hotspot')) {
      controls.push(button('floor-labels','שמות אזורים',()=>doc.body.toggleAttribute('data-hide-labels'),
        !doc.body.hasAttribute('data-hide-labels')));
    }
    if (tab !== 'sections' && !furniture.disabled) controls.push(button('furniture', 'ריהוט', () => {
      furniture.click(); settingsFor=''; syncTools();
    },pressed(furniture)));
    if (['building','tour'].includes(tab) && exteriorView()) {
      const context = by('context-toggle');
      controls.push(button('surroundings','סביבת הבניין',()=>context.click(),context.checked,context.disabled));
    }
    if (!by('cutaway-mode').closest('.cutaway-control').hidden) controls.push(select('cutaway-mode','חשיפת פנים'));
    controls.push(button('zoom-in','קירוב',()=>zoom(-320)),button('zoom-out','הרחקה',()=>zoom(320)),
      button('clear-heller','מבט נקי',api.clean));
    return section('כלי תצוגה', ...controls);
  }
  function bookmarks() {
    return section('המבט שלי',
      button('save-heller','שמירת מבט',() => {by('s7-save').click();api.notice(text(by('s7-status')))}),
      button('s7-resume','פתיחת מבט שמור',() => {
        let saved;
        try { saved=win.localStorage.getItem('heller_present_bookmark'); } catch {}
        if (saved?.startsWith('?')) win.location.replace(new URL('./index.html'+saved,win.location.href));
        else api.notice('אין מבט שמור בדפדפן הזה');
      },undefined,by('s7-resume').disabled),
      proxy(by('s7-export'),'שמירת תמונה'));
  }
  function modes(tab) {
    return section('מעבר במודל',...[
      ['building','הבניין'],['floors','קומות'],['sections','חתך והפרדה'],['tour','סיור מודרך'],['walk','הליכה']
    ].filter(([id])=>id!==tab).map(([id,label])=>{
      const node=id==='sections'?by('s7-levels'):doc.querySelector('.tabs [data-tab="'+id+'"]');
      return button('to-'+id,label,()=>node.click());
    }));
  }
  function floorControls() {
    const options = [...doc.querySelectorAll('.fs-view-mode')].filter(node=>
      ['overview','inside','stack','plan'].includes(node.dataset.mode) && !node.hidden);
    const list = [
      section('בחירת קומה',select('floor-quick-select','מפלס'),select('area-quick-select','אזור')),
      section('מבט בקומה',...options.map(n=>proxy(n,caption(n),'floor-'+n.dataset.mode)),
        proxy(doc.querySelector('.fs-opposite'),'מבט נגדי','floor-opposite'),
        proxy(doc.querySelector('.fs-reset'),'כל הקומה','floor-reset'))
    ];
    const basement=doc.querySelector('.basement-controls');
    if (basement && !basement.hidden) {
      const levels = [...doc.querySelectorAll('.bc-all-levels,.bc-level')];
      list.splice(1,0,section('מרתפים',
        ...[...doc.querySelectorAll('.bc-layout-button')].map(n=>proxy(n,caption(n),'basement-'+n.dataset.layout)),
        optionsFor(levels,'basement-focus','מפלס'),
        range('basement-display-gap','מרווח',' מ׳')));
    }
    return list;
  }
  function exteriorView() {
    return text(doc.querySelector('#destinations [data-view="fit"]')).includes('הבניין השלם');
  }
  function buildingControls() {
    const scenes=[...doc.querySelectorAll('.experience-scene')];
    const cameras=[...doc.querySelectorAll('#destinations [data-view]')];
    const options = [];
    if (exteriorView()) {
      options.push(...scenes.map(n=>proxy(n,text(n.lastElementChild),'scene-'+n.dataset.scene)));
      options.push(proxy(by('cinematic-play'),text(by('cinematic-play').lastElementChild)));
    }
    if (cameras.length>1) options.push(optionsFor(cameras,'camera-choice','מצלמה'));
    return section('מבטים',...options);
  }
  function stackControls() {
    return section('חתך והפרדת קומות',
      select('s7-level','מפלס'),select('s7-bearing','כיוון'),
      range('s7-gap','מרווח',' מ׳'),range('s7-clip','עומק החתך','%'),
      proxy(by('s7-to-floor')),proxy(by('s7-stack-close'),'סגירת החתך'),
      {id:'levels-note',text:'14 מפלסים. ההפרדה להמחשה ומרתף 04 מוצג חלקית.'});
  }
  function tour() {
    const play=by('tour-play');
    const count=text(by('tour-count')).split('/').map(Number);
    return section(text(by('tour-title'))+' · '+count.join(' מתוך '),
      proxy(by('tour-prev'),'הקודם'),proxy(play,pressed(play)?'השהיה':'ניגון'),proxy(by('tour-next'),'הבא'));
  }
  function currentTitle(tab) {
    if (tab==='sections') return 'חתך והפרדת קומות';
    if (tab==='tour') return text(by('tour-title'));
    if (tab==='floors') {
      if (!doc.querySelector('.basement-controls')?.hidden && pressed(doc.querySelector('[data-mode="stack"]'))) return 'כל המרתפים';
      return [caption(by('floor-quick-select').selectedOptions[0]),caption(by('area-quick-select').selectedOptions[0])].filter(Boolean).join(' · ');
    }
    return text(by('view-title'));
  }
  function enteringWalk() {
    skinWalk();
    const d = walkFrame.contentDocument;
    if (walkDoc !== d || !d) return {ready:false,sections:[]};
    const el = id => by(id,d);
    const failed = !el('error').hidden;
    const ready = el('loading').hidden && !!d.body.dataset.station;
    if (!ready || failed) return {ready:failed,title:'סיור רגלי',sections:[],credit:attribution};
    const stops = [...d.querySelectorAll('[data-stop]')];
    const isTour = ['journey','guided','exterior-tour'].some(id=>pressed(el(id)));
    const transport=section(text(el('zone-label')),
      proxy(el('route-prev'),'הקודם'),button('journey',isTour?'עצירה':'סיור אוטומטי',()=>el('journey').click(),isTour,el('journey').disabled),proxy(el('route-next'),'הבא'));
    const modeItems = ['salon','from-entry','guided','exterior-tour'].filter(k=>!el(k).hidden).map(k=>proxy(el(k)));
    const qualityName=()=>text(el('quality')).split('·').pop().trim();
    const qualitySelector={id:'walk-quality',label:'איכות',
      options:quality.map(([value,label])=>({value,label})),
      value:quality.find(x=>x[1]===qualityName())?.[0] || 'balanced',
      run:v=>{
        const result=quality.find(x=>x[0]===v)?.[1];
        for(let i=0;i<quality.length && qualityName()!==result;i++)el('quality').click();
      }};
    const fine = d.defaultView.matchMedia('(pointer:fine)').matches;
    return {ready:true,title:'סיור רגלי',reset:()=>el('reset').click(),transport,credit:attribution,sections:[
      section('תחנות הליכה',...stops.map(n=>proxy(n,caption(n),'station-'+n.dataset.stop)),...modeItems),
      illumination(d,key=>{
        for(let i=0;i<lights.length && d.body.dataset.look!==key;i++)el('mood').click();
      }),
      section('כלי תצוגה',qualitySelector,proxy(el('map-toggle'),'מפת מיקום'),
        fine && proxy(el('look-lock'),'מבט חופשי'),button('walk-clean','מבט נקי',api.clean),
        proxy(by('leave-walk'),'חזרה לבניין')),
      section('איך מתקדמים',
        {id:'walk-instructions',text:fine?'גררו כדי להביט. להליכה השתמשו בחצים או במקשי WASD. ליד הדלת לחצו על E.':'הזיזו את העיגול להליכה וגררו על המודל כדי להביט. סמוך לדלת יופיע כפתור פתיחה.'},
        {id:'walk-note',text:'המעבר בין הקומות ישיר. עיצוב המבואה והחדרים להמחשה.'})
    ]};
  }
  api.set(() => {
    const tab = doc.body.dataset.tab;
    if (tab === 'walk') return enteringWalk();
    if (!by('viewer-error').hidden) return {ready:true,sections:[],title:'טעינת המודל'};
    if (!by('visual-quality') || !by('cutaway-mode') || doc.body.dataset.viewerReady!=='true')
      return {ready:false,sections:[]};
    // The section engine fills the level list before the meshes finish loading.
    // A selection at that point would be lost when its initial pose is applied.
    if (tab==='sections' && by('s7-stack').hidden) return {ready:false,title:'חתך והפרדה',sections:[]};
    syncTools();
    const sections=[];
    if (tab==='building') sections.push(buildingControls());
    if (tab==='sections') sections.push(stackControls());
    if (tab==='floors') sections.push(...floorControls());
    if (tab==='tour') sections.push(section('סיור מודרך',{id:'tour-detail',text:text(by('tour-text'))}));
    if (tab!=='sections') sections.push(illumination(doc,key=>setField(by('visual-look'),key)));
    sections.push(cabinet(tab),modes(tab),bookmarks());
    const title=currentTitle(tab);
    return {ready:true,title,sections,transport:tab==='tour'?tour():null,
      credit:['building','tour'].includes(tab)?attribution:'',
      reset:()=>{
        if(tab==='sections')setField(by('s7-bearing'),by('s7-bearing').value);
        else if(tab==='floors')doc.querySelector('.fs-reset').click();
        else by('fit').click();
      }
    };
  });
};

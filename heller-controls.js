// One entry point for the 08 exterior, registered levels and first-person route.
window.scenes.heller = function(api) {
  const {doc,win,listen,by,field,click,pressed,option} = api;
  const walkFrame = by('walk-frame');
  doc.body.setAttribute('data-hide-labels','');
  const credit = true;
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
  let walkDoc;
  function skinWalk() {
    const d = walkFrame.contentDocument;
    if (!d?.getElementById('journey') || d === walkDoc) return;
    walkDoc = d;
    // Wait for the walk script to initialise its native toggle before hiding it.
    let configured=false;
    const hideMap=()=>{
      if(configured||!d.body.dataset.station)return;
      configured=true;
      if(pressed(d.getElementById('map-toggle')))d.getElementById('map-toggle').click();
    };
    hideMap();
    const observer=new win.MutationObserver(hideMap);
    observer.observe(d.body,{attributes:true,attributeFilter:['data-station']});
    api.onCleanup(()=>observer.disconnect());
    api.css(`
      body.walk-guest :is(header,footer,#scope,#touch-caption,.map-credit){display:none!important}
      body.walk-guest :is(#notice,#door-prompt,#map-card,#touch-move,#stick,#loading,#error){
        --ink:#194849;--paper:#f6fbfae8;--soft:#31535133}
      body.walk-guest #touch-move{left:max(14px,env(safe-area-inset-left));bottom:calc(188px + env(safe-area-inset-bottom));background:#f6fbfa91;border-color:#19484988}
      body.walk-guest #stick{background:#194849dc}
      body.walk-guest #door-prompt{left:auto;right:max(16px,env(safe-area-inset-right));bottom:calc(188px + env(safe-area-inset-bottom));transform:none;max-width:calc(100% - 160px)}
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
      @media(max-height:630px) and (orientation:landscape){
       body.walk-guest #touch-move{bottom:135px}
       body.walk-guest #map-card:not([hidden]){width:105px;top:auto;bottom:128px;right:10px;left:auto}
       body.walk-guest #map-card .map-title,body.walk-guest #location-detail{display:none}
       body.walk-guest #door-prompt{right:50%;transform:translateX(50%);bottom:135px}
       body.walk-guest #door-prompt small{display:none}
      }
      @media(min-width:610px) and (max-height:440px){
       body.walk-guest #map-card:not([hidden]){right:auto;left:calc(150px + env(safe-area-inset-left));bottom:auto;top:9px;max-height:none}
      }
    `,d);
    walkFrame.dataset.integrated = 'true';
    listen(d, 'pointerdown', api.hideTools, true);
    listen(d, 'keydown', e => {
      if (e.key === 'Escape' && !d.pointerLockElement) { e.preventDefault();api.close(); }
    });
    listen(d.defaultView, 'pagehide', () => { delete walkFrame.dataset.integrated; });
  }
  listen(win, 'heller:painted', api.refresh);
  listen(walkFrame, 'load', skinWalk);
  skinWalk();
  win.dispatchEvent(new win.Event('resize'));

  // The native toolbar has shortcuts for other studies. Only allow the active tour.
  listen(win,'keydown',e=>{
    if (/^(Digit[1-5]|Key[KWFBL])$/.test(e.code) && !e.ctrlKey && !e.metaKey) e.stopImmediatePropagation();
  },true);
  const select = mode => {
    // The walk frees the exterior GPU context. Restore its saved pose, level
    // and area through the existing return path instead of resetting the floor.
    const prior=new URLSearchParams(win.location.search).get('from');
    if(doc.body.dataset.tab==='walk' && prior?.startsWith('?')
        && new URLSearchParams(prior).get('tab')===mode){
      click('leave-walk');
      return;
    }
    doc.querySelector('.tabs [data-tab="'+mode+'"]').click();
  };
  const light = () => field('visual-look','תאורה');
  const nameOf = node => node.textContent.split('—')[0].trim();
  const scene = id => doc.querySelector('[data-scene="'+id+'"]')?.click();
  function walking(){
    skinWalk();
    const d=walkFrame.contentDocument;
    const w=id=>d?.getElementById(id);
    const state={mode:'walk',select,credit,error:!!w('error')&&!w('error').hidden,
      ready:!!d && walkDoc===d && w('loading')?.hidden && !!d.body.dataset.station};
    if (!state.ready) return {...state,ready:false};
    const stops=[...d.querySelectorAll('[data-stop]')];
    const playing=['journey','guided','exterior-tour'].some(id=>pressed(w(id)));
    const toggle=()=>w('journey').click();
    const options=stops.map(n=>option(n.dataset.stop,nameOf(n)));
    const station=d.body.dataset.station;
    if(!options.some(o=>o.value===station))options.unshift(option(station,w('zone-label').textContent));
    return {...state, reset:()=>w('reset').click(), pause:()=>{if(playing)toggle()},
      hint:win.matchMedia('(pointer:coarse)').matches?'גררו כדי להביט והזיזו את העיגול כדי ללכת':'גררו כדי להביט והשתמשו בחצים כדי ללכת',
      controls:[
        {id:'stop',label:'תחנה',value:station,options,run:v=>stops.find(n=>n.dataset.stop===v)?.click()},
        {id:'journey',label:playing?'עצירה':'סיור מודרך',icon:playing?'pause':'play',run:toggle,disabled:w('journey').disabled}
      ],
      tools:[{id:'map',label:'מפת מיקום',active:pressed(w('map-toggle')),run:()=>w('map-toggle').click()}]};
  }
  return ()=>{
    const mode=doc.body.dataset.tab;
    if(mode==='walk')return walking();
    const state={mode,select,credit:mode==='building',error:!by('viewer-error').hidden,
      ready:doc.body.dataset.viewerReady==='true'&&by('loading').hidden,
      canvas:doc.querySelector('#viewport canvas')};
    if(!state.ready)return state;
    if(mode==='floors'){
      const floor=field('floor-quick-select','קומה',nameOf);
      const area=field('area-quick-select','אזור',nameOf);
      const plan=doc.querySelector('.fs-view-mode[data-mode="plan"]');
      const inside=doc.querySelector('.fs-view-mode[data-mode="inside"]');
      const controls=[floor];
      if(area.options.length>1)controls.push(area);
      if(inside&&!inside.hidden&&!inside.disabled)
        controls.push({id:'inside',label:pressed(inside)?'מבט מרחבי':'בתוך החלל',run:()=>doc.querySelector('.fs-view-mode[data-mode="'+(pressed(inside)?'overview':'inside')+'"]').click()});
      return {...state,reset:()=>doc.querySelector('.fs-reset').click(),controls,
        tools:[light(),{id:'labels',label:'שמות אזורים',active:!doc.body.hasAttribute('data-hide-labels'),run:()=>doc.body.toggleAttribute('data-hide-labels')},
          plan&&!plan.hidden&&{id:'plan',label:'מבט על',active:pressed(plan),run:()=>pressed(plan)?doc.querySelector('.fs-view-mode[data-mode="overview"]').click():plan.click()}].filter(Boolean)};
    }
    return {...state,reset:()=>scene('signature'),tools:[light()]};
  };
};

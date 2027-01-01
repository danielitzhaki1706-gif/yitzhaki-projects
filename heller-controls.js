// Exterior, optional camera orbit and registered levels of the same model.
window.scenes.heller = function(api) {
  const {doc,win,listen,by,field,click,pressed} = api;
  doc.body.setAttribute('data-hide-labels','');
  // Keep the original viewport, its hit targets and the attributed model. The
  // portal supplies all menus.
  doc.documentElement.id = 'heller-scene';
  api.css(`
    html#heller-scene,html#heller-scene body{margin:0!important;overflow:hidden!important;height:100%!important}
    #heller-scene#heller-scene body :is(header.topbar,.sidebar,.stage-heading,#floor-quickbar,
      #stage-footer,#thumbnail-strip,#experience-dock,.presentation-tools,.site-compass,
      .cutaway-control,.basement-controls,#s7-stack,#s7-tools,#osm-guest,.floor-studio>:not(.fs-hotspots)){
      display:none!important}
    #heller-scene#heller-scene body :is(.workspace,.stage,#viewport,.floor-studio,.fs-hotspots){
      position:absolute!important;inset:0!important;width:100%!important;height:100%!important;
      max-height:none!important;max-width:none!important;min-height:0!important;min-width:0!important;
      padding:0!important;margin:0!important;border:none!important;border-radius:0!important;
      box-shadow:none!important;transform:none!important}
    #heller-scene#heller-scene body :is(.workspace,.stage){display:block!important;overflow:hidden!important}
    #heller-scene#heller-scene body[data-hide-labels] .fs-hotspots{display:none!important}
    #heller-scene .floor-studio .fs-hotspot{color:#162f34!important;font-family:Assistant,Arial,sans-serif!important}
    #heller-scene .floor-studio .fs-hotspot-dot{background:#194849!important;border-color:#f6faf9!important}
    #heller-scene #viewer-error:not([hidden]){background:#f3f8f7;color:#162f34}
    #heller-scene #viewer-error button{background:#194849;color:white;border-radius:8px}
    #heller-scene #loading:not([hidden]){inset:0!important;height:100%!important;background:#dae6e6}
    #heller-scene #loading:not([hidden])>div{padding:12px 16px!important;backdrop-filter:blur(18px);background:#f6fbfae6!important;border-radius:13px!important;color:#162f34!important}
  `);
  listen(win, 'heller:painted', api.refresh);
  win.dispatchEvent(new win.Event('resize'));
  // Keep the embedded viewer on the controls available in the portal.
  listen(win,'keydown',e=>{
    if (/^(Digit[1-5]|Key[KFBL])$/.test(e.code) && !e.ctrlKey && !e.metaKey) e.stopImmediatePropagation();
  },true);
  const select = mode => {
    if(mode==='building'||mode==='floors')doc.querySelector('.tabs [data-tab="'+mode+'"]').click();
  };
  const light = () => field('visual-look','תאורה');
  const nameOf = node => node.textContent.split('—')[0].trim();
  const scene = id => doc.querySelector('[data-scene="'+id+'"]')?.click();
  return ()=>{
    const mode=doc.body.dataset.tab;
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
    const orbit = by('cinematic-play');
    const playing = pressed(orbit);
    const reduced = win.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const pause = ()=>{
      if(!pressed(orbit))return;
      if(reduced)scene('signature');
      else orbit.click();
    };
    const turn = {id:'orbit',label:reduced?'הזווית הבאה':'סיבוב אוטומטי',
      active:reduced?undefined:playing,run:()=>orbit.click()};
    return {...state,reset:()=>scene('signature'),pause,tools:[light(),turn]};
  };
};

// מזכרת בתיה · the embedded scene supplies cameras, movement and rendering only.
window.projectControls.mazkeret = function (api) {
  'use strict';
  const {doc, win} = api;
  const get = id => doc.getElementById(id);
  const pressed = id => get(id).getAttribute('aria-pressed') === 'true';
  const click = id => () => get(id).click();
  const go = id => win.controls07.go(id);
  const setValue = (id, value, event = 'change') => {
    const el = get(id);
    el.value = value;
    el.dispatchEvent(new win.Event(event, {bubbles:true}));
  };
  const grab = (id, label, run, active) => ({id, label, run, active});
  const select = (id, label, options, value, run) => ({id, label, options, value, run});
  const progress = (id, label) => {
    const el = get(id);
    return {id, label, min: +el.min, max: +el.max, step: +el.step || 0.1, value: +el.value, run: v => setValue(id, v, 'input')};
  };
  const zoom = deltaY => () => {
    const canvas = doc.querySelector('canvas');
    if (!canvas) return;
    canvas.dispatchEvent(new win.WheelEvent('wheel', {
      bubbles:true, cancelable:true, deltaY, clientX:win.innerWidth/2, clientY:win.innerHeight/2
    }));
  };
  api.hide('#hud,#walkpoints,#trip,#status,#dock,#edge,#bottom,#details07,#route07,#walk07,#time07,#rooms07,#warning07,#notice,#loading,#err');
  const model = win.EDITION[0].model;
  const transit = new Set(['service-tour', 'residential-walk', ...Object.keys(model.publicWalks), ...Object.keys(model.stationWalks)]);
  const cameras = [
    {value:'campus', label:'מבט פתיחה'},
    {value:'drive', label:'נסיעה לחניון'},
    {value:'flight', label:'טיסת רחפן'},
    ...model.presets.map(v => ({value:v.id, label:v.name}))
  ];
  const floors = cameras.filter(v => /^(floor20[2-7]|shop20[01]|cut[12]|roof-plan|explode|section)$/.test(v.value));
  const tours = cameras.filter(v => ['drive','flight'].includes(v.value) || transit.has(v.value));
  const sections = (list, active, placeholder) =>
    list.some(v => v.value === active) ? list : [{value:'', label:placeholder}, ...list];
  const choose = (id, label, list, current, placeholder) =>
    select(id, label, sections(list, current, placeholder), list.some(v=>v.value===current) ? current : '', v => { if(v) go(v); });
  const profiles = Array.from(get('profiles').options, option => ({
    value:option.value, label:option.textContent.split(' · ')[0]
  }));
  const light = Array.from(get('daylight').options, option => ({
    value:option.value, label:option.value==='day' ? 'יום' : option.textContent
  }));
  const rooms = Array.from(doc.querySelectorAll('#rooms07 [data-goto]'), b => ({
    value:b.dataset.goto, label:b.textContent
  }));
  const announce = () => {
    for (const name of ['warning07','notice']) {
      const el = get(name);
      if (!el.hidden && el.textContent) api.notice(el.textContent);
    }
  };
  const observer = new win.MutationObserver(announce);
  for (const id of ['warning07','notice']) observer.observe(get(id), {attributes:true, attributeFilter:['hidden'], childList:true});
  const update = () => api.refresh();
  win.addEventListener('tour:view', update);
  api.onCleanup(() => {
    observer.disconnect();
    win.removeEventListener('tour:view', update);
  });
  // Forward a held direction to the scene's own collision-aware walk loop.
  // Ordinary taps and keyboard activation still take a single short step.
  const host = api.frame.ownerDocument;
  const codes = {right:'KeyD', left:'KeyA', forward:'KeyW', back:'KeyS'};
  const events = new AbortController();
  const opts = {capture:true, signal:events.signal};
  let hold, suppressClickUntil = 0;
  function key(type, code) {
    if (doc.defaultView && !get('walk07').hidden) {
      doc.body.dispatchEvent(new win.KeyboardEvent(type, {code, bubbles:true, cancelable:true}));
    }
  }
  function release(e) {
    if (!hold || (e?.pointerId != null && hold.pointer !== e.pointerId)) return;
    clearTimeout(hold.timer);
    if (hold.started) {
      key('keyup', hold.code);
      suppressClickUntil = performance.now()+130;
    }
    hold = null;
  }
  host.addEventListener('pointerdown', e => {
    const button = e.target.closest(':is(#viewPlayback,#viewSections) [data-control^="step-"]');
    if (!button || !e.isPrimary || e.button !== 0) return;
    const code = codes[button.dataset.control.slice(5)];
    if (!code) return;
    release();
    button.setPointerCapture(e.pointerId);
    hold = {pointer:e.pointerId, code, timer:setTimeout(() => {
      hold.started = true;
      key('keydown', code);
    }, 200)};
  }, opts);
  for (const name of ['pointerup','pointercancel','lostpointercapture']) host.addEventListener(name, release, opts);
  host.defaultView.addEventListener('blur', release, {signal:events.signal});
  host.addEventListener('visibilitychange', release, opts);
  api.onCleanup(() => { release(); events.abort(); });
  const transport = (flying, moving, freeWalk) => {
    if (flying) {
      const isPlaying = get('flyToggle').dataset.playing === 'true';
      return {title:'טיסת רחפן', items:[
        progress('elapsed', get('timer').textContent),
        grab('toggleFlight', isPlaying ? 'השהיה' : 'ניגון', click('flyToggle')),
        grab('land', 'סיום טיסה', click('land'))
      ]};
    }
    if (moving) {
      const items = [
        progress('station', get('metric').textContent),
        grab('pause', get('pause').textContent, click('pause'))
      ];
      if (!get('direction').hidden) items.push(grab('direction', get('direction').textContent, click('direction')));
      items.push(grab('endTrip', get('drive').textContent, click('drive')));
      return {title:get('place').textContent, items};
    }
    if (freeWalk) return {
      title:'תנועה בחלל',
      items:['right','forward','back','left'].map((step,i) =>
        grab('step-'+step, ['ימינה','קדימה','אחורה','שמאלה'][i], () => {
          if (performance.now() >= suppressClickUntil) doc.querySelector('[data-step="'+step+'"]').click();
        })
      )
    };
  };
  api.set(() => {
    const state = doc.body.dataset;
    if (state.ready === 'error') return {
      ready:true, title:'המבט לא נטען', sections:[{
        title:'הצגת המודל', items:[grab('retry', 'ניסיון נוסף', () => win.location.reload()), grab('backToMap', 'חזרה למפה', api.close)]
      }]
    };
    if (state.ready !== 'yes') return {ready:false, sections:[]};
    const flying = !get('flight').hidden;
    const moving = !get('trip').hidden;
    const freeWalk = !get('walk07').hidden;
    const angle = get('angles').value;
    const current = flying ? 'flight' : angle !== '' ? model.presets[Number(angle)]?.id : moving ? 'drive' : 'campus';
    const selected = cameras.find(v => v.value === current);
    const cameraItems = [
      select('camera', 'זווית המבט', cameras, current, go),
      choose('floor', 'קומה או אזור', floors, current, 'קומות וחתכים'),
      choose('travel', 'מסלול', tours, current, 'סיורים ונסיעה')
    ];
    if (!moving && !flying) {
      cameraItems.push(grab('zoomIn','התקרבות',zoom(-115)), grab('zoomOut','התרחקות',zoom(115)));
      if (!get('turn').hidden && !get('turn').disabled) cameraItems.push(grab('spin','סיבוב',click('spin'),pressed('turn')));
    }
    const list = [
      {title:'תאורה', items:light.map(x =>
        grab('light-'+x.value, x.label, () => setValue('daylight',x.value), state.time === x.value)
      )},
      {title:'מבט במודל', items:cameraItems},
      {title:'כלי תצוגה', items:[
        grab('top','מבט על',()=>go('top'),current==='top'),
        grab('clay','מודל אפור',click('clay'),pressed('clay')),
        grab('furniture','ריהוט',click('furniture'),pressed('furniture')),
        grab('section','חתך אורך',()=>go('section'),current==='section'),
        grab('explode','הפרדת קומות',()=>go('explode'),current==='explode')
      ]},
      {title:'הדירה בקומה השנייה', items:rooms.map(x => grab(x.value,x.label,()=>go(x.value),current===x.value))},
      {title:'איכות תצוגה', items:[
        select('quality','איכות',profiles,get('profiles').value,v=>setValue('profiles',v)),
        grab('image','שמירת תמונה',click('save-image'))
      ]}
    ];
    return {
      ready:true,
      title:selected?.label || api.item.name,
      reset:() => go('campus'),
      credit:get('status').textContent.trim(),
      sections:list, transport:transport(flying,moving,freeWalk)
    };
  });
};

// The portal keeps one edition-07 campus in the frame. Floor cuts, furnished
// rooms and walking paths change the camera or visible layers of that campus.
window.scenes.mazkeret = function(api) {
  'use strict';
  const {doc,win,by,click,field,pressed,option,listen} = api;
  api.css(`
    body :is(#hud,#walkpoints,#trip,#status,#dock,#edge,#bottom,#details07,
      #route07,#walk07,#time07,#rooms07,#warning07,#notice,#loading,#err) {
      display:none!important
    }
  `);
  listen(win,'tour:view',api.refresh);
  listen(win,'keydown',e=>{
    if(e.key==='/'){e.preventDefault();e.stopImmediatePropagation()}
  },true);
  const observer = new win.MutationObserver(()=>{
    for (const id of ['warning07','notice']) {
      if(!by(id).hidden && by(id).textContent)api.notice(by(id).textContent);
    }
  });
  for(const id of ['warning07','notice']){
    observer.observe(by(id),{attributes:true,attributeFilter:['hidden'],childList:true});
  }
  api.onCleanup(()=>observer.disconnect());

  const levels = [
    option('cut2','חניון 2'),option('cut1','חניון 1'),
    option('shop200','קרקע · מסחר'),option('shop201','קומה 1 · מסחר'),
    option('floor202','קומה 2 · מגורים'),option('floor203','קומה 3 · מגורים')
  ];
  const areas = {
    shop200:[option('retail-east','חנות 05'),option('residential-hall','מבואת המגורים')],
    shop201:[option('retail-lift1','מבואת המעליות')],
    floor202:[option('core202','מעליות ומבואה'),option('room-living','סלון'),option('room-kitchen','מטבח'),
      option('room-bed','חדר שינה'),option('room-bath','חדר רחצה')],
    floor203:[option('lifts203','מבואת המעליות'),option('living203','סלון ומטבח'),
      option('bedroom203','חדר שינה'),option('terrace203','מרפסת')]
  };
  const routes = [option('residential-walk','כניסה למגורים'),option('court-walk','רחבת המסחר'),
    option('bridge-ride','עלייה בדרגנוע'),option('drive','ירידה לחניון')];
  // The source viewpoints assume an empty screen. Leave space for the floor
  // selector along the lower edge without changing the floor cut or target.
  const go=view=>{
    const preset=win.EDITION[0].model.presets.find(p=>p.id===view);
    if(!preset || preset.cut==null || win.innerWidth<win.innerHeight)return win.controls07.go(view);
    const original=preset.fov;
    const inset=win.innerHeight<530?1.62:win.innerHeight<700?1.29:1.16;
    preset.fov=360/Math.PI*Math.atan(inset*Math.tan(original*Math.PI/360));
    try{win.controls07.go(view)}finally{preset.fov=original}
  };
  const playing=()=>!by('trip').hidden&&pressed(by('pause'));
  const pause=()=>{if(playing())click('pause')};
  const tour=view=>{
    go(view);
    if(win.matchMedia('(prefers-reduced-motion: reduce)').matches)pause();
  };
  let lastFloor='floor202';
  const select=mode=>{
    if(mode==='walk')tour('residential-walk');
    else go(mode==='building'?'campus':lastFloor);
  };
  return ()=>{
    const state=doc.body.dataset;
    if(!win.controls07 || state.ready==='error'||state.viewReady==='error')return {error:true};
    if(state.ready!=='yes')return {ready:false};
    const angle=by('angles').value;
    const view=angle===''?(state.driving==='yes'?'drive':'campus'):win.EDITION[0].model.presets[+angle].id;
    const walking=!by('trip').hidden;
    const mode=walking?'walk':view==='campus'?'building':'floors';
    const controls=[], tools=[field('daylight','תאורה')];
    const main={mode,ready:true,credit:true,select,pause,controls,tools,reset:()=>go(view)};
    if(walking){
      const isPlaying=playing();
      controls.push({id:'route',label:'מסלול',value:view,options:routes,run:tour},
        {id:'pause',label:isPlaying?'השהיה':by('pause').textContent,icon:isPlaying?'pause':'play',run:()=>click('pause')});
      return {...main,reset:()=>tour(view),hint:'אפשר להשהות את הסיור או לבחור מסלול אחר.'};
    }
    if(mode==='floors'){
      const current=levels.find(x=>x.value===view||areas[x.value]?.some(a=>a.value===view));
      if(!current)return {error:true};
      lastFloor=view;
      controls.push({id:'level',label:'מפלס',value:current.value,options:levels,run:go});
      if(areas[current.value])controls.push({id:'area',label:'אזור',value:view,run:go,
        options:[option(current.value,'כל הקומה'),...areas[current.value]]});
      if(!by('walk07').hidden){
        for (const [step,label] of [['forward','צעד קדימה'],['back','צעד אחורה']]){
          tools.push({id:'step-'+step,label,run:()=>doc.querySelector('[data-step="'+step+'"]').click()});
        }
        return {...main,hint:'גררו כדי להביט סביב. במקלדת אפשר להתקדם בעזרת החצים.'};
      }
    }
    return {...main,canvas:doc.querySelector('canvas')};
  };
};

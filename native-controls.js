// Existing integrated models: choose a camera or a cut within the current scene.
// The alternative site viewers, gallery overlays and model quality switches are never mounted.
window.scenes.native = function nativeScene(api){
  'use strict';
  const {id,win,doc,by,option,field,click,pressed,listen,refresh}=api;
  const model=win.EDITION.find(p=>p.id===id).model;
  const rail=id==='rail';
  const floors={
    rehovot:[
      ['residential-arrival-threshold','מבואת המגורים'],
      ['first-north','קומת המגורים הראשונה'],['a3-suite','דירה A3 בקומה 2'],
      ['a100-lobby','מבואת המעליות בחניון'],
      ['garden-west','גינת הגג'],['roof','גג טכני'],
      ['b1','מרתף 1'],['b2','מרתף 2'],['b3','מרתף 3']
    ],
    gavim:[
      ['lobby','מבואת המעונות'],['lifts','מעליות'],['upper','כניסה עליונה לחניון'],
      ['deck-below','חתך החניון']
    ],
    rail:model.presets.filter(p=>p.floor).map(p=>[p.id,p.name])
  }[id];
  const routes={
    rehovot:[['east-entry-walk','מהרחוב לכניסה'],['drive','נסיעה לחניון']],
    gavim:[['residential-walk','מהרחבה למבואה'],['gavim-crossing-walk','מעבר החצייה'],['drive','נסיעה לחניון']],
    rail:[['walk','הליכה בקומה 4'],['drive','נסיעה לחניון']]
  }[id];
  const presets=new Map(model.presets.map((v,i)=>[v.id,String(i)]));
  const preferred={building:'',floors:rail?'L04':floors[0][0],walk:routes[0][0]};
  const reduced=win.matchMedia('(prefers-reduced-motion:reduce)');
  let mode='building',readLight,stopOnStart=false;
  if(rail)win.railNotice07=api.notice;
  else win.mainProjectControls({set:fn=>{readLight=fn}});
  function light(){
    if(rail)return field('light','תאורה');
    const times=readLight().sections[0].items;
    return {id:'light',label:'תאורה',value:times.find(x=>x.active)?.id,
      options:times.map(t=>option(t.id,t.label)),run:val=>times.find(t=>t.id===val).run()};
  }
  // Rail reports whether pause is engaged, the two campus engines report playback.
  const playing=()=>!by('trip').hidden&&pressed(by('pause'))!==rail;
  function pause(){
    if(playing())click('pause');
  }
  // A room is a view of its parent level. Only show places on the selected floor.
  const rooms={
    L00:[['room-lobby','קבלה'],['room-waiting','אזור ההמתנה']],
    L04:[['room-office','חלל העבודה'],['room-meeting','חדר הישיבות']]
  };
  let level=preferred.floors;
  function select(next,view=preferred[next]){
    if(rail&&next==='floors'&&floors.some(([key])=>key===view))level=view;
    pause();
    mode=next;
    preferred[mode]=view;
    stopOnStart=reduced.matches&&mode==='walk'&&!rail;
    if(!view){click('reset');return}
    if(view==='drive'&&!rail){
      click('reset');
      click('drive');
    }else{
      by('angles').value=presets.get(view);
      by('angles').dispatchEvent(new win.Event('change',{bubbles:true}));
    }
  }
  function selector(name,label,choices){
    return {id:name,label,value:preferred[mode],options:choices.map(([v,l])=>option(v,l)),
      run:view=>select(mode,view)};
  }
  listen(win,'tour:view',refresh);
  return ()=>{
    const data=doc.body.dataset;
    const state={mode,select,ready:data.ready==='yes'&&data.viewReady!=='loading'&&data.driving!=='loading',
      error:[data.ready,data.viewReady,data.driving].includes('error')};
    if(!state.ready||state.error)return state;
    const controls=[];
    if(mode==='floors'){
      const location=selector('level',id==='gavim'?'אזור':'מפלס',floors);
      if(rail)location.value=level;
      controls.push(location);
      if(rail&&presets.has('inside-'+level)){
        controls.push(selector('area','מבט',[
          [level,'כל הקומה'],['inside-'+level,'מבט מבפנים'],...(rooms[level]||[])
        ]));
      }
    }
    const traveling=mode==='walk'&&!by('trip').hidden;
    if(mode==='walk'){
      controls.push(selector('route','מסלול',routes));
      if(traveling){
        if(stopOnStart){pause();stopOnStart=false}
        const active=playing();
        const finished=+by('station').value>=+by('station').max-.01;
        controls.push({id:'play',label:active?'השהיה':finished?'מהתחלה':'המשך',
          icon:active?'pause':'play',run:()=>click('pause')});
      }
    }
    return {...state,controls,pause,tools:[light()],reset:()=>select(mode),
      credit:!!model.attribution,canvas:mode!=='walk'?doc.querySelector('body>canvas'):null,
      hint:traveling?'לחצו על השהיה כדי לעצור בדרך.':mode==='walk'?'גררו כדי להביט סביב. מקשי WASD מאפשרים תנועה בחדר.':''};
  };
};

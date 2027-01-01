/* The guest viewer owns navigation; the scene keeps ownership of all camera,
   lighting, section, floor and walking state. No extra WebGL scene or duplicate state. */
window.scenes.ness = function(api) {
  'use strict';
  const {doc,win} = api;
  const $ = id => doc.getElementById(id);
  if (!$('model-panel')) return;
  api.css(`
    #app .masthead, #app #sidebar, #app .view-header, #app .model-view-tools,
    #app .scene-controls, #app #view-pad, #app #walkbar, #app #studio, #app #stackbar,
    #app #cutbar, #app #still09, #app #still-note, #app #context-credit,
    #app #scene-caption, #app #exposure-note, #app .viewport-help, .skip-link {
      display:none!important
    }
    html,body,#app,#app .app-body,#app .main,#app #workspace,#app #model-panel,#app #viewport {
      margin:0!important;padding:0!important;inset:0!important;width:100%!important;
      height:100%!important;max-width:none!important;min-height:0!important;
      border:0!important;border-radius:0!important;overflow:hidden!important
    }
    #app #model-panel,#app #viewport {position:absolute!important}
    @font-face{font-family:GuestAssistant;src:url("../../../../fonts/Assistant-Variable.woff2");font-weight:200 800;font-display:swap}
    #app #level-names button,#app .section-label-text,#app .stage-message-inner {
      font-family:GuestAssistant,Heebo,Arial,sans-serif!important;color:#162f34;
      background:rgb(246 251 250/.91);border:1px solid #fff8;border-radius:8px;
      box-shadow:0 3px 15px #102c321b
    }
    #app #level-names button {font-weight:660;min-height:28px;font-size:14px}
    #app #level-names button:is(:hover,:focus-visible),#app #retry-button {
      background:#194849;color:white
    }
    #app .stage-message-inner {border-radius:13px;backdrop-filter:blur(16px)}
    #app #stage-message .stage-steps i {background:#194849}
    #app #stage-message .eyebrow {color:#365b60}
    @media(max-width:680px){#app #level-names button{font-size:12px;min-height:25px}}
  `);

  const {option,pressed,click,listen}=api;
  const nodes=()=>[...doc.querySelectorAll('#view-nav [data-view-id]')];
  const chosen=()=>nodes().find(n=>n.getAttribute('aria-current')==='true')?.dataset.viewId;
  const goto=id=>nodes().find(n=>n.dataset.viewId===id)?.click();
  let lastFloor='ground',walkOrigin;
  const zones={ground:['ground','lobby'],'floor-4':['floor-4','office-4','meeting-4']};
  const level=id=>Object.keys(zones).find(k=>zones[k].includes(id))||id;
  const short={ground:'קרקע',lobby:'לובי', 'meeting-4':'חדר ישיבות','office-4':'משרד'};
  const exterior=()=>{
    const shot=$('camera09');
    if([...shot.options].some(o=>o.value==='hero')){
      shot.value='hero';
      shot.dispatchEvent(new win.Event('change',{bubbles:true}));
    }else goto('full-building');
  };
  const select=mode=>{
    if(!$('walkbar').hidden && mode===walkOrigin){
      click('endwalk');
      return;
    }
    if(mode==='building')exterior();
    if(mode==='floors')goto(lastFloor);
    if(mode==='walk'){
      walkOrigin=chosen()==='full-building'?'building':'floors';
      click('walk');
    }
  };
  listen(win,'keydown',e=>{
    if(e.code==='KeyF'||e.code==='KeyK')e.stopImmediatePropagation();
  },true);
  function light(){
    const choices=['morning','day','golden','evening'];
    return {id:'light',label:'תאורה',value:choices.find(k=>pressed($(k+'-button')))||'day',
      options:choices.map(k=>option(k,$(k+'-button').textContent)),run:k=>click(k+'-button')};
  }
  function toggle(id,label){
    return {id,label,run:()=>{
      if(id==='labels-button'&&!pressed($(id))){
        if(!pressed($('roof-button'))&&!$('roof-button').disabled)click('roof-button');
        if(!pressed($('top-button')))click('top-button');
      }
      if(id==='top-button'&&pressed($(id)))click('focus08');
      else click(id);
    },active:pressed($(id)),disabled:$(id).disabled};
  }
  return ()=>{
    const view=chosen(), phase=$('app').dataset.state;
    const walk=!$('walkbar').hidden;
    const mode=walk?'walk':view&&view!=='full-building'?'floors':'building';
    // An initial floor overview uses its own cut geometry and requests no street context.
    const floorOnly=mode==='floors'&&view===level(view);
    const status={mode,select,ready:phase==='ready'&&!!view&&(floorOnly||$('app').dataset.siteReady==='ready'),
      error:phase==='error'||$('app').dataset.siteReady==='error',credit:!$('context-credit').hidden};
    if(!status.ready)return status;
    const base={...status,canvas:doc.querySelector('#viewport canvas'),tools:[light()],
      reset:()=>click('focus08')};
    if(walk){
      const stops=[...doc.querySelectorAll('#stops08 button')];
      const playing=$('playwalk').textContent.trim()==='עצירה';
      const current=stops.findIndex(b=>b.getAttribute('aria-current')==='step');
      const pause=()=>{if($('playwalk').textContent.trim()==='עצירה')click('playwalk')};
      const reset=()=>{
        pause();
        if(current===1&&!$('progress09').hidden){
          $('path09').value='0';
          $('path09').dispatchEvent(new win.Event('input',{bubbles:true}));
        }else click('focus08');
      };
      return {...base,pause,reset,
        hint:'בחרו תחנה או הפעילו את הסיור. בתחנת ההליכה אפשר להתקדם עם W ולחזור עם S.',
        controls:[
          {id:'station',label:'תחנה',options:stops.map((n,i)=>option(String(i),n.title)),
            value:String(current),run:v=>{pause();stops[+v].click()}},
          {id:'playwalk',icon:playing?'pause':'play',label:playing?'עצירה':'ניגון',run:()=>click('playwalk')},
          {id:'step',label:current===stops.length-1?'סיום':'הבא',run:()=>{pause();click('walknext')}}
        ]};
    }
    if(mode==='building')return {...base,reset:exterior};
    lastFloor=view;
    const floor=level(view);
    const options=nodes().filter(n=>/^(ground|floor-\d|basement-\d|technical-roof|upper-roof)$/.test(n.dataset.viewId)&&!n.disabled)
      .map(n=>option(n.dataset.viewId,short[n.dataset.viewId]||n.querySelector('strong').textContent.split(' · ')[0]));
    const controls=[{id:'level',label:'קומה',options,value:floor,run:goto}];
    if(zones[floor]){
      controls.push({id:'area',label:'אזור',value:view,run:goto,
        options:zones[floor].map(k=>option(k,k===floor?'כל הקומה':short[k]))});
    }
    if(!/roof|basement/.test(floor)){
      base.tools.push(toggle('roof-button',pressed($('roof-button'))?'סגירת התקרה':'פתיחת התקרה'),
        toggle('labels-button','שמות אזורים'),toggle('walls-button','חשיפת פנים'));
    }
    base.tools.push(toggle('top-button','מבט על'));
    base.tools=base.tools.filter(x=>!x.disabled);
    return {...base,controls};
  };
};

/* The guest viewer owns navigation; the scene keeps ownership of all camera,
   lighting, section, floor and walking state. No extra WebGL scene or duplicate state. */
window.projectControls['ness-ziona'] = function(api) {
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

  const visible = id => !$(id).hidden;
  const text = id => $(id).textContent.trim();
  const active = id => $(id).getAttribute('aria-pressed')==='true';
  const ready = () => $('app').dataset.state==='ready';
  const press = id => {
    if(id!=='still09' && visible('image09')) $('still09').click();
    $(id).click();
  };
  const button = (id,label=text(id),options={}) => ({
    id, label, disabled:$(id).disabled, active:active(id),
    run:()=>press(id), ...options
  });
  const change = (id,event) => value => {
    if(visible('image09')) press('still09');
    $(id).value=value;
    $(id).dispatchEvent(new win.Event(event,{bubbles:true}));
  };
  const menu = (id,label) => ({
    id,label, value:$(id).value,
    options:[...$(id).options].map(x=>({value:x.value,label:x.textContent.split(' · ')[0],disabled:x.disabled})),
    run:change(id,'change')
  });
  function choose(id,label,selector,attribute,getLabel) {
    const els = [...doc.querySelectorAll(selector)].filter(el=>!el.disabled);
    const options = els.map((el,i)=>({value:String(i),label:getLabel(el)}));
    const current = els.findIndex(el=>['true','step'].includes(el.getAttribute(attribute)));
    if(current===-1)options.unshift({value:'',label:'בחירה',disabled:true});
    return {id,label,options,value:current===-1?'':String(current),run:value=>{
      if(value!=='' && els[+value]) {
        if(visible('image09')) press('still09');
        els[+value].click();
      }
    }};
  }
  const range = (id,label,suffix='') => ({
    id,label,suffix,value:+$(id).value,min:+$(id).min,max:+$(id).max,step:+$(id).step||1,
    run:change(id,'input')
  });
  // The source opens its own side sheet when arriving via the levels shortcut.
  // Close that sheet so keyboard navigation and camera fitting stay available.
  const closeMap=()=>{if($('sidebar').classList.contains('open')) $('nav-toggle').click()};
  const mapObserver = new win.MutationObserver(closeMap);
  mapObserver.observe($('sidebar'),{attributes:true,attributeFilter:['class']});
  api.onCleanup(()=>mapObserver.disconnect());
  closeMap();
  const reset=()=>{
    if(visible('stackbar')||active('explode')) press('stack-close');
    if(visible('cutbar')) press('cut-close');
    press('focus08');
  };
  let initialFeature=api.item.feature;
  api.set(()=>{
    const state=$('app').dataset.state;
    const credit=visible('context-credit')?'© OpenStreetMap contributors':'';
    if(!ready())return {
      title:api.item.name,
      ready:!['initializing','loading'].includes(state),
      credit, sections:[]
    };
    if(initialFeature){
      const key=initialFeature;initialFeature=null;
      const light=document.body.dataset.light;
      if(light && $(light+'-button')&&!active(light+'-button'))press(light+'-button');
      if((key==='roof'||key==='labels')&&!active('roof-button'))press('roof-button');
      if(key==='labels'){
        if(!active('labels-button'))press('labels-button');
        if(!active('top-button'))press('top-button');
      }
      if(key==='walls'&&!active('walls-button'))press('walls-button');
    }
    const walk=visible('walkbar'), rail=walk&&visible('progress09'), cut=visible('cutbar');
    const stacked=visible('stackbar'), stacking=active('explode')&&!stacked;
    const sections=[];
    let transport;
    if(walk) {
      const items=[choose('station','תחנה','#stops08 button','aria-current',el=>el.title)];
      if(rail)items.push(button('minus09','צעד אחורה'),button('plus09','צעד קדימה'));
      items.push(button('endwalk','סיום הסיור'));
      sections.push({title:'מסלול ההליכה',items});
      const controls=[];
      if(rail)controls.push(range('path09','התקדמות'));
      controls.push(button('walkprev'),button('playwalk',text('playwalk'),{active:text('playwalk')==='עצירה'}),button('walknext'));
      transport={title:text('walktitle')+(rail?' · '+text('walkinfo'):''),items:controls};
    } else if(cut) {
      transport={title:'חתך אנכי',items:[range('cutdepth','עומק','%'),button('cutaxis','שינוי כיוון'),button('cut-close')]};
    } else if(stacked) {
      transport={title:'הפרדת קומות',items:[range('spread','רווח',' מ׳'),button('stack-close')]};
    } else if(stacking) {
      transport={title:text('explode-state')||'טעינת המפלסים',items:[button('explode','ביטול')]};
    }
    sections.push({title:'תאורה',items:['morning','day','golden','evening'].map(s=>button(s+'-button'))});
    const zone=choose('area','קומה או אזור','#view-nav [data-view-id]','aria-current',el=>el.querySelector('strong').textContent);
    const presets=choose('camera','זווית המבט','#camera-presets button','aria-pressed',el=>el.textContent);
    const cameras=stacked?[choose('level','בחירת קומה','#level-names button','aria-current',el=>el.title||el.textContent)]:[zone];
    if(presets.options.length>1&&!stacked&&!stacking)cameras.push(presets);
    cameras.push(menu('camera09','מבטים נבחרים'));
    if(visible('still09')&&!walk&&!cut&&!stacked&&!stacking)cameras.push(button('still09'));
    if(!stacked&&!stacking)cameras.push(button('nearer','קירוב'),button('farther','הרחקה'));
    sections.push({title:'מבט במודל',items:cameras});
    const controls=[];
    if(!stacking&&!stacked)controls.push(button('top-button'),button('roof-button'),button('labels-button'),button('walls-button'));
    controls.push(button('furnish',text('furnish'),{active:!active('furnish')}));
    if(!stacking)controls.push(button('cut','חתך אנכי'),button('explode','הפרדת קומות'));
    if(!walk)controls.push(button('walk','סיור והליכה'));
    if(!stacking&&!stacked&&visible('exposure-note'))controls.push({id:'exposureInfo',text:text('exposure-note')});
    sections.push({title:'כלי תצוגה',items:controls});
    const quality=[menu('quality','איכות')];
    if(text('quality-note'))quality.push({id:'qualityInfo',text:text('quality-note')});
    if(text('extras-state'))quality.push({id:'extrasInfo',text:text('extras-state')});
    if(!stacking&&text('explode-state'))quality.push({id:'stackInfo',text:text('explode-state')});
    if(!stacked&&!stacking&&visible('scene-caption')) {
      const elevation=visible('elevation')?' · '+text('elevation'):'';
      quality.push({id:'modelInfo',text:text('model-caption')+elevation});
    }
    sections.push({title:'איכות תצוגה',items:quality});
    const title=visible('image09')?text('still-note'):stacked?'הפרדת קומות':cut?'חתך אנכי':walk?text('walktitle'):text('view-title');
    return {ready:true, title, credit, reset, sections, transport};
  });
};

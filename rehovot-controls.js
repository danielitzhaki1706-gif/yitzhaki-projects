/* The published floor viewer shares the same origin. Project files and sheets stay out of the UI. */
window.projectControls.rehovot = api=>{
 const {doc,win}=api;
 const get=id=>doc.getElementById(id);
 const push=id=>()=>get(id)?.click();
 const button=(id,label)=>({id,label,active:get(id)?.hasAttribute('aria-pressed')?get(id).getAttribute('aria-pressed')==='true':undefined,run:push(id)});
 const select=(id,label)=>{
  const field=get(id);
  return {id,label,value:field.value,options:[...field.options].map(x=>({value:x.value,label:x.text})),run:v=>{
    field.value=v;field.dispatchEvent(new win.Event('change',{bubbles:true}));
  }};
 };
 api.css(`
  html,body,#stage,main,#canvas{position:fixed!important;inset:0!important;width:100%!important;height:100%!important;margin:0!important;padding:0!important;max-width:none!important;overflow:hidden!important;display:block!important;border:0!important}
  #canvas{z-index:1}
  body>header,.mast,.camera-tools,.scene-controls,.hud-top,.hud-bottom,#tools,#eliteActive,#guide,#compass,#plan,#status,footer,.viewport-help,#walk-bar,#tourDialog,#galleryDialog{display:none!important}
  #walkPad:not([hidden]){bottom:18px!important;left:12px!important;right:auto!important;z-index:2!important;background:#eff7f4df!important;color:#162f34!important;border-radius:13px!important}
  #walkPad button{background:#194849!important;color:#fff!important;border-radius:8px!important}
 `);
 api.set(()=>{
  const clip=get('clipHeight');
  const levels=[];
  if(!get('plotLabel')?.hidden&&get('plot')?.options.length)levels.push(select('plot','מגרש'));
  if(!get('levelLabel')?.hidden&&get('level')?.options.length)levels.push(select('level','קומה'));
  const buttons=[button('top','מבט על'),button('cut','חתך אופקי')];
  if(get('walk')&&!get('walk').hidden)buttons.push(button('walk','סיור רגלי'));
  if(get('inside')&&!get('inside').hidden)buttons.push(button('inside','מבט מבפנים'));
  if(get('ink')&&!get('ink').hidden)buttons.push(button('ink','קווי הקומה'));
  if(clip&&!get('clipLabel').hidden)buttons.push({id:'clipHeight',label:'גובה החתך',min:clip.min,max:clip.max,step:clip.step||.1,suffix:' מ׳',value:clip.value,run:v=>{clip.value=v;clip.dispatchEvent(new win.Event('input',{bubbles:true}))}});
  return {title:'כלי הקומה',reset:push('reset'),ready:!!doc.querySelector('canvas')&&get('status')?.hidden!==false,
   sections:[{title:'מגרשים ומפלסים',items:levels},{title:'אפשרויות המבט',items:buttons}]};
 });
};

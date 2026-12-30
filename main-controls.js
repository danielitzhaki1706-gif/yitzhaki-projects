/* Bind to the live scene after its original daylight, shadows and camera have been set. */
(() => {
 'use strict';
 const $=id=>document.getElementById(id);
 let clock='day',rig=null;
 const looks={
  morning:[0xffe5c8,0xdce9ff,0xffd5be,.85,.94,.95, .77,.73],
  golden:[0xffba79,0xbacde8,0xffad6d,1.07,.76,.77, -.94,.46],
  evening:[0xffcc96,0x91ade5,0x192947,.42,.54,.52,-.8,.29]
 };
 window.bindProjectLighting=({scene,renderer,sky,sun,controls,camera,draw})=>{
  const base={sun:sun.color.clone(),sky:sky.color.clone(),ground:sky.groundColor.clone(),
   sunLux:sun.intensity,skyLux:sky.intensity,env:scene.environmentIntensity,
   background:scene.background?.isColor?scene.background.clone():null,position:sun.position.clone(),
   fog:scene.fog?.color.clone(),exposure:renderer.toneMappingExposure};
  // The horizon is part of the cube map. Blend it and distance haze in the same
  // colour space so the seam stays invisible. Reuse the six canvases on changes.
  const cube=scene.background?.isCubeTexture?scene.background:null;
  const original=cube?.image;
  let tinted;
  function atmosphere(tone,amount){
   if(!original||!original.every(f=>f?.getContext))return;
   if(amount){
    tinted??=original.map(f=>{const c=document.createElement('canvas');c.width=f.width;c.height=f.height;return c});
    const hex='#'+tone.toString(16).padStart(6,'0');
    tinted.forEach((face,index)=>{
     const c=face.getContext('2d');c.globalAlpha=1;c.drawImage(original[index],0,0);
     c.fillStyle=hex;c.globalAlpha=amount;c.fillRect(0,0,face.width,face.height);
    });
    if(base.fog&&scene.fog){
     const rgb=base.fog.getHex();
     const mix=i=>Math.round(((rgb>>i)&255)*(1-amount)+((tone>>i)&255)*amount);
     scene.fog.color.setHex((mix(16)<<16)|(mix(8)<<8)|mix(0));
    }
   }
   cube.image=amount?tinted:original;cube.needsUpdate=true;
  }
  rig={light(key){
   if(key==='day'){
    atmosphere(0,0);
    sun.color.copy(base.sun);sky.color.copy(base.sky);sky.groundColor.copy(base.ground);
    sun.position.copy(base.position);sun.intensity=base.sunLux;sky.intensity=base.skyLux;
    scene.environmentIntensity=base.env;renderer.toneMappingExposure=base.exposure;
    if(base.fog&&scene.fog)scene.fog.color.copy(base.fog);
    if(base.background&&scene.background?.isColor)scene.background.copy(base.background);
   }else{
    const [warm,cool,tone,beam,fill,ambient,x,y]=looks[key];
    sun.color.setHex(warm);sky.color.setHex(cool);sky.groundColor.copy(base.ground).lerp(sun.color,.18);
    sun.position.set(x,y,.5).normalize().multiplyScalar(base.position.distanceTo(sun.target.position)).add(sun.target.position);
    sun.intensity=base.sunLux*beam;sky.intensity=base.skyLux*fill;
    scene.environmentIntensity=base.env*ambient;renderer.toneMappingExposure=base.exposure*(key==='evening'?.79:1);
    if(base.background&&scene.background?.isColor){
     scene.background.setHex(tone);if(scene.fog)scene.fog.color.setHex(tone);
    }else atmosphere(tone,{morning:.21,golden:.43,evening:.68}[key]);
   }
   sun.updateMatrixWorld();renderer.shadowMap.needsUpdate=true;sun.shadow.needsUpdate=true;draw();clock=key;
   document.body.dataset.light=key;
  },top(){
   if(!controls.enabled)return;
   const radius=camera.position.distanceTo(controls.target);
   camera.position.copy(controls.target);camera.position.y+=radius;camera.position.z+=.1;controls.update();draw();
  },enabled:()=>controls.enabled};
 };
 function set(select,value){select.value=value;select.dispatchEvent(new Event('change',{bubbles:true}))}
 const choose=(select,label)=>({id:select.id,label,value:select.value,options:Array.from(select.options,x=>({value:x.value,label:x.text})),run:v=>set(select,v)});
 window.mainProjectControls=api=>{
  const rail=window.liveSite.id==='rail';
  const meta=window.PORTFOLIO[window.liveSite.id];
  api.set(()=>{
   const groups=[];
   const selected=rail?$('light')?.value:clock;
   const times=['בוקר','יום','שעת זהב','ערב'].map((label,i)=>{
    const key=(rail?['morning','day','gold','night']:['morning','day','golden','evening'])[i];
    return {id:'time-'+key,label,active:selected===key,disabled:rail?!$('light'):!rig,run:()=>rail?set($('light'),key):rig.light(key)};
   });
   groups.push({title:'תאורה',items:times});
   const viewpoint=[{id:'resetMain',label:'איפוס מבט',run:()=>$('recenter').click()}];
   if(!rail)viewpoint.push({id:'above',label:'מבט על',disabled:!rig?.enabled(),run:()=>rig.top()});
   viewpoint.push({id:'clean',label:'מבט נקי',run:api.clean});
   for(const id of ['surround','streetmap']){
    const el=$(id);
    if(el&&!el.hidden)viewpoint.push({id,label:el.textContent,active:el.getAttribute('aria-pressed')==='true',run:()=>el.click()});
   }
   groups.push({title:'מבט במודל',items:viewpoint});
   if(rail&&$('groups07')){
    groups.push({title:'שכבות תצוגה',items:[...$('groups07').querySelectorAll('input')].map(el=>({id:el.id,label:el.parentElement.textContent,active:el.checked,run:()=>el.click()}))});
   }
   // Present the shortcuts in the office floor where the labels and cutaway can be seen.
   const office=window.liveSite.id==='ness-ziona'?meta.actions.findIndex(a=>a.view.endsWith('?view=floor-4')):-1;
   if(office>=0){
    groups.push({title:'קומת המשרדים · קומה 4',items:[
     ['roof','פתיחת גג'],['labels','שמות אזורים'],['walls','חשיפת פנים']
    ].map(([key,label])=>({id:'office-'+key,label,run:()=>window.openProjectAction(office,key)}))});
   }
   const extra=(meta.actions||[]).map((a,i)=>({id:'special-'+i,label:a.name,run:()=>window.openProjectAction(i)}));
   if(extra.length)groups.push({title:'מבטים וסיורים',items:extra});
   groups.push({title:'איכות תצוגה',items:[choose($('quality'),'רמת פירוט'),{text:'התאורה להמחשה.'}]});
   return {title:'כלי המודל',reset:()=>$('reset').click(),sections:groups};
  });
 };
})();

// Local saved view. Read only catalog keys and finite poses from a deep link.
const $=id=>document.getElementById(id),key='heller_present_bookmark';
const quality=['auto','low','balanced','high','ultra'],look=['daylight','morning','golden','twilight'];
const stations=['ground','office','meeting','lobby','foyer','reception','salon'];
export function studioGallery(){}
export function cleanQuery(q){
 const selected=(field,entries,defaultValue)=>entries.includes(q.get(field))?q.get(field):defaultValue;
 const pose=(q.get('pose')||'').split(',').map(Number);
 return{
  quality:selected('quality',quality,'auto'),look:selected('look',look,'daylight'),furniture:q.get('furniture')!=='0',
  station:selected('station',stations,'ground'),
  pose:pose.length===11&&pose.every(v=>Number.isFinite(v)&&Math.abs(v)<1500)&&pose[6]>8&&pose[6]<120&&pose[7]>.15&&pose[7]<8&&Math.abs(pose[8])<.5&&Math.abs(pose[9])<.5&&pose[10]>=.01&&pose[10]<=1&&Math.hypot(...pose.slice(0,3).map((v,i)=>v-pose[3+i]))>.1?pose:null
 };
}
export function studioTools({capture,read,onLook,onQuality,onProps,onClean,onSection,onWalk}){
 const panel=$('s7-tools'),status=$('s7-status');
 function address(){
  const d=read(),s=d.state,q=new URLSearchParams({tab:s.tab});
  if(s.tab==='floors'){
   q.set('floor',d.floor);q.set('area',s.area);q.set('view',s.floorPresentation);
  }else if(s.tab==='sections'){
   for(const k of ['floor','gap','clip','bearing'])if(d.sections?.[k]!=null)q.set(k,d.sections[k]);
  }else if(s.tab==='tour')q.set('step',s.tour+1);
  else if(s.tab==='gallery')q.set('library',d.studio?'studio':'archive');
  else if(s.tab==='walk')q.set('station',d.station);
  else if(s.tab==='building'){
   if(d.scene)q.set('scene',d.scene);else{q.set('model',s.mode);if(Number.isInteger(s.view))q.set('camera',s.view);}
  }
  if(d.pose&&!['gallery','walk','sections'].includes(s.tab)){
   q.set('pose',d.pose.map(v=>Number(v.toFixed(6))).join(','));
   if(d.cutaway)q.set('reveal',d.cutaway);
  }
  if(d.quality!=='auto')q.set('quality',d.quality);if(d.look!=='daylight')q.set('look',d.look);
  if(!d.furniture)q.set('furniture','0');if(!d.surroundings)q.set('site','0');
  if(new URLSearchParams(location.search).has('qa'))q.set('qa','1');return new URL('./index.html?'+q,location.href);
 }
 let saved='';
 const update=()=>{
  const d=read();$('s7-look').value=d.look;$('s7-quality').value=d.quality;
  $('s7-furnish').textContent=d.furniture?'הסתרת ריהוט':'הצגת ריהוט';
  $('s7-furnish').setAttribute('aria-pressed',String(d.furniture));
  $('s7-furnish').disabled=!d.count||['sections','gallery','walk'].includes(d.state.tab);
  $('s7-clean').disabled=['gallery','walk','sections'].includes(d.state.tab);
  $('s7-export').disabled=['gallery','walk'].includes(d.state.tab);
  $('s7-look').disabled=['sections','gallery','walk'].includes(d.state.tab);
  $('s7-quality').disabled=['gallery','walk'].includes(d.state.tab);
  try{saved=localStorage.getItem(key)||'';}catch{}
  $('s7-resume').disabled=!saved;
 };
 $('s7-settings').onclick=()=>{update();status.textContent='השמירה בדפדפן הזה בלבד. האור וגמרי החדרים להמחשה.';panel.showModal();};
 $('s7-dismiss').onclick=()=>panel.close();
 $('s7-look').onchange=e=>{onLook(e.target.value);panel.close();};
 $('s7-quality').onchange=e=>{onQuality(e.target.value);panel.close();};
 $('s7-furnish').onclick=()=>{onProps(!read().furniture);panel.close();};
 $('s7-clean').onclick=()=>{panel.close();onClean();};
 $('s7-export').onclick=()=>{panel.close();capture();};
 $('s7-stack-open').onclick=()=>{panel.close();onSection();};
 $('s7-go-walk').onclick=()=>{panel.close();onWalk();};
 $('s7-levels').onclick=onSection;
 $('s7-save').onclick=()=>{
  try{localStorage.setItem(key,address().search);update();status.textContent='המבט נשמר בדפדפן, כולל התאורה, הריהוט והמיקום.';}
  catch{status.textContent='הדפדפן חסם שמירה מקומית.';}
 };
 $('s7-resume').onclick=()=>{if(saved.startsWith('?'))location.assign('./index.html'+saved);};
 panel.addEventListener('click',event=>{if(event.target===panel){const r=panel.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)panel.close();}});
 return {address};
}

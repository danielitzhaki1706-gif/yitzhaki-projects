(() => {
 'use strict';
 const $ = id => document.getElementById(id);
 const css = document.createElement('link');
 css.rel = 'stylesheet';
 css.href = new URL('rail-ui.css',document.currentScript.src).href;
 document.head.appendChild(css);
 const model=window.EDITION.find(p=>p.id==='rail').model;
 $('quality').replaceChildren();
 for(const [id,name] of Object.entries({low:'חסכונית',medium:'רגילה',high:'גבוהה',ultra:'גבוהה מאוד',cinematic:'קולנועית'})){
    $('quality').add(new Option(name,id));
 }
 const title=$('loading').querySelector('span');
 if(title)title.id='load08';
 else{const status=document.createElement('span');status.id='load08';$('loading').append(status)}
 const template=document.createElement('template');
 template.innerHTML="<div id=\"light07\">\n <label for=\"light\">שעת היום</label><select id=\"light\"><option value=\"morning\">בוקר</option><option value=\"day\">יום</option><option value=\"gold\">שקיעה</option><option value=\"night\">לילה</option></select>\n <fieldset id=\"groups07\"><legend>שכבות תצוגה</legend>\n <label><input type=\"checkbox\" id=\"props\" checked>ריהוט ותאורה מוצעים</label>\n <label><input type=\"checkbox\" id=\"skin07\" checked>מעטפת זכוכית</label>\n <label><input type=\"checkbox\" id=\"trees07\" checked>צמחייה</label>\n <label><input type=\"checkbox\" id=\"life08\" checked>עצי סביבה, שמשיות ודמויות</label>\n <label><input type=\"checkbox\" id=\"city07\" checked>הקשר עירוני רחב</label>\n </fieldset>\n <p>התאורה, הצמחייה, הדמויות והריהוט להמחשה. בחירת אור משנה את מראה הסצנה ואינה חישוב של מיקום השמש.</p></div><div id=\"tools07\" aria-label=\"כלי מודל\">\n <button id=\"route\" aria-expanded=\"false\" class=\"glass\"><svg aria-hidden=\"true\" viewBox=\"0 0 24 24\"><circle cx=\"5\" cy=\"6\" r=\"3\"/><circle cx=\"19\" cy=\"18\" r=\"3\"/><path d=\"M8 6h9a3 3 0 010 6H7a3 3 0 000 6h9\"/></svg><span>מסלולי ביקור</span></button>\n <button id=\"study\" aria-expanded=\"false\" class=\"glass\"><svg aria-hidden=\"true\" viewBox=\"0 0 24 24\"><path d=\"M2 7 12 2l10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5\"/></svg><span>חתך וקומות</span></button>\n</div>\n<nav id=\"stations\" aria-label=\"תחנות ביקור\" hidden>\n <label id=\"chooseRoute\"><select id=\"visit08\" aria-label=\"מסלול הביקור\">\n  <option value=\"0\">מהרחוב למשרד</option>\n  <option value=\"1\">מעטפת וגג</option>\n  <option value=\"2\">גישה וקומות</option>\n </select><output id=\"stopNumber08\" dir=\"ltr\"></output></label>\n <button id=\"lastStop\" data-i=\"right\" title=\"תחנה קודמת\" aria-label=\"תחנה קודמת\"></button>\n <div id=\"stops\"></div>\n <button id=\"nextStop\" data-i=\"left\" title=\"תחנה הבאה\" aria-label=\"תחנה הבאה\"></button>\n <button id=\"leave\" data-i=\"x\" title=\"סיום הביקור\" aria-label=\"סיום הביקור\"></button>\n</nav>\n<section id=\"analyse\" class=\"glass\" hidden>\n <div class=\"modes\"><button data-stage=\"section\">חתך אנכי</button><button data-stage=\"explode\">פירוק</button><button data-stage=\"phase-a\">חתך אופקי</button><button id=\"hideStudy\" data-i=\"x\" aria-label=\"סגור\"></button></div>\n <label id=\"level07\"><span>תצוגת קומה</span><select aria-label=\"תצוגת קומה\" id=\"levelSelect\"></select></label>\n <label id=\"plane07\" hidden><span id=\"vary07\"></span><input type=\"range\" id=\"slice\" min=\"-43\" max=\"1\" value=\"-16\" step=\".25\" aria-label=\"מישור חיתוך\"><input type=\"range\" id=\"gap\" min=\"0\" max=\"12\" value=\"6\" step=\".25\" aria-label=\"מרווח בין מפלסים\"><input type=\"range\" id=\"rise\" min=\"-15\" max=\"72\" value=\"24.5\" step=\".25\" aria-label=\"גובה החתך\"><output id=\"value07\"></output></label>\n</section>\n<aside id=\"locator08\" class=\"glass\" hidden>\n <button title=\"הגדלת מפת ההתמצאות\" aria-label=\"הגדלת מפת ההתמצאות\" aria-pressed=\"false\" id=\"locatorSize08\">\n  <span><b id=\"floor08\"></b><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"m4 9 0-5h5m6 0h5v5M4 15v5h5m6 0h5v-5\"/></svg></span>\n  <canvas width=\"424\" height=\"282\" id=\"map08\" aria-label=\"המיקום וכיוון המבט על הקומה\"></canvas>\n </button>\n</aside>\n<div class=\"glass\" id=\"stepper\" role=\"group\" aria-label=\"תנועה בקומה\" hidden>\n <button id=\"sidestepR\" title=\"צעד ימינה\" aria-label=\"צעד ימינה\"><svg aria-hidden=\"true\" viewBox=\"0 0 24 24\"><path d=\"M8 5l7 7-7 7\"/></svg></button>\n <button id=\"sidestepL\" title=\"צעד שמאלה\" aria-label=\"צעד שמאלה\"><svg aria-hidden=\"true\" viewBox=\"0 0 24 24\"><path d=\"M16 5l-7 7 7 7\"/></svg></button>\n <button id=\"backward\" title=\"צעד אחורה\" aria-label=\"צעד אחורה\"><svg aria-hidden=\"true\" viewBox=\"0 0 24 24\"><path d=\"M4 8l8 8 8-8\"/></svg></button>\n <button id=\"forward\" title=\"צעד קדימה\" aria-label=\"צעד קדימה\"><svg aria-hidden=\"true\" viewBox=\"0 0 24 24\"><path d=\"M4 16l8-8 8 8\"/></svg></button>\n <button id=\"origin\" aria-label=\"חזרה לנקודת המבט\" title=\"חזרה לנקודת המבט\"><svg aria-hidden=\"true\" viewBox=\"0 0 24 24\"><path d=\"M4 12A8 8 0 1012 4H6m4 4L6 4l4-4\"/></svg></button>\n</div>\n\n";
 const icons={right:'m9 5 7 7-7 7',left:'m15 5-7 7 7 7',x:'m6 6 12 12M18 6 6 18'};
 for(const b of template.content.querySelectorAll('[data-i]')){
    b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[b.dataset.i]+'"/></svg>';
 }
 document.body.append(template.content);
 window.railFold07=open=>{if(document.body.classList.contains('expanded')!==open)$('fold').click()};
 window.railMap07=id=>{
   if(document.body.dataset.mode!=='map'||!window.tourView?.().ready)return;
   const index=model.presets.findIndex(p=>p.id===id);
   if(id&&index<0)return;
   window.railFold07(false);
   $('angles').value=index<0?'':String(index);
   $('angles').dispatchEvent(new Event('change',{bubbles:true}));
 };
 let timeout;
 window.railNotice07=(text,duration=2400)=>{
   const notice=$('notice');
   clearTimeout(timeout);notice.textContent=text;notice.hidden=false;
   timeout=setTimeout(()=>{if(notice.textContent===text)notice.hidden=true},duration);
 };
 // Show the floor/interior switch in the model controls. It is absent when there is no matching view.
 const swap=document.createElement('button');swap.id='mirror';swap.hidden=true;swap.className='glass';
 $('tools07').append(swap);
 const stopForSpace=()=>{if($('quick')?.open)$('quick').open=false};
 for(const id of ['study','route'])$(id).addEventListener('click',stopForSpace);
 window.addEventListener('rail07',e=>{
   const v=e.detail;
   if(v.inside||v.analytical||v.cut||v.floor) window.railFold07(false);
 });
})();

(()=>{
const $=k=>document.getElementById(k),body=document.body,model=window.EDITION[0].model;
const select=$('levelSelect');
$('tuning').append($('light07'));
$('edge').append($('tools07'));
$('settings').setAttribute('aria-label','תאורה, שכבות ואיכות');
$('settings').title='תאורה, שכבות ואיכות';
$('tools07').append($('air'));
$('route').setAttribute('aria-label','מסלולי ביקור');
$('route').title='שלושה מסלולי ביקור';
$('study').title='חתך וקומות';
$('study').setAttribute('aria-label','חתך וקומות');
$('air').setAttribute('aria-label','טיסת רחפן');
const append=(p,tag,text)=>{const el=document.createElement(tag);p.append(el);el.textContent=text;return el};
let current=null,tripOpen=false,studyOpen=false,previous=null;
const routes08=[[
 ['street','הרחוב'],['threshold','הכניסה'],['room-lobby','קבלה'],['room-waiting','המתנה'],['hall','קומה 4'],['room-office','משרד'],['room-meeting','ישיבה']
 ],[
 ['shot-day-street','רחוב'],['shot-warm-corner','פינת הבניין'],['shot-warm-skin','חזית'],['shot-roof','קירוי'],['L15','מפלס הגג']
 ],[
 ['west','כניסה'],['L00','קרקע'],['B01','חניון'],['lift','מעליות'],['L04','קומה 4'],['section','חתך']
 ]];
let visit=routes08[0];
const local=v=>model.presets.find(p=>p.id===v)||model.initial;
const position=()=>visit.findIndex(z=>z[0]===current?.id);
function jump(k){
 if(body.dataset.ready!=='yes')return;
 if(window.railMap07)railMap07(k);
}
function sync(){
 const id=position(),floor=current?.floor||current?.inside,asset=current?.asset,v=current;
 if(!v)return;
 const other=v.inside?floor:v.floor?'inside-'+floor:null;
 $('mirror').hidden=!other||!model.presets.some(z=>z.id===other);
 $('mirror').lastChild?.nodeType===3&&$('mirror').lastChild.remove();
 $('mirror').append(document.createTextNode(v.inside?'קומה':v.floor?'פנים':asset==='phase-lines'?'מישור':'נפח'));
 $('mirror').title=v.inside?'מבט על הקומה':'כניסה לקומה'; $('mirror').setAttribute('aria-label',$('mirror').title); $('mirror').onclick=()=>jump(other);
 if(v.path){tripOpen=false;studyOpen=false}
 
 if(id<0)tripOpen=false;
 $('stepper').hidden=!(v.inside&&!v.path);
 if(v.inside)$('stepper').title='לחיצה ארוכה להליכה. במקלדת ניתן לנוע באמצעות W A S D';
 $('stations').hidden=!tripOpen;
 $('route').setAttribute('aria-expanded',String(tripOpen));
 $('stopNumber08').value=(id+1)+' / '+visit.length;
 $('lastStop').disabled=id<=0;$('nextStop').disabled=id===visit.length-1;
 [...$('stops').children].forEach((b,j)=>{b.setAttribute('aria-current',id===j?'step':'false');b.classList.toggle('seen',j<id);b.classList.toggle('near',Math.abs(id-j)===1)});
 const tool=$('analyse');
 tool.hidden=!studyOpen;
 $('study').setAttribute('aria-expanded',String(studyOpen));
 for(const b of tool.querySelectorAll('[data-stage]'))b.setAttribute('aria-pressed',String(b.dataset.stage===v.id));
 const type=({'section':'slice','explode':'gap','phase-a':'rise'})[v.id];
 $('plane07').hidden=!type;
 $('vary07').textContent=type==='slice'?'עומק':type==='gap'?'מרווח':'גובה';
 for(const k of ['slice','gap','rise'])$(k).hidden=k!==type;
 if(type)$('value07').textContent=$(type).value+' מ׳';
 select.value=floor||'';
 const visible={life08:asset==='phase-context',city07:asset==='phase-context',props:asset==='phase-context'&&model.accents||asset==='phase-a'&&model.room&&(['L00','L04'].includes(floor)||v.analytical||v.cut||['hall','inside','walk'].includes(v.id)),skin07:['phase-a','phase-context'].includes(asset),trees07:asset==='phase-context'};
 for(const [key,val]of Object.entries(visible))$(key).parentElement.hidden=!val;
 $('groups07').hidden=!Object.values(visible).some(Boolean);
 $('light').disabled=!['phase-a','phase-context','district'].includes(asset);
}

function buildStops08(i){
 visit=routes08[i];$('visit08').value=String(i);$('stops').replaceChildren();
 for(const [key,txt] of visit){
 const b=append($('stops'),'button',txt);b.dataset.stop=key;b.title=local(key).name+' · מעבר ישיר';
 b.onclick=()=>jump(key);
}
}
buildStops08(0);
$('visit08').onchange=()=>{
 buildStops08(Number($('visit08').value));
 jump(visit[0][0]);
};
function stop(delta){const next=visit[position()+delta];if(next)jump(next[0])}
$('lastStop').onclick=()=>stop(-1);$('nextStop').onclick=()=>stop(1);
$('leave').onclick=()=>{tripOpen=false;sync();if(previous!=null)jump(previous)};
$('route').onclick=()=>{
 if(tripOpen){tripOpen=false;sync();return}
 previous=current?.id||'';studyOpen=false;tripOpen=true;buildStops08(0);
 jump(visit[0][0]);
 
};
$('study').onclick=()=>{studyOpen=!studyOpen;tripOpen=false;if(studyOpen)railFold07(false);sync()};
$('hideStudy').onclick=()=>{studyOpen=false;$('analyse').hidden=true;$('study').setAttribute('aria-expanded','false')};
$('origin').onclick=()=>jump(current.id);
select.add(new Option('בחירת מפלס',''));
for(const f of model.levels.slice().reverse())select.add(new Option(local(f.id).name+'   ·   '+f.nominal+' מ׳',f.id));
select.onchange=()=>{if(select.value)jump(select.value)};
for(const b of $('analyse').querySelectorAll('[data-stage]'))b.onclick=()=>jump(b.dataset.stage);
window.addEventListener('rail07',e=>{
 current=e.detail;
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)$('scene')?.animate([{opacity:.86},{opacity:1}],{duration:155,easing:'ease-out'});
 studyOpen=!!((current.cut||current.analytical||current.floor)&&(!tripOpen||position()<0));
 if(current.id.startsWith('room-')&&tripOpen){if(visit!==routes08[0])buildStops08(0);tripOpen=true;studyOpen=false;}
 sync();
});
for(const b of [$('route'),$('study')])b.disabled=true;
window.addEventListener('tour:view',e=>{for(const b of [$('route'),$('study')])b.disabled=!e.detail.ready});
document.addEventListener('keydown',e=>{
 if(body.dataset.mode!=='map'||body.dataset.ready!=='yes'||body.classList.contains('expanded')||e.altKey||e.ctrlKey||e.metaKey||e.target.closest('input,select,textarea,video'))return;
 if(e.key==='Escape'&&!$('tuning').hidden)return;
 if(e.key==='Escape'&&$('locator08').classList.contains('large')){$('locatorSize08').click();return}
 if(e.key==='Escape'&&studyOpen)$('hideStudy').click();
 else if(e.key==='Escape'&&tripOpen)$('leave').click();
 if(tripOpen&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();stop(e.key==='ArrowLeft'?1:-1)}
});
})();
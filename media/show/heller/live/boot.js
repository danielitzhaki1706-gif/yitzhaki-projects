document.getElementById('reload').onclick=()=>location.reload();
if(new URLSearchParams(location.search).get('tab')!=='gallery')import('./finish-pool.js').then(m=>m.bake()).catch(()=>{});
if(new URLSearchParams(location.search).get('tab')==='building'){
 import('./surface-finish.js?v=1201').then(m=>m.warmSurfaces()).catch(()=>{});
 import('./nearfield-refinement.js?v=1201').then(m=>m.warmPaving(true)).catch(()=>{});
}
import('./app.js?v=1301').catch(error=>{document.getElementById('loading').hidden=true;document.getElementById('viewer-error').hidden=false;document.getElementById('error-message').textContent=location.protocol==='file:'?'יש לפתוח את ההדמיה דרך דף הפרויקטים.':'לא הצלחנו לטעון את התצוגה. ההדמיות השמורות זמינות בגלריה. '+String(error.message||error);});

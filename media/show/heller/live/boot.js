document.getElementById('reload').onclick=()=>location.reload();
if(!['gallery','walk'].includes(new URLSearchParams(location.search).get('tab')))import('./finish-pool.js').then(m=>m.bake()).catch(()=>{});
import('./app.js?v=20261210-links').catch(error=>{document.getElementById('loading').hidden=true;document.getElementById('viewer-error').hidden=false;document.getElementById('error-message').textContent=location.protocol==='file:'?'יש לפתוח את ההדמיה דרך דף הפרויקטים.':'לא הצלחנו לטעון את התצוגה. ההדמיות השמורות זמינות בגלריה. '+String(error.message||error);});

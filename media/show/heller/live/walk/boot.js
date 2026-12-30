document.getElementById('reload').onclick=()=>location.reload();
import('../finish-pool.js').then(m=>m.bake()).catch(()=>{});
import('./app.js?v=20261104-nf9').catch(error=>{
 document.getElementById('loading').hidden=true;
 document.getElementById('error').hidden=false;
 const msg=location.protocol==='file:'?
  'יש לפתוח את ההדמיה דרך דף הפרויקטים.':
  /webgl|graphics context/i.test(String(error?.message||error))?
   'התצוגה התלת־ממדית דורשת תמיכה ב־WebGL 2. אפשר לחזור להדמיות השמורות או לנסות שוב בדפדפן עם האצת חומרה.':
   'לא ניתן לפתוח את הסיור. נסו שוב או חזרו להדמיות השמורות.';
 document.getElementById('error-text').textContent=msg;
 console.error('Walking mode failed',error);
});

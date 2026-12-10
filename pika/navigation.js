const el = id => document.getElementById(id);
let viewer;
function mode(next,save=true){
 for(const b of document.querySelectorAll('button[data-mode]')) b.setAttribute('aria-pressed',String(b.dataset.mode===next));
 el('model').hidden=next!=='model';el('image').hidden=next!=='image';
 if(next==='image' && !el('art').hasAttribute('src'))el('art').src='media/ai/material-study.webp';
 if(next==='model'&&!viewer)viewer=import('./model.js').catch(()=>{el('status').hidden=true;el('fallback').hidden=false});
 if(save){const u=new URL(location.href);if(next==='image')u.searchParams.set('view','image');else u.searchParams.delete('view');history.replaceState(null,'',u)}
 window.dispatchEvent(new Event('resize'));
}
document.querySelectorAll('[data-mode]').forEach(b=>b.addEventListener('click',()=>mode(b.dataset.mode)));
el('about').onclick=()=>el('info').showModal();el('close-info').onclick=()=>el('info').close();
el('reload').onclick=()=>location.reload();el('see-image').onclick=()=>mode('image');

mode(new URLSearchParams(location.search).get('view')==='image'?'image':'model',false);

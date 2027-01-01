// Start the actual compressed geometry over the network once the page is visible.
// The WebGL context, shaders and decoded meshes are only needed for a 3D action.
import {share,prime} from './transport.js?v=1301';
import {entries} from './stage-parts.js?v=1201';
const main={
  heller:['exterior-furnished-r3.glb','07h-shell.glb','07h-G0.glb','07h-rooms.glb','08-add-G0.glb'],
  'ness-ziona':['full-building.f217a688.glb','core9.glb','site9.bin']
};
const cache=new Map();
export function prepare(id){
  share();
  if(navigator.connection?.saveData || /(^|-)2g$/.test(navigator.connection?.effectiveType||''))return;
  if(main[id]){prime(main[id]);return}
  if(!entries[id]||!window.DecompressionStream)return;
  const urls=entries[id].map(path=>new URL(path,import.meta.url).href);
  const allowed=new Set(urls);
  function part(url){
    if(!cache.has(url)){
      const controller=new AbortController();
      const timeout=setTimeout(()=>controller.abort(),24000);
      const q=fetch(url,{priority:'low',signal:controller.signal}).then(r=>{
        if(!r.ok)throw Error('Unable to read model layer');
        return r.blob();
      }).finally(()=>clearTimeout(timeout));
      cache.set(url,q);
      q.catch(()=>cache.delete(url));
    }
    return cache.get(url);
  }
  window.prefetchedPart=async (url,signal)=>{
    const key=String(url);
    if(!allowed.has(key))return fetch(key,{signal});
    if(signal?.aborted)throw signal.reason;
    let cancel;
    const request=part(key);
    const aborted=signal&&new Promise((_,reject)=>{
      cancel=()=>reject(signal.reason);
      signal.addEventListener('abort',cancel,{once:true});
    });
    try{
      return new Response(await (aborted?Promise.race([request,aborted]):request));
    } finally {if(cancel)signal.removeEventListener('abort',cancel)}

  };
  // Five transfers at a time, matching the scene decoder's concurrency limit.
  let index=0;
  async function read(){
    while(index<urls.length){
      try{await part(urls[index++])}catch{return}
    }
  }
  for(let i=0;i<5;i++)read();
}

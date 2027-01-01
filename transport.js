import {packs} from './pieces.js?v=1201';
const pending=new Map();
const basename=url=>new URL(url,document.baseURI).pathname.split('/').pop();
const supported='DecompressionStream' in window && 'Worker' in window;
export const hasPack=url=>supported && Object.hasOwn(packs,basename(url));
export function parts(name){
  const [key,n]=packs[name];
  return Array.from({length:n},(_,i)=>new URL('./pieces/'+key+'-'+i+'.bin',import.meta.url).href);
}
async function piece(url,priority){
  for(let i=0;i<2;i++){
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),30000);
    try{
      const response=await fetch(url,{priority,cache:i?'reload':'default',signal:controller.signal});
      if(!response.ok)throw Error('Model transfer '+response.status);
      const blob=await response.blob();
      if(!blob.size)throw Error('Missing model bytes');
      return blob;
    }catch(e){if(i)throw e}finally{clearTimeout(timeout)}
  }
}
// Share only compressed Blobs between the same-origin orbit and walk viewers.
// Releasing the iframe frees decoded vertices and GPU memory.
function archive(name,priority){
  if(!pending.has(name)){
    const task=Promise.all(parts(name).map(url=>piece(url,priority))).then(chunks=>{
      const blob=new Blob(chunks);
      if(blob.size!==packs[name][2])throw Error('Incomplete model');
      return blob;
    });
    pending.set(name,task);
    task.catch(()=>pending.delete(name));
  }
  return pending.get(name);
}
function owner(){
  try{if(window.top!==window && window.top.location.origin===location.origin && window.top.modelArchive)return window.top.modelArchive}
  catch{}
  return archive;
}
export function prime(names,priority='low'){
  if(!supported)return;
  const read=owner();
  for(const name of names)if(Object.hasOwn(packs,name))read(name,priority).catch(()=>{});
}
export function share(){window.modelArchive=archive}
function decode(packed,record,signal){
  return new Promise((resolve,reject)=>{
    const worker=new Worker(new URL('./unpack.js?v=1201',import.meta.url));
    function close(){worker.terminate();signal?.removeEventListener('abort',abort)}
    function abort(){close();reject(new DOMException('Cancelled','AbortError'))}
    if(signal?.aborted)return abort();
    signal?.addEventListener('abort',abort,{once:true});
    worker.onmessage=({data})=>{close();if(data.bytes)resolve(data.bytes);else reject(Error(data.error))};
    worker.onerror=e=>{e.preventDefault();close();reject(Error('Decoder unavailable'))};
    worker.postMessage({packed,record});
  });
}
export async function fetchModel(url,signal){
  if(signal?.aborted)throw new DOMException('Cancelled','AbortError');
  const name=basename(url);
  if(hasPack(url)){
    try{
      const blob=await owner()(name,'auto');
      return await decode(blob,packs[name],signal);
    }catch(error){
      if(signal?.aborted||error.name==='AbortError')throw error;
      console.warn('Loading the original model file',name,error.message);
    }
  }
  const r=await fetch(url,{signal});
  if(!r.ok)throw Error('Model request '+r.status);
  return r.arrayBuffer();
}

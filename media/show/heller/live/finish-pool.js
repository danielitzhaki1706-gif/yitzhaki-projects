// Same deterministic metric textures as the original module. Build while GLTF
// is in flight, in 1–3 short-lived workers. Failure uses its synchronous path.
const finished=new Map(),pending=new Map();
const profiles=['cladding','plaster','concrete','metal','wood','glass','stone','fabric','carpet','roof','ground','asphalt','ballast'].filter(x=>x!=='glass');
export async function bake(roles=profiles){
 const queue=[];
 for(const role of roles){
  if(finished.has(role)||pending.has(role))continue;
  let resolve;const job=new Promise(r=>resolve=r);pending.set(role,job);queue.push({role,resolve});
 }
 const count=Math.min(queue.length,Math.max(1,Math.min(3,Math.floor((navigator.hardwareConcurrency||4)/3))));
 for(let i=0;i<count;i++){
  let worker,current,timer;
  const fallback=()=>{clearTimeout(timer);worker?.terminate();current?.resolve();while(queue.length)queue.shift().resolve();};
  try{
   worker=new Worker(new URL('./finish-worker.js',import.meta.url),{type:'module'});
   const next=()=>{clearTimeout(timer);current=queue.shift();if(!current)return worker.terminate();
    timer=setTimeout(fallback,6000);worker.postMessage(current.role);};
   worker.onmessage=({data})=>{finished.set(data.role,data.pixels);current.resolve();next();};
   worker.onerror=fallback;next();
  }catch{fallback();}
 }
 return Promise.all(Array.from(roles,role=>pending.get(role)));
}
export const baked=role=>finished.get(role);

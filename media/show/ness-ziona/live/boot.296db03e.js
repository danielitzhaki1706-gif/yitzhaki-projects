import {fetchModel as download, prime} from '../../../../transport.js?v=1401';
import {SHOTS} from './views09.js';

const handoff=new Map();
let readyCanvas;
function prepareCanvas(){
 const canvas=document.createElement('canvas');
 try{
  const context=canvas.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'});
  return context?{canvas,context}:null
 }catch{return null}
}
export function takeCanvas(){
 const value=readyCanvas===undefined?prepareCanvas():readyCanvas;
 readyCanvas=undefined;return value
}

const local=url=>url.origin===location.origin&&['http:','https:'].includes(url.protocol);
export async function fetchModel(url,signal,parse){
 if(!local(new URL(url)))throw Error('Local model required');
 window.__nz09Requested=url;
 const warm=handoff.get(url);
 handoff.delete(url);
 const abort=()=>warm?.controller.abort();
 signal.throwIfAborted();
 signal.addEventListener('abort',abort,{once:true});
 try{
  const data=warm?await warm.promise:await download(url,signal);
  signal.throwIfAborted();
  const parsed=await parse(data);
  parsed.transfer09={requested:url,source:url,totalBytes:data.byteLength,fallback:null};
  return parsed
 }finally{signal.removeEventListener('abort',abort)}
}
export async function preloadDefaultModel() {
 const params=new URL(location.href).searchParams,shot=Object.hasOwn(SHOTS,params.get('shot'))?SHOTS[params.get('shot')]:null;
 const requested=shot?.view||params.get('view')||'full-building';
 const report={phase:'skipped',requested,href:null};
 window.__v05Preload=report;
 if(location.protocol==='file:'||params.get('tab')==='gallery')return report;
 report.phase='manifest';
 try{
  const manifestUrl=new URL('./project.json?v=1401',document.baseURI);
  const pending=window.__nz08Manifest=fetch(manifestUrl);
  readyCanvas=prepareCanvas();
  if(!readyCanvas){report.phase='no-webgl';return report}
  const response=(await pending).clone();
  if (!response.ok)throw Error('Manifest unavailable');
  const project=await response.json();
  const view=project.views?.find(item=>item.id===requested);
  const model=project.models?.find(item=>item.id===view?.modelId&&item.availability==='ready');
  if(!model?.url){report.phase='unavailable';return report}
  const url=new URL(model.url,document.baseURI);
  if(!local(url))throw Error('Preload must stay on the same origin.');
  if(window.__nz09Requested!==url.href){
   const controller=new AbortController();
   const promise=download(url.href,controller.signal);
   if(model.id==='full-building')prime(['core9.glb','site9.bin'],'auto');
   // Leave errors to the actual consumer. Don't keep a rejected prefetch
   // around when the app requests a retry.
   promise.catch(()=>handoff.delete(url.href));
   handoff.set(url.href,{controller,promise});
   report.phase='preloading';report.href=url.href
  }
 }catch(error){ report.phase='unavailable';report.reason=error.message;}
 return report;
}
void preloadDefaultModel();
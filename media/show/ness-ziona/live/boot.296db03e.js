import {SHOTS, LITE} from './views09.js';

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

const relative=path=>new URL(path,document.baseURI).href;
const local=url=>url.origin===location.origin&&['http:','https:'].includes(url.protocol);
const findLite=()=>null;

async function get(url,signal){
 const response=await fetch(url,{signal});
 if(!response.ok)throw Error('Model HTTP '+response.status);
 return response.arrayBuffer()
}
function begin(url,signal){
 const info=findLite(url);
 if(!info)return null;
 const file=relative(info.path);
 const job=get(file,signal).then(buffer=>{
  if(buffer.byteLength!==info.bytes||new DataView(buffer).getUint32(0,true)!==0x46546c67)throw Error('Incomplete transfer');
  return {buffer,file};
 }).catch(error=>({error}));
 return job
}
export async function fetchModel(url,signal,parse){
 if(!local(new URL(url)))throw Error('Local model required');
 window.__nz09Requested=url;
 const job=handoff.get(url)||begin(url,signal);
 handoff.delete(url);
 const status={requested:url,source:url,totalBytes:null,fallback:null};
 if(job){
  const stage=await job;
  signal.throwIfAborted();
  if(!stage.error){
   try{
    const parsed=await parse(stage.buffer);
    status.totalBytes=stage.buffer.byteLength;status.source=stage.file;
    parsed.transfer09=status;return parsed
   }catch(error){status.fallback=error.message}
  }else status.fallback=stage.error.message;
  console.warn('09 | Alternate mesh packet unavailable, using full local source.');
 }
 signal.throwIfAborted();
 const buffer=await get(url,signal);
 const parsed=await parse(buffer);
 status.totalBytes=buffer.byteLength;parsed.transfer09=status;return parsed
}
export async function preloadDefaultModel() {
 const params=new URL(location.href).searchParams,shot=Object.hasOwn(SHOTS,params.get('shot'))?SHOTS[params.get('shot')]:null;
 const requested=shot?.view||params.get('view')||'full-building';
 const report={phase:'skipped',requested,href:null};
 window.__v05Preload=report;
 if(location.protocol==='file:'||params.get('tab')==='gallery')return report;
 report.phase='manifest';
 try{
  const manifestUrl=new URL('./project.json',document.baseURI);
  const pending=window.__nz08Manifest=fetch(manifestUrl,{cache:'no-cache'});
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
  const info=findLite(url.href);
  if(info && window.__nz09Requested!==url.href){
   handoff.set(url.href,begin(url.href));
   report.phase='preloading';report.href=relative(info.path)
  }
 }catch(error){ report.phase='unavailable';report.reason=error.message;}
 return report;
}
void preloadDefaultModel();
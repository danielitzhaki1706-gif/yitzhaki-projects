(() => {
'use strict';
const attr=document.documentElement.dataset;
const host=attr.host||'';
const portal=attr.portal||'../';
const query=new URLSearchParams(location.search);
const sites={heller:'/beit-heller-viewer/',rehovot:'/rehovot-elite/',rail:'/rehovot-rail-quarter/'};
const id=host||location.hash.slice(1);
if(!window.PORTFOLIO[id]||!window.EDITION.some(x=>x.id===id)){
 location.replace(portal+'index.html');return;
}
const info=window.PORTFOLIO[id];
const nativeBase=host?new URL('explore.html',location.href):sites[id]?new URL(sites[id]+'explore.html',location.origin):null;
const embedded=!!nativeBase;
const rows=info.sources;
const code=params=>[...params].filter(([k])=>!['q','media','from','v','utm_source','utm_campaign','utm_medium','_'].includes(k)).sort().map(x=>x.join('=')).join('&');
const start=code(query);
let sourceIndex=-1;
if(host){
 const address=new URL(location.href);
 if(address.hash!=='#'+host){address.hash=host;history.replaceState(null,'',address)}
 const gallery=query.get('tab')==='gallery'||query.get('mode')==='gallery'||query.get('view')==='gallery';
 if(gallery)query.set('media','1');
 const modelView=window.EDITION.find(x=>x.id===id).model.presets.some(v=>v.id===query.get('view'));
 const showOriginal=start&&!modelView&&!gallery&&start!=='view=full-building'&&start!=='tab=building'&&start!=='view=full-building&camera=overview'&&start!=='camera=overview&view=full-building'&&!query.has('station')&&query.get('view')!=='drive';
 if(showOriginal){
  sourceIndex=rows.findIndex(x=>code(new URL(x.web).searchParams)===start);
  if(sourceIndex===-1&&host==='heller'&&query.get('tab')==='floors'&&query.has('floor')&&!query.has('area')){
   const normalized=new URLSearchParams(query);
   normalized.set('area','overview');
   sourceIndex=rows.findIndex(x=>code(new URL(x.web).searchParams)===code(normalized));
  }
  if(sourceIndex===-1&&[...query.keys()].some(k=>['tab','area','asset','camera','scene','step','view','floor','railSheet','building','plot','model','level','mode','sheet','section'].includes(k))){
   sourceIndex=rows.push({group:'מבטים',name:'המבט שנבחר',web:location.href})-1;
  }
 }
}
if(embedded)for(const row of rows){
 const target=new URL(nativeBase);
 target.search=new URL(row.web).search;
 row.layer=target.href;
}
function canonical(row){
 if(!host)return;
 const url=new URL(location.href),quality=url.searchParams.get('q');
 url.search=row?new URL(row.web).search:'';
 if(quality&&quality!=='lite')url.searchParams.set('q',quality);
 if(url.href!==location.href)history.replaceState(history.state,'',url);
}
window.liveSite={canonical,host,home:portal+'index.html#'+id,external:!embedded,source:sourceIndex,media:query.has('media'),id,
 mediaURL:file=>/^https:\/\//.test(file)?file:attr.local?('showroom/media/'+file):('../media/'+file),
 layerCSS:attr.local?'showroom/layers.css?v=2703':new URL('../layers.css?v=2703',document.baseURI).href};
})();

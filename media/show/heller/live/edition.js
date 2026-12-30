// Corrections and furnishing authored in the 08 master. Names are taken from
// the GLTF node before Three sanitises suffixes. Never remove a near match.
let manifest,basement;
const asset=file=>new URL('./assets/studio/'+file,import.meta.url);
export async function edition(THREE,loader,root,keys){
 manifest??=fetch(asset('edition.json')).then(r=>{if(!r.ok)throw Error('רשימת השינויים של 08 חסרה');return r.json();});
 const underground=keys.some(key=>/^B0[1-4]-/.test(key));
 if(underground)basement??=fetch(asset('basement08.json')).then(r=>{if(!r.ok)throw Error('חסרות השלמות המרתפים');return r.json();});
 const {assets,removed}=await (underground?basement:manifest);
 const loaded=await Promise.all(keys.filter(key=>assets[key]).map(async key=>{
  const f=assets[key];if(!/^08-add-[A-Za-z0-9-]+\.glb$/.test(f))throw Error('שם שכבה לא תקין');
  const {scene}=await loader.loadAsync(asset(f).href);
  scene.name='Studio 08 / '+key;let count=0;
  scene.traverse(m=>{if(m.isMesh){if(key.startsWith('audit-')||/^B0[1-4]-/.test(key))m.userData.source08=true;count++;m.castShadow=true;m.receiveShadow=true;}});
  if(!count)throw Error('שכבה ריקה · '+key);
  return {scene,key,count};
 }));
 const isExterior=keys.includes('shell');
 const replace=keys.flatMap(k=>removed[k]||[]).flatMap(name=>{
  // The exterior batches the six buttons into one shape. Its upper-case
  // counterpart is a different piece of furniture in a different room.
  if(!isExterior&&name==='DETAIL_G0 | CONTENT chair furniture equipment Proposed | graphi'){
   return ['','.001','.002','.003','.004','.005'].map(s=>'Proposed | call button'+s);
  }
  return [name];
 });
 const matches=[];
 if(keys.includes('G0')&&removed.G0?.length){
  const mounted=new Set();
  root.traverse(o=>{if(o.isMesh&&o.visible)mounted.add(o.userData.name);});
  if(!['screen','led','black.001'].every(part=>mounted.has('07H G0 lift hall - '+part)))
   throw Error('שכבת צגי המעלית חסרה');
 }
 for(const name of replace){
  const found=[];root.traverse(m=>{if(m.userData?.name===(isExterior?name:name.replace(/^DETAIL_(?:G0|ROOF) [|] /,'')))found.push(m);});
  if(found.length!==1)throw Error('גרסת תכולה לא תואמת · '+name);
  matches.push(found[0]);
 }
 for(const old of matches)old.removeFromParent();
 for(const {scene}of loaded)root.add(scene);
 if(loaded.length){
  root.updateMatrixWorld(true);
  root.userData.edition08={groups:loaded.map(({key,count})=>({key,count})),removed:replace.length};
 }
}

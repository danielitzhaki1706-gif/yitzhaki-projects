import {edition} from './edition.js';
// Only illustration props are switchable. Archive files remain byte-identical.
import {sourceUpdate} from './studio-source.js';
import {applyRooms} from './studio-shelters.js';
import {contact,hideContact} from './studio-contact.js';
import {applyShell,officeEnvelope} from './studio-shell.js?v=1301';
const groups=new WeakMap(),counts=new WeakMap();
const normalize=s=>(s||'').replaceAll('_',' ').trim();
const f4=/^(?:R3 )?PROPOSED (?:chair|workstation|plant(?:er)?|meeting |luminaire|lounge |collaboration )/i;
const g0=/^PROPOSED (?:display (?:object|furniture)|plant(?:er)?)/i;
const loose=/^(?:R3 |BALCONY F\d+ (?:NORTH|SOUTH) \| )?proposed (?:\| )?(?:chair|workstation|plant|planter|storage furniture|display (?:island|object|furniture|plinth)|(?:retail )?service counter|meeting \||lounge \||library \||collaboration \||archive \||shelter use \||balcony (?:chair|table|plant)|entrance bench|lobby bench|bench leg|sofa|table|stool|timber seat|decor|desk|cabinet)/i;
export function markProps(root){
 root.traverse(o=>{
  if(!o.isMesh)return;const n=normalize(o.name).replace(/^DETAIL (?:G[01]|F\d+|ROOF) \| /,'');
  if(o.userData.web08loose||o.parent?.userData.web08loose){o.userData.s7Loose=true;return;}
  if(/^08i [|]/i.test(n)){
   o.userData.s7Loose=/[|] loose [|]/i.test(n);
   if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
   o.userData.s7Overhead=o.geometry.boundingBox.min.y>(n.startsWith('08i | F04')?21.62:3.5);
   return;
  }
  if(/^07H G0 oak vaults /i.test(n)){
   if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
   o.userData.s7Overhead=o.geometry.boundingBox.min.y>3.5;
  }
  if(/^07H F04 /i.test(n)){
   if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
   o.userData.s7Overhead=o.geometry.boundingBox.min.y>21.62;
  }
  o.userData.s7Loose=/^07H /i.test(n)?!/ceiling|floor finish|lighting|ceiling strip|oak vault|travertine|lift hall|terrazzo edge|quiet rooms|suspension rail/i.test(n):
   loose.test(n)||(/^CONTENT /i.test(n)&&!/sanitary|pump|industrial|pipe|utility|equipment steel|fitting|hardware|drain/i.test(n));
 });
}
const models={G0:'07h-G0.glb',F04:'07h-F04.glb'};
export async function furnish(THREE,loader,root,mode){
 const code=mode==='office-floor-04'?'F04':mode==='lower-ground-full'?'G0':null;
 if(mode==='exterior'&&models.G0){
  const [g0]=await Promise.all([loader.loadAsync(new URL('./assets/studio/'+models.G0,import.meta.url).href),applyShell(THREE,loader,root,'building')]);
  // In the combined exterior the roof cutaway and the metal skin overlap
  // by millimetres at two returns. Bias only the backing faces in the
  // depth buffer. The separate cutaway, source positions and scale stay intact.
  const backing=new Map();
  root.traverse(m=>{
   if(!m.isMesh||!/^DETAIL_ROOF_[|]_ROOF_CUTAWAY_wall_source_path_(?:123|351)-/.test(m.name))return;
   if(!backing.has(m.material)){
    const mat=m.material.clone();
    mat.polygonOffset=true;mat.polygonOffsetFactor=.018;mat.polygonOffsetUnits=14;
    backing.set(m.material,mat);
   }
   m.material=backing.get(m.material);
  });
  const addition=g0.scene;
  const swaps=[];root.updateMatrixWorld(true);
  // R3 bakes the islands and planter into multiple material batches. Remove only
  // the exact triangles contained by their measured envelopes, never whole batches.
  const boxes=[[22.966,.013,.44,25.034,1.38,1.56],[26.966,.013,3.24,29.034,1.38,4.36],[24.22,-.005,-2.10,25.39,1.45,-.88]];
  root.traverse(o=>{
   if(!o.isMesh||!/^DETAIL G0 \| CONTENT chair furniture equipment /i.test(normalize(o.name)))return;
   const g=o.geometry,idx=g.index,attr=g.attributes.position,tri=[new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3()];
   const kept=[];let removed=0;
   for(let j=0;j<(idx?.count??attr.count);j+=3){
    const ids=[0,1,2].map(i=>idx?idx.getX(j+i):j+i);
    ids.forEach((a,i)=>tri[i].fromBufferAttribute(attr,a).applyMatrix4(o.matrixWorld));
    if(boxes.some(b=>tri.every(p=>p.x>=b[0]&&p.y>=b[1]&&p.z>=b[2]&&p.x<=b[3]&&p.y<=b[4]&&p.z<=b[5])))removed++;
    else kept.push(...ids);
   }
   if(removed){const clone=g.clone();clone.setIndex(kept);o.geometry=clone;swaps.push([o.name,removed]);}
  });
  if(swaps.length<2)throw Error('גרסת ריהוט הכניסה אינה תואמת');
  addition.name='Studio 07 / G0';root.add(addition);root.userData.s7Fitout={level:'G0',swaps,added:addition.children.length};
 }
 if(code&&models[code]){
  const [fitout]=await Promise.all([loader.loadAsync(new URL('./assets/studio/'+models[code],import.meta.url).href),code==='F04'?officeEnvelope(THREE,root):null]);
  const addition=fitout.scene;
  const removed=[];root.updateMatrixWorld(true);
  root.traverse(o=>{
   if(!o.isMesh)return;
   const n=normalize(o.name);
   if(code==='F04'){if(f4.test(n))removed.push(o);return;}
   if(!g0.test(n))return;
   const c=new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3());
   if([[24,1,1.4],[28,3.8,1.4],[24.8,-1.5,.95]].some(([x,z,r])=>Math.hypot(c.x-x,c.z-z)<r))removed.push(o);
  });
  if(removed.length<5)throw Error('התכולה במודל המקורי אינה תואמת לגרסת החדרים');
  for(const o of removed)o.removeFromParent();
  addition.name='Studio 07 / '+code;root.add(addition);
  root.userData.s7Fitout={level:code,removed:removed.map(o=>o.name),added:addition.children.length};
 }
 await sourceUpdate(THREE,loader,root,mode);
 const keys=mode==='exterior'?['shell','G0','audit-G0','audit-RF']:mode==='roof-full'?['audit-RF']:code==='G0'?['G0','audit-G0']:code==='F04'?['F04']:/^(B0[1-4]-overview|B04-storage)$/.test(mode)?[mode]:[];
 if(mode==='exterior')for(let i=1;i<=7;i++)keys.push('balcony-F0'+i);
 const office=/^office-floor-(0[1-7])$/.exec(mode);
 if(office)keys.push('balcony-F'+office[1]);
 if(keys.length)await edition(THREE,loader,root,keys);
 markProps(root);root.updateMatrixWorld(true);
 await applyRooms(THREE,loader,root,mode);
 if(root.userData.s7Fitout)await contact(THREE,root,root.userData.s7Fitout.level);
}
// The R6 cutaway manages source visibility every frame. Hide props for the
// current pass only, and restore its exact state for subsequent cuts.
export function renderWithoutProps(root,draw,hideLoose=true,hideOverhead=false){
 if(!root)return draw();
 let index=groups.get(root);
 if(!index||index.size!==root.children.length){
  index={size:root.children.length,items:[]};
  root.traverse(o=>{if(o.isMesh&&(o.userData.s7Loose||o.userData.s7Overhead))index.items.push(o);});
  groups.set(root,index);
 }
 const visible=index.items.filter(o=>o.visible&&(hideLoose&&o.userData.s7Loose||hideOverhead&&o.userData.s7Overhead));
 for(const o of visible)o.visible=false;
 if(hideLoose)hideContact(root,true);
 try{return draw();}finally{if(hideLoose)hideContact(root,false);for(const o of visible)o.visible=true;}
}
export function propCount(root){if(!root)return 0;if(counts.has(root))return counts.get(root);let n=0;root?.traverse(o=>{if(o.isMesh&&o.userData.s7Loose&&!o.userData.presentationBatch&&!o.userData.cutawayContentBatch)n++});counts.set(root,n);return n;}

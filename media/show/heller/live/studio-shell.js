import {edition} from './edition.js';
import {trimJoints} from './studio-joints.js';
// Replace only the recorded precursors after validating every source identifier.
// The correction is from the 07 master and its 100-05-A and 100-06-A audit.
const asset=name=>new URL('./assets/studio/'+name,import.meta.url);
let table;
export async function applyShell(THREE,loader,root,scope){
 table??=fetch(asset('corrections.json')).then(r=>{if(!r.ok)throw Error('מפרט תיקוני המעטפת חסר');return r.json();});
 const [replacement,manifest]=await Promise.all([loader.loadAsync(asset(scope==='context'?'07h-courtyard.glb':'07h-shell.glb').href),table]);
 const byName=new Map();root.traverse(o=>{if(!byName.has(o.name))byName.set(o.name,o);});
 const lookup=n=>byName.get(THREE.PropertyBinding.sanitizeNodeName(n));
 const source=manifest[scope].map(lookup);
 let moved=0;
 if(scope==='context')for(const [n,[x,y,z]]of Object.entries(manifest.relocate||{})){
  const o=lookup(n);if(!o)throw Error('רכיב הרחוב חסר · '+n);
  o.position.x+=x;o.position.y+=z;o.position.z-=y;o.updateMatrix();moved++;
 }
 if(source.some(m=>!m)||new Set(source).size!==source.length)throw Error('גרסת המקור של המעטפת אינה מזוהה');
 const names=source.map(m=>m.name);
 for(const o of source)o.removeFromParent();
 const patch=replacement.scene;patch.name='Studio 07 / '+scope;
 if(scope==='context')root.userData.s7Joints=trimJoints(THREE,patch);
 let count=0;
 patch.traverse(o=>{
  if(!o.isMesh)return;
  count++;if(o.material.name.includes('Retail low-iron'))o.material.name='BH_Material_014';
  o.castShadow=!(o.material.transmission>.05||o.material.opacity<.95);o.receiveShadow=true;
  if(/^HD-[LR]/.test(o.name))o.userData.slider=o.name.startsWith('HD-L')?-1:1;
 });
 root.add(patch);root.updateMatrixWorld(true);
 if(scope==='context')await edition(THREE,loader,root,['context']);
 root.userData.s7Correction={scope,replaced:names.length,added:count,moved};
}

// F04 gets the registered facade from the exterior model rather than the
// earlier low pane proxy. The head, sill and rails use the master's elevations.
export async function officeEnvelope(THREE,root){
 const [a,b]=await Promise.all(['json','bin'].map(ext=>fetch(asset('f04-envelope.'+ext))));
 if(!a.ok||!b.ok)throw Error('הנתונים של חזית הקומה חסרים');
 const parts=await a.json(),raw=await b.arrayBuffer(),materials=new Map(),group=new THREE.Group();
 group.name='Studio 07 / F04 envelope';const old=[];
 root.traverse(o=>{if(o.isMesh&&/^SOURCE FACADE \| (glazing|mullion)/.test(o.name.replaceAll('_',' ')))old.push(o);});
 if(old.length!==414)throw Error('רכיבי הזיגוג המקוריים של קומה 4 השתנו');
 for(const p of parts){
  if(!materials.has(p.name))materials.set(p.name,new THREE.MeshStandardMaterial({name:p.name,color:p.color,roughness:p.roughness,metalness:p.metalness,side:THREE.DoubleSide}));
  const src=new Float32Array(raw,p.offset,p.count),pos=new Float32Array(p.count/2),nor=new Float32Array(pos.length);
  for(let i=0;i<p.count;i+=6){pos.set(src.subarray(i,i+3),i/2);nor.set(src.subarray(i+3,i+6),i/2);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3));g.computeBoundingSphere();
  const mesh=new THREE.Mesh(g,materials.get(p.name));mesh.name='F04 / facade '+p.name+' '+group.children.length;group.add(mesh);
 }
 for(const o of old)o.removeFromParent();root.add(group);root.updateMatrixWorld(true);
 root.userData.s7Correction={scope:'office-floor-04',replaced:old.length,added:group.children.length};
}

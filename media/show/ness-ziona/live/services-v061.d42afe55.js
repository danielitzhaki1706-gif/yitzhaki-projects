import {packLevels,packFixed} from './compact.js';
import * as THREE from './vendor/three/build/three.module.b20d35a0.js';
import { serviceLayout } from './services-layout-v061.2876a74c.js';

/** Service fit-out proposal, separately owned; no source GLB mutations. */
export function createServicesV061(){
 const rootObject=new THREE.Group();rootObject.name='V06.1 service interiors';
 const geometry={box:new THREE.BoxGeometry(1,1,1),cylinder:new THREE.CylinderGeometry(1,1,1,20),sphere:new THREE.SphereGeometry(1,20,12)};
 const materials={porcelain:0xf1f0e8,water:0xc9dadb,stone:0xcec8bb,wood:0xa58c6d,steel:0x929c9d,black:0x344246,mirror:0xb6ced0,fabric:0x7f9791,tile:0xdbd7cd,light:0xf9f0cf};
 for(const [key,color]of Object.entries(materials))materials[key]=new THREE.MeshStandardMaterial({color,roughness:key==='porcelain'?.22:key==='mirror'?.12:key==='steel'?.28:.65,metalness:['steel','mirror'].includes(key)?.65:0});
 materials.light.emissive.setHex(0xffefce);materials.light.emissiveIntensity=.8;
 const levels=[],statistics={};
 for(const level of serviceLayout.levels){
  if(level.id==='floor-4')throw Error('Floor 4 service fit-out must remain unchanged');
  const group=new THREE.Group();group.position.y=level.elevation;rootObject.add(group);
  const batches=new Map(),roofGroups=[],cabins=[];
  function piece(item,geo,material,x,y,z,w,d,h,rotation=0,owner=group){
   const a=item.rotation||0,c=Math.cos(a),s=Math.sin(a),matrix=new THREE.Object3D();
   matrix.position.set(item.x+x*c-y*s,(item.z||0)+z,-(item.y+x*s+y*c));matrix.rotation.y=a+rotation;matrix.scale.set(w,h,d);matrix.updateMatrix();
   if(owner!==group){const mesh=new THREE.Mesh(geometry[geo],materials[material]);mesh.matrix.copy(matrix.matrix);mesh.matrixAutoUpdate=false;mesh.castShadow=true;mesh.receiveShadow=true;owner.add(mesh);return;}
   const key=geo+':'+material;if(!batches.has(key))batches.set(key,[]);batches.get(key).push(matrix.matrix.clone());
  }
  for(const item of level.items){
   const w=item.w,d=item.d,h=item.h;
   const box=(mat,x,y,z,bw,bd,bh,angle=0,owner=group)=>piece(item,'box',mat,x,y,z,bw,bd,bh,angle,owner);
   if(item.kind==='toilet'){
    piece(item,'sphere','porcelain',0,-.08,.32,.20,.29,.17);
    piece(item,'sphere','water',0,-.10,.454,.135,.20,.018);
    box('porcelain',0,.10,.20,.26,.33,.37);
    box('porcelain',0,.265,.65,.37,.15,.55);
    box('steel',0,.265,.94,.065,.045,.014);
    // Seat rim, open center; separate curved sides preserve the bowl silhouette.
    for(const x of [-.165,.165])piece(item,'sphere','porcelain',x,-.08,.465,.035,.245,.025);
    box('porcelain',0,-.30,.465,.29,.05,.04);box('porcelain',0,.15,.465,.29,.05,.04);
    if(item.accessible){for(const x of [-.29,.29]){box('steel',x,-.10,.75,.035,.65,.035);box('steel',x,.20,.59,.035,.035,.32);}}
   }else if(item.kind==='basin'){
    const bw=w||.65,bd=d||.5;
    box('wood',0,0,.43,bw,bd,.76);box('stone',0,0,.84,bw+.02,bd+.02,.055);
    piece(item,'sphere','porcelain',0,-.025,.89,bw*.38,bd*.39,.085);
    piece(item,'sphere','water',0,-.035,.946,bw*.29,bd*.28,.016);
    box('steel',0,bd/2-.065,1.00,.026,.026,.25);box('steel',0,bd/2-.13,1.11,.026,.16,.026);
    box('mirror',0,bd/2-.01,1.52,bw,.025,.68);
    box('light',0,bd/2-.04,1.88,bw*.85,.045,.025);
   }else if(item.kind==='partition'){
    box('wood',0,0,(h||2.05)/2+.12,w,d||.06,h||2.05);
    for(const x of [-w/2+.06,w/2-.06])box('steel',x,0,.08,.035,.035,.16);
   }else if(item.kind==='counter'){
    box('wood',0,0,(h||.87)/2,w,d,h||.87);box('stone',0,0,(h||.87)+.025,w+.02,d+.02,.05);
   }else if(item.kind==='cabinet'||item.kind==='shelf'){
    const hh=h||1.8;box('wood',0,0,hh/2,w,d,hh);
    if(item.kind==='shelf')for(let z=.25;z<hh;z+=.35){box('black',0,-d/2-.008,z,w-.08,.012,.24);box('wood',0,-d/2-.02,z-.13,w,.04,.035);}
    else{for(const x of [-w*.2,w*.2])box('steel',x,-d/2-.02,hh*.55,.025,.04,.15);}
   }else if(item.kind==='bench'){
    box('fabric',0,0,.46,w||1.4,d||.45,.12);for(const x of [-.5,.5])box('steel',x,0,.22,.04,(d||.45)*.8,.40);
   }else if(item.kind==='mirror')box('mirror',0,0,(item.h||1)/2+.9,w,d||.025,item.h||1);
   else if(item.kind==='floorFinish')box('tile',0,0,.015,w,d,.03);
   else if(item.kind==='liftCabin'){
    const cabin=new THREE.Group();cabin.name=`${level.id} lift cabin`;group.add(cabin);cabins.push(cabin);
    const hh=h||2.4;
    box('stone',0,0,.025,w,d,.05,0,cabin);
    box('steel',-w/2+.025,0,hh/2,.05,d,hh,0,cabin);
    box('steel',0,-d/2+.025,hh/2,w,.05,hh,0,cabin);box('steel',0,d/2-.025,hh/2,w,.05,hh,0,cabin);
    // Door side faces +X; leave center open to reveal car in the cutaway.
    const jamb=Math.max(.08,(d-1.0)/2);
    for(const yy of [-d/2+jamb/2,d/2-jamb/2])box('steel',w/2-.025,yy,hh/2,.05,jamb,hh,0,cabin);
    box('mirror',-w/2+.057,0,1.45,.018,d*.65,.9,0,cabin);
    box('wood',-w/2+.08,0,.53,.05,d-.16,.9,0,cabin);
    box('steel',-w/2+.12,0,.93,.045,d-.24,.045,0,cabin);
    box('black',w/2-.06,d/2-.27,1.16,.025,.13,.36,0,cabin);
    for(let z=1.03;z<1.31;z+=.065)box('light',w/2-.08,d/2-.27,z,.015,.035,.025,0,cabin);
    const roof=new THREE.Group();cabin.add(roof);roofGroups.push(roof);
    box('porcelain',0,0,hh+.025,w,d,.05,0,roof);box('light',0,0,hh-.02,w*.65,d*.7,.018,0,roof);
   }
  }
  for(const car of cabins)packFixed(car);
  for(const[key,matrices]of batches){const[g,m]=key.split(':');const mesh=new THREE.InstancedMesh(geometry[g],materials[m],matrices.length);matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingBox();mesh.computeBoundingSphere();mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);}
  levels.push({id:level.id,group,cabins,roofGroups});statistics[level.id]={items:level.items.length,byKind:level.items.reduce((out,item)=>(out[item.kind]=(out[item.kind]||0)+1,out),{})};
 }
 const packed=packLevels(rootObject,levels);
 return{rootObject,setModel(id,elevation=0,cutaway=false){packed(id==='full-building');rootObject.position.y=-elevation;for(const l of levels){l.group.visible=id==='full-building'||id===l.id;for(const c of l.cabins)c.visible=id!=='full-building'||l.id==='ground';for(const roof of l.roofGroups)roof.visible=!cutaway;}rootObject.visible=levels.some(l=>l.group.visible);},snapshot(){return{proposal:true,sourceGeometryChanged:false,unchangedFloor:'floor-4',levels:statistics,visibleLevels:levels.filter(l=>l.group.visible).map(l=>l.id),visibleCabins:levels.filter(l=>l.group.visible).reduce((n,l)=>n+l.cabins.filter(c=>c.visible).length,0)};},dispose(){rootObject.removeFromParent();rootObject.traverse(o=>{if(o.isInstancedMesh)o.dispose();});rootObject.clear();Object.values(geometry).forEach(g=>g.dispose());Object.values(materials).forEach(m=>m.dispose());}};
}

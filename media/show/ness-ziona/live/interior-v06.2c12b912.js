import {packLevels} from './compact.js';
import * as THREE from './vendor/three/build/three.module.b20d35a0.js';
import { interiorLayout } from './interior-layout-v06.6b4ed1a2.js';

// Reversible furnishing proposal. Source GLBs, structural dimensions and floor 3 remain untouched.
export function createInteriorV06() {
  const rootObject = new THREE.Group(); rootObject.name='V06 interior design proposal';
  const box=new THREE.BoxGeometry(1,1,1), cylinder=new THREE.CylinderGeometry(1,1,1,18);
  const sphere=new THREE.SphereGeometry(1,10,7);
  const materials={wood:0xa87b55,stone:0xd6d1c3,metal:0x3b4849,fabric:0x426065,
    sand:0xc6af94,screen:0x263a41,leaf:0x42674d,rug:0x82908b,white:0xe3e1d7};
  for(const [key,color] of Object.entries(materials)) materials[key]=new THREE.MeshStandardMaterial({color,roughness:key==='metal'?.42:.78,metalness:key==='metal'?.55:0});
  const groups=[];const stats={};
  for(const level of interiorLayout.levels) {
    const group=new THREE.Group();group.name=`V06 ${level.id} furnishings`;group.position.y=level.elevation;
    rootObject.add(group);groups.push({id:level.id,group});
    const batches=new Map();
    function piece(item,geo,mat,x,y,z,w,d,h,rotation=0) {
      const a=item.rotation||0,c=Math.cos(a),s=Math.sin(a);
      const obj=new THREE.Object3D();
      obj.position.set(item.x+x*c-y*s,z,-(item.y+x*s+y*c));obj.rotation.y=a+rotation;
      obj.scale.set(w,h,d);obj.updateMatrix();
      const key=geo+':'+mat;if(!batches.has(key))batches.set(key,[]);batches.get(key).push(obj.matrix.clone());
    }
    function chair(item,x,y,angle=0) {
      const c=Math.cos(angle),s=Math.sin(angle);
      const part=(mat,px,py,z,w,d,h)=>piece(item,'box',mat,x+px*c-py*s,y+px*s+py*c,z,w,d,h,angle);
      part('fabric',0,0,.47,.48,.48,.10);part('fabric',0,-.22,.76,.48,.07,.51);
      part('metal',0,0,.24,.055,.055,.40);
      part('metal',0,0,.060,.52,.045,.035);part('metal',0,0,.060,.045,.52,.035);
      for (const [px,py] of [[-.235,0],[.235,0],[0,-.235],[0,.235]])part('metal',px,py,.025,.05,.05,.05);
      for(const dx of [-.26,.26])part('metal',dx,-.02,.542,.03,.04,.195);
      for(const dx of [-.26,.26])part('metal',dx,0,.64,.035,.36,.035);
    }
    for(const item of level.items) {
      const w=item.w||1.6,d=item.d||.8;
      if(item.kind==='desk'||item.kind==='meeting') {
        const mw=item.kind==='meeting'?(item.w||3.2):w,md=item.kind==='meeting'?(item.d||1.2):d;
        piece(item,'box','wood',0,0,.75,mw,md,.055);
        for(const dx of [-mw/2+.12,mw/2-.12])for(const dy of [-md/2+.10,md/2-.10])piece(item,'box','metal',dx,dy,.365,.045,.045,.73);
        if(item.kind==='desk') {
          chair(item,0,-d/2-.45);
          piece(item,'box','metal',.15,.10,.87,.045,.06,.22);
          piece(item,'box','screen',.15,.10,1.04,.54,.045,.32);
          piece(item,'box','metal',.15,-.14,.79,.42,.14,.016);
          piece(item,'box','white',-.51,-.05,.79,.22,.29,.015);
          piece(item,'box','white',w/2-.23,.08,.32,.38,.55,.62);
          for (let h=.18;h<=.59;h+=.18)piece(item,'box','metal',w/2-.23,-.203,h,.115,.018,.009);
          piece(item,'cylinder','stone',-.39,.205,.83,.042,.042,.106);
          piece(item,'cylinder','metal',-.39,.205,.882,.036,.036,.004);
        } else {
          for(let x=-mw/2+.6;x<mw/2-.2;x+=.9){chair(item,x,-md/2-.45);chair(item,x,md/2+.45,Math.PI);}
          piece(item,'box','sand',0,0,.79,.35,.3,.018);
        }
      } else if(item.kind==='lounge') {
        const sw=item.w||2.2,sd=item.d||.85;
        piece(item,'box','rug',0,.45,.018,sw+.5,sd+1.3,.025);
        piece(item,'box','sand',0,0,.25,sw,sd,.36);
        piece(item,'box','fabric',0,-sd/2+.08,.63,sw,.16,.60);
        for(const x of [-sw/2+.09,sw/2-.09])piece(item,'box','fabric',x,0,.51,.18,sd,.43);
        for(const x of [-sw*.22,sw*.22])piece(item,'box','fabric',x,.04,.48,sw*.43,sd-.19,.12);
        piece(item,'cylinder','wood',0,.92,.40,.44,.44,.06);
        piece(item,'cylinder','metal',0,.92,.20,.08,.08,.38);
      } else if(item.kind==='plant') {
        piece(item,'cylinder','stone',0,0,.28,.22,.22,.56);
        piece(item,'cylinder','wood',0,0,.77,.03,.03,.8);
        for(let i=0;i<16;i++){const a=i*2.39996,r=.158+.045*Math.sin(i*5);piece(item,'sphere','leaf',r*Math.cos(a),r*Math.sin(a),.84+i*.032,.20,.078,.054+.047*Math.cos(i)**2,a);}
        piece(item,'cylinder','metal',0,0,.56,.204,.204,.014);
      } else if(item.kind==='storage') {
        piece(item,'box','white',0,0,.55,item.w||1.6,item.d||.45,1.10);
        piece(item,'box','wood',0,0,1.12,item.w||1.6,item.d||.45,.04);
        for(const x of [-.4,.4])piece(item,'box','metal',x,-(item.d||.45)/2-.01,.75,.025,.025,.16);
      } else if(item.kind==='reception') {
        piece(item,'box','wood',0,0,.53,item.w||2.6,item.d||.8,1.06);
        piece(item,'box','stone',0,0,1.08,(item.w||2.6)+.04,(item.d||.8)+.04,.05);
      }
    }
    for(const [key,matrices] of batches) {
      const [geo,mat]=key.split(':');const mesh=new THREE.InstancedMesh({box,cylinder,sphere}[geo],materials[mat],matrices.length);
      matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.instanceMatrix.needsUpdate=true;
      mesh.computeBoundingBox();mesh.computeBoundingSphere();mesh.castShadow=true;mesh.receiveShadow=true;
      mesh.name=`V06 ${level.id} ${key}`;mesh.userData={role:'furniture',proposal:true};group.add(mesh);
    }
    stats[level.id]={items:level.items.length,instances:[...batches.values()].reduce((n,a)=>n+a.length,0),drawCalls:batches.size};
  }
  const packed=packLevels(rootObject,groups);
  return {rootObject,
    setModel(modelId,elevation=0){packed(modelId==='full-building');rootObject.position.y=-elevation;for(const {id,group}of groups)group.visible=modelId==='full-building'||modelId===id;rootObject.visible=groups.some(x=>x.group.visible);},
    snapshot(){return {version:interiorLayout.version,sourceGeometryChanged:false,proposal:true,emptyFloor:'floor-3',levels:stats,visibleLevels:groups.filter(x=>x.group.visible).map(x=>x.id)};},
    dispose(){rootObject.removeFromParent();rootObject.traverse(o=>{if(o.isInstancedMesh)o.dispose();});rootObject.clear();box.dispose();cylinder.dispose();sphere.dispose();Object.values(materials).forEach(m=>m.dispose());}
  };
}

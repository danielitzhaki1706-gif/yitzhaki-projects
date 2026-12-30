import {packFixed} from './compact.js';
import * as THREE from './vendor/three/build/three.module.b20d35a0.js';

/** Independent presentation objects. Never attach to or alter a loaded source model. */
export function createPresentationV5(data) {
  if(data.schema_version!==1||!Array.isArray(data.beams))throw new Error('Unsupported presentation data');
  for(const beam of data.beams){
    if(![beam.a_m,beam.b_m].every(p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite))||
       !(beam.width_m>0&&beam.height_m>0)||Math.abs(beam.a_m[2]-beam.b_m[2])>1e-8||
       Math.hypot(beam.b_m[0]-beam.a_m[0],beam.b_m[1]-beam.a_m[1])<=0)throw new Error('Invalid horizontal presentation beam');
  }
  const rootObject=new THREE.Group();
  rootObject.name='PRESENTATION V5 · plan pergolas';rootObject.visible=false;
  rootObject.userData={presentationOnly:true,sourceClass:'plan-based-presentation',sourceGeometryChanged:false,attribution:data.attribution};
  // One geometry and material, explicitly owned by this layer and disposed once.
  const geometry=new THREE.BoxGeometry(1,1,1);
  const material=new THREE.MeshStandardMaterial({name:'V05 model ivory painted RHS',color:data.material?.color||'#e9e4d5',roughness:data.material?.roughness??.68,metalness:data.material?.metalness??.08});
  for(const beam of data.beams){
    const a=beam.a_m,b=beam.b_m,dx=b[0]-a[0],dy=b[1]-a[1];
    const mesh=new THREE.Mesh(geometry,material);
    mesh.name=`V05 pergola ${beam.id}`;
    mesh.position.set((a[0]+b[0])/2,(a[2]+b[2])/2,-(a[1]+b[1])/2);
    mesh.rotation.y=Math.atan2(dy,dx);
    mesh.scale.set(Math.hypot(dx,dy),beam.height_m,beam.width_m);
    mesh.castShadow=true;mesh.receiveShadow=true;
    mesh.userData={presentationOnly:true,sourceId:beam.source_id,sectionMm:[...beam.section_mm],terrace:beam.terrace};
    rootObject.add(mesh);
  }
  let disposed=false;
  packFixed(rootObject);
  return {
    rootObject,
    diagnostics:{version:data.version,beams:data.beams.length,bottomM:data.source_basis?.bottom_m,sourceGeometryChanged:false,sourceBasis:data.source_basis},
    setVisibility({hasRoofOrFloor5Content=false,isFloorOverview=false,isCutaway=false}={}){
      if(!disposed)rootObject.visible=Boolean(hasRoofOrFloor5Content&&!isFloorOverview&&!isCutaway);
    },
    dispose(){if(disposed)return;disposed=true;rootObject.traverse(o=>{if(o.isInstancedMesh)o.dispose()});rootObject.removeFromParent();rootObject.clear();geometry.dispose();material.dispose();},
  };
}

export async function loadPresentationV5({dataUrl,signal}={}){
  const url=new URL(dataUrl,location.href);
  if(url.origin!==location.origin)throw new Error('Presentation data must be same-origin');
  const response=await fetch(url,{signal,cache:'default'});
  if(!response.ok)throw new Error(`Presentation data HTTP ${response.status}`);
  const data=await response.json();signal?.throwIfAborted();
  const layer=createPresentationV5(data);
  if(signal?.aborted){layer.dispose();signal.throwIfAborted();}
  return layer;
}

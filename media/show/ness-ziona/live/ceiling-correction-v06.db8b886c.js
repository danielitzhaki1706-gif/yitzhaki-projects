import * as THREE from './vendor/three/build/three.module.b20d35a0.js';

// Replace only the oversized early boardroom proposal, never structural slabs.
export function correctBoardroomCeiling(root, model) {
  if (!['floor-4','full-building'].includes(model.id)) return {applied:false};
  const y=model.id==='full-building'?18.096:0;
  const matches=[];root.updateMatrixWorld(true);
  root.traverse(node=>{
    if(!node.isMesh||node.userData.role!=='ceiling'||!node.userData.suggestedCeiling)return;
    const bounds=new THREE.Box3().setFromObject(node),size=bounds.getSize(new THREE.Vector3());
    if(Math.abs(size.x-7.9)<.02&&Math.abs(size.z-4.1)<.02&&Math.abs(bounds.min.y-y-3.3)<.02)matches.push(node);
  });
  if(matches.length!==1)throw new Error(`Expected one legacy boardroom ceiling; found ${matches.length}`);
  const legacy=matches[0];legacy.visible=false;legacy.userData.v05BaseVisible=false;
  const ceiling=new THREE.Mesh(new THREE.BoxGeometry(7.63,.065,3.58),legacy.material);
  ceiling.position.set(20.17636684+7.63/2,y+3.0+.065/2,-(-3.25396825+3.58/2));
  ceiling.name='V06 boardroom ceiling · corrected clear room boundary';
  ceiling.userData={role:'ceiling',source_class:'illustrative',v06Correction:true};
  ceiling.castShadow=true;ceiling.receiveShadow=true;root.add(ceiling);
  return {applied:true,replaced:legacy.name,ceilingHeight:3,footprint:[7.63,3.58],thickness:.065,
    source:'floor4-trace boardroom',originalGlbChanged:false};
}

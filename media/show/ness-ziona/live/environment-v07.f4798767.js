import * as THREE from './vendor/three/build/three.module.b20d35a0.js';

// Shared source-local primitive inventory; no external assets or map fetches.
export function createEnvironmentDetailV7(data) {
  if (data.schema_version !== 1) throw Error('Unsupported immediate environment');
  const rootObject = new THREE.Group(); rootObject.name = 'V07 immediate landscape';
  rootObject.userData = { presentationOnly: true, sourceClass: 'source-derived-with-illustrative-finish' };
  const geometry = { box: new THREE.BoxGeometry(1,1,1), cylinder: new THREE.CylinderGeometry(1,1,1,10), sphere: new THREE.IcosahedronGeometry(1,2) };
  const foliage=geometry.sphere.getAttribute('position');
  for(let i=0;i<foliage.count;i++) {const x=foliage.getX(i),y=foliage.getY(i),z=foliage.getZ(i);const s=1+.13*Math.sin(x*23+y*17+z*31)+.06*Math.cos(z*47-x*19);foliage.setXYZ(i,x*s,y*s,z*s);}
  geometry.sphere.computeVertexNormals();
  // Grounded foliage clumps on the existing planting coordinates. Model one
  // repeatable branching prototype with non-planar folded leaves and stem facets.
  function generateBranches(steps,leaves,spread) {
  const branch=[],rgb=[];
  let seed=39;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  const face=(a,b,c,t)=>{branch.push(...a,...b,...c);rgb.push(t,t,t,t,t,t,t,t,t)};
  for(let j=0;j<steps;j++){
    const a=j*2.4,r=Math.sqrt(random())*.89;
    const end=[Math.cos(a)*r,.78*Math.sqrt(1-r*r)+.26*random(),Math.sin(a)*r];
    const base=[end[0]*.12,-.97,end[2]*.12];
    const v=(q,dx=0,dy=0,dz=0)=>[base[0]+(end[0]-base[0])*q+dx,base[1]+(end[1]-base[1])*q+dy,base[2]+(end[2]-base[2])*q+dz];
    face(v(0,-.016),v(.94),v(0,.016),.52);face(v(0,0,0,-.02),v(.94),v(0,0,0,.02),.5);
    for(let k=0;k<leaves;k++){
      const p=.21+.066*k*11/leaves+random()*.04,b=a+2.39996*k,l=(.115+.145*random())*Math.sqrt(spread);
      const stem=v(p),tip=v(p,l*Math.cos(b),.088+random()*.084,l*Math.sin(b)),mid=v(p,.5*l*Math.cos(b),.123,.5*l*Math.sin(b));
      const tint=.4+.63*p+random()*.34;
      for(const sign of [-1,1]){
        const s=.045*sign*spread,edge=[mid[0]-Math.sin(b)*s,mid[1]-.026,mid[2]+Math.cos(b)*s];
        face(stem,edge,mid,tint);face(mid,edge,tip,tint*1.12)
      }
    }
  }
  const branches=new THREE.BufferGeometry();branches.setAttribute('position',new THREE.Float32BufferAttribute(branch,3));
  branches.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));branches.computeVertexNormals();branches.computeBoundingSphere();return branches;
  }
  geometry.close=generateBranches(27,8,1.25);
  geometry.foliage=generateBranches(10,4,2.29);
  const shrubs=[];
  let close=false;
  const materials = {}, emissive = [], batches = new Map();
  for (const [id,spec] of Object.entries(data.materials)) {
    const m = new THREE.MeshStandardMaterial({name:'V07 '+id,color:spec.color,roughness:spec.roughness});
    if(spec.emissive) {m.emissive.set('#f5cf8b');m.emissiveIntensity=.12;emissive.push(m);}
    if(/^shrub/.test(id)){m.side=THREE.DoubleSide;m.vertexColors=true;m.roughness=.7}
    materials[id]=m;
  }
  for(const p of data.primitives) {
    if(!geometry[p.kind]||!materials[p.material])throw Error('Unknown V07 primitive');
    const key=(p.kind==='sphere'&&/^shrub/.test(p.material)?'foliage':p.kind)+':'+p.material;if(!batches.has(key))batches.set(key,[]);batches.get(key).push(p);
  }
  const matrix=new THREE.Matrix4(),q=new THREE.Quaternion(),position=new THREE.Vector3(),scale=new THREE.Vector3();
  for(const [key,items] of batches) {
    const [kind,mat]=key.split(':');const mesh=new THREE.InstancedMesh(geometry[kind],materials[mat],items.length);
    if(kind==='foliage')shrubs.push(mesh);
    mesh.name='V07 '+key;mesh.castShadow=true;mesh.receiveShadow=true;mesh.userData.presentationOnly=true;
    items.forEach((p,i)=>{position.set(p.position[0],p.position[2],-p.position[1]);scale.set(p.scale[0],p.scale[2],p.scale[1]);q.setFromAxisAngle(THREE.Object3D.DEFAULT_UP,p.rotation);matrix.compose(position,q,scale);mesh.setMatrixAt(i,matrix);});
    mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingBox();mesh.computeBoundingSphere();rootObject.add(mesh);
  }
  let disposed=false;
  return {rootObject,updateDistance({x,y,z},quality){
   const near=quality==='high'||quality==='ultra'||Math.hypot(x-17,y,z-19)<(close?53:48);
   if(near===close)return false;
   close=near;
   for(const m of shrubs)m.geometry=close?geometry.close:geometry.foliage;
   return true
  },diagnostics:{version:data.version,detailBandMetres:data.detail_band_m,primitives:data.primitives.length,drawCalls:batches.size,...data.statistics},
    setLook(name){for(const m of emissive)m.emissiveIntensity=name==='evening'?2.6:name==='golden'?.6:.12;},
    dispose(){if(disposed)return;disposed=true;rootObject.removeFromParent();rootObject.traverse(o=>{if(o.isInstancedMesh)o.dispose();});for(const g of Object.values(geometry))g.dispose();for(const m of Object.values(materials))m.dispose();rootObject.clear();}};
}

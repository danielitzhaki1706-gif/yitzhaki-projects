import * as THREE from './vendor/three/build/three.module.b20d35a0.js';
import { serviceLayout } from './services-layout-v061.2876a74c.js';

// Subtract only source-registered door apertures from merged wall surfaces.
// Interpolate every vertex attribute; retain geometry outside the small boxes.
export function correctServiceOpenings(root,model){
 const selected=(serviceLayout.corrections||[]).filter(c=>model.id==='full-building'||c.levelId===model.id);
 const report={applied:0,trianglesChanged:0,doors:[],sourceGlbChanged:false};
 if(!selected.length)return report;
 root.updateMatrixWorld(true);
 for(const correction of selected){
  const box=correction.threeBox; // Absolute building coordinates; isolated-floor offset below.
  if(!box||box.length!==2)throw Error('Missing reviewed opening volume');
  const offset=model.id==='full-building'?0:(model.buildingElevation||0);
  const min=[box[0][0],box[0][1]-offset,box[0][2]],max=[box[1][0],box[1][1]-offset,box[1][2]];
  let changed=0;
  root.traverse(mesh=>{
   if(!mesh.isMesh||mesh.userData.role!=='wall')return;
   const bound=new THREE.Box3().setFromObject(mesh);
   if(!bound.intersectsBox(new THREE.Box3(new THREE.Vector3(...min),new THREE.Vector3(...max))))return;
   const source=mesh.geometry,attrs=Object.entries(source.attributes),idx=source.index;
   const count=idx?idx.count:source.attributes.position.count;
   // Broad phase: one Six-Plane Cohen–Sutherland outcode per vertex. A common
   // bit proves that the entire triangle lies beyond the same aperture plane.
   // Delay all output allocation until an actual cut survives clipping.
   const positions=source.attributes.position,regions=new Uint8Array(positions.count),v=new THREE.Vector3();
   const x0=min[0]-1e-8,x1=max[0]+1e-8,y0=min[1]-1e-8,y1=max[1]+1e-8,z0=min[2]-1e-8,z1=max[2]+1e-8;
   for(let i=0;i<positions.count;i++){
    v.fromBufferAttribute(positions,i).applyMatrix4(mesh.matrixWorld);
    regions[i]=(v.x<x0?1:v.x>x1?2:0)|(v.y<y0?4:v.y>y1?8:0)|(v.z<z0?16:v.z>z1?32:0)
   }
   const edits=new Map();
   let size=count;
   function vertex(i){const values={};for(const[name,a]of attrs){values[name]=[];for(let c=0;c<a.itemSize;c++)values[name].push(a.getComponent(i,c));}
    const world=new THREE.Vector3(...values.position).applyMatrix4(mesh.matrixWorld).toArray();return{values,world};}
   function interpolate(a,b,t){const values={};for(const[name]of attrs)values[name]=a.values[name].map((n,i)=>n+(b.values[name][i]-n)*t);return{values,world:a.world.map((n,i)=>n+(b.world[i]-n)*t)};}
   function split(poly,axis,value,sign){const inside=[],outside=[];
    for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],da=(a.world[axis]-value)*sign,db=(b.world[axis]-value)*sign;const ain=da>=-1e-8,bin=db>=-1e-8;(ain?inside:outside).push(a);if(ain!==bin){const point=interpolate(a,b,da/(da-db));inside.push(point);outside.push(point);}}
    return{inside,outside};}
   for(let i=0;i<count;i+=3){
    const a=idx?idx.getX(i):i,b=idx?idx.getX(i+1):i+1,c=idx?idx.getX(i+2):i+2;
    if(regions[a]&regions[b]&regions[c])continue;
    let remaining=[vertex(a),vertex(b),vertex(c)];
    const kept=[];
    for(let axis=0;axis<3&&remaining.length;axis++){
     for(const [value,sign] of [[min[axis],1],[max[axis],-1]]){
      if(!remaining.length)break;
      const parts=split(remaining,axis,value,sign);
      const p=parts.outside;
      for(let k=1;k<p.length-1;k++)kept.push(p[0].values,p[k].values,p[k+1].values);
      remaining=parts.inside
     }
    }
    if(remaining.length>=3){edits.set(i,kept);size+=kept.length-3}
   }
   if(!edits.size)return;
   const replacement=new THREE.BufferGeometry();
   for(const [name,attribute] of attrs){
    const width=attribute.itemSize;
    const output=new THREE.BufferAttribute(new Float32Array(size*width),width);
    let cursor=0;
    // Replay source triangles and only the small set of replaced triangles in
    // their exact original order. getComponent preserves normalized values.
    for(let i=0;i<count;i+=3){
     const change=edits.get(i);
     if(change){
      for(const values of change){output.array.set(values[name],cursor);cursor+=width}
     }else{
      for(let k=i;k<i+3;k++){
       const n=idx?idx.getX(k):k;
       for(let component=0;component<width;component++)output.array[cursor++]=attribute.getComponent(n,component)
      }
     }
    }
    if(cursor!==output.array.length)throw Error('Mismatched wall attribute '+name);
    replacement.setAttribute(name,output)
   }
   if(source.groups.length){
    let cursor=0;
    for(let i=0;i<count;i+=3){
     const length=edits.get(i)?.length??3;
     if(!length)continue;
     const materialIndex=source.groups.find(g=>i>=g.start&&i<g.start+g.count)?.materialIndex||0;
     const last=replacement.groups.at(-1);
     if(last?.materialIndex===materialIndex)last.count+=length;
     else replacement.addGroup(cursor,length,materialIndex);
     cursor+=length
    }
   }
   replacement.computeBoundingBox();replacement.computeBoundingSphere();
   replacement.userData={serviceOpeningCorrection:true};mesh.geometry=replacement;
   root.userData.v061OriginalGeometries??=[];root.userData.v061OriginalGeometries.push(source);
   changed++;report.trianglesChanged+=edits.size;
  });
  if(!changed)throw Error('Source service door did not intersect any wall: '+correction.levelId);
  report.applied++;report.doors.push({levelId:correction.levelId,meshes:changed,source:correction.source,width:correction.width,height:correction.height});
 }
 return report;
}

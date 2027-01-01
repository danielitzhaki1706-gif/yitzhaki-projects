import * as THREE from './vendor/three/build/three.module.b20d35a0.js';
import {site09} from './site09.js?v=1201';
import {roadside09} from './landscape09.js';
import {relief09} from './relief09.js';
import {createRoundabout} from './island.js';
import { createEnvironmentDetailV7 } from './environment-v07.f4798767.js';

// Public derived OSM data only. Caller supplies URLs from the project manifest;
// this module never fetches source plans, photographs, or remote map services.
const v3 = (x, y, z) => [x, z, -y];
const addQuad = (out, a, b, c, d) => out.push(...a, ...b, ...d, ...b, ...c, ...d);
function geometry(values, indices = null) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(values, 3));
  if(indices)g.setIndex(indices);
  g.computeVertexNormals(); g.computeBoundingSphere(); return g;
}

/** Owns data-created resources and transfers exclusive ownership of treeScene. */
export function createContextV5(data, { treeScene = null, site = null } = {}) {
  if (data.schema_version !== 1) throw new Error('Unsupported context schema');
  const rootObject = new THREE.Group();
  rootObject.name = 'PRESENTATION V5 · OSM context';
  rootObject.userData = { presentationOnly: true, sourceClass: 'illustrative-context', attribution: data.attribution };
  const ownedGeometries = new Set(), ownedMaterials = new Set(), ownedTextures = new Set();
  const meshes = [], glassMaterials = [];
  let disposed = false;
  const ownMaterial = (m) => {
    ownedMaterials.add(m);
    for (const value of Object.values(m)) if (value?.isTexture) ownedTextures.add(value);
    return m;
  };
  const material = (name, color, roughness = .85) => ownMaterial(new THREE.MeshStandardMaterial({ name, color, roughness }));
  const mat = {
    asphalt: material('V05 context asphalt', '#50545a', .94),
    sidewalk: material('V05 context concrete walk', '#b7b0a1', .88),
    cycleway: material('V05 context cycle route', '#72918c', .91),
    green: material('V05 context dry Mediterranean ground', '#818468', 1),
    horizon: material('V05 context horizon ground', '#898778', 1),
    curb: material('V05 context curb edge', '#bfb8a9', .9),
  };
  for(const [name,color] of Object.entries(data.environment_v07?.surface_materials || {})) mat[name]=material('V07 '+name,color,1);
  if(data.environment_v07){
   mat.horizon.color.set('#83826a');mat.soil.color.set('#89846b');
   mat.asphalt.color.set('#525861');mat.cycleway.color.set('#758887');
   mat.sidewalk.color.set('#bdb4a0')
  }
  const add = (g, m, name, castShadow = false) => {
    ownedGeometries.add(g); const mesh = new THREE.Mesh(g, m);
    mesh.name = name; mesh.castShadow = castShadow; mesh.receiveShadow = true;
    mesh.userData.presentationOnly = true;
    rootObject.add(mesh); meshes.push(mesh); return mesh;
  };
  // All 35 markings have one finish. Merge them without changing vertices.
  const surfaces=[],lines={kind:'marking',id:'08 / road markings',vertices:[],indices:[]};
  if(site){site.addCrowns(data.trees);rootObject.add(site.root)}
  for(const item of site?[]:data.surfaces){
    if(item.kind==='marking'&&!item.colors){
     const offset=lines.vertices.length;
     lines.vertices.push(...item.vertices);
     for(const i of item.indices)lines.indices.push(i+offset)
    }else surfaces.push(item)
  }
  if(lines.vertices.length)surfaces.push(lines);
  const maps=new Map();
  for (const surface of surfaces) {
    const values = surface.vertices.flatMap(([x,y,z]) => v3(x,y,z));
    // Blender planar triangulation winding maps correctly to Y-up.
    const g=geometry(values,surface.indices);
    let m=mat[surface.kind];
    if(surface.colors){g.setAttribute('color',new THREE.Float32BufferAttribute(surface.colors.flat(),3));m=ownMaterial(m.clone());m.vertexColors=true;}
    if(['soil','asphalt','sidewalk','green','cycleway'].includes(surface.kind)){
      const positions=g.getAttribute('position'),uv=new Float32Array(positions.count*2);
      for(let i=0;i<positions.count;i++){uv[i*2]=positions.getX(i);uv[i*2+1]=positions.getZ(i)}
      g.setAttribute('uv',new THREE.BufferAttribute(uv,2));
      const terrain=['soil','green'].includes(surface.kind);
      if(!maps.has(terrain)){
      const n=256,bytes=new Uint8Array(n*n*4);
      let seed=42273;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
      const bands=[4,8,16,32,64,128].map(size=>({size,weight:1/Math.pow(size*.25,.35),v:Array.from({length:size*size},()=>rand()-.5)}));
      for(let y=0;y<n;y++)for(let x=0;x<n;x++){
        let v=0;for(const b of bands){
          const u=x*b.size/n,w=y*b.size/n,i=u|0,j=w|0,tx=u-i,ty=w-j;
          const a=(r,c)=>b.v[(r%b.size)*b.size+(c%b.size)];
          v+=((1-tx)*((1-ty)*a(i,j)+ty*a(i,j+1))+tx*((1-ty)*a(i+1,j)+ty*a(i+1,j+1)))*b.weight
        }
        const grain=(rand()-.5)*(terrain?.17:.12),shade=Math.max(.42,Math.min(1,.84+grain+(terrain?.19:.118)*v));
        const r=4*(y*n+x);bytes[r]=shade*255;bytes[r+1]=Math.min(1,shade+(terrain?.075:0)*v)*255;bytes[r+2]=shade*255;bytes[r+3]=255
      }
      const map=new THREE.DataTexture(bytes,n,n);ownedTextures.add(map);map.generateMipmaps=true;map.wrapS=map.wrapT=THREE.RepeatWrapping;
      map.repeat.setScalar(terrain?.021:.21);map.magFilter=THREE.LinearFilter;map.minFilter=THREE.LinearMipmapLinearFilter;map.anisotropy=4;map.needsUpdate=true;maps.set(terrain,map);
      }
      m.map=maps.get(terrain);
    }
    add(g, m, surface.id);
  }
  // Below the existing 600 m diameter terrain at the overlap, never over a ramp.
  const horizon = new THREE.RingGeometry(290, data.horizon_radius_m || 1200, 128);
  horizon.rotateX(-Math.PI / 2); horizon.translate(18, -1.135, 20);
  add(horizon, mat.horizon, 'V05 horizon extension');
  for (const building of data.buildings) {
    const wall = [], glass = [], roof = [];
    const outline = building.polygon, h = building.height_m, z = building.base_z;
    // Illustrative window bands express mass/scale, not a surveyed neighbor facade.
    for (let i=0; i<outline.length; i++) {
      const a=outline[i], b=outline[(i+1)%outline.length];
      const edge = (lo,hi,out) => addQuad(out,v3(a[0],a[1],z+lo),v3(b[0],b[1],z+lo),v3(b[0],b[1],z+hi),v3(a[0],a[1],z+hi));
      for (let floor=0;floor<h;floor+=3.3) {
        const lo=floor+.85, hi=Math.min(floor+2.65,h-.15);
        edge(floor,Math.min(lo,h),wall);
        if (hi>lo) edge(lo,hi,glass);
        const tail=Math.max(hi,lo),end=Math.min(floor+3.3,h);
        if(tail<end)edge(tail,end,wall);
      }
    }
    const shape = new THREE.Shape(outline.map(([x,y]) => new THREE.Vector2(x,y)));
    const rg = new THREE.ShapeGeometry(shape); rg.rotateX(-Math.PI/2); rg.translate(0,z+h,0);
    const hue = Number(building.id.slice(-3))%4;
    const stone = material(`V05 neighbor ${building.id}`, ['#b8b4aa','#babcb8','#b1b6b4','#bdb6a9'][hue], .87);
    const glazing = material(`V05 neighbor window bands ${building.id}`, '#526670', .34);
    glazing.metalness=.12; glazing.envMapIntensity=.65;
    glazing.emissive.set('#e4c48a'); glazing.emissiveIntensity=0; glassMaterials.push(glazing);
    // Double-sided bounded massing tolerates OSM ring winding, which varies.
    stone.side=THREE.DoubleSide;glazing.side=THREE.DoubleSide;
    add(geometry(wall),stone,`OSM ${building.id} mass`,true);
    add(geometry(glass),glazing,`OSM ${building.id} windows`,false);
    add(rg,stone,`OSM ${building.id} roof`,true);
  }
  if (!site&&data.curb_edges?.length) {
    const values=[];
    for (const [a,b] of data.curb_edges) addQuad(values,v3(a[0],a[1],a[2]-.125),v3(b[0],b[1],b[2]-.125),v3(b[0],b[1],b[2]),v3(a[0],a[1],a[2]));
    mat.curb.side=THREE.DoubleSide;add(geometry(values),mat.curb,'V05 road curb edges');
  }
  let treeMeshCount=0,nearTreeCount=0,instancedTreeTriangles=0;
  const lodTreeMeshes={near:0,far:0};
  const garden=createRoundabout(site?.herbs),land=roadside09(),ridge=relief09();rootObject.add(garden.root,land.root,ridge.root);
  const center=t=>Math.hypot(t.x-18,t.y+20);
  const nearest=data.trees.slice().sort((a,b)=>center(a)-center(b)).slice(0,3);
  const cells=new Map(),nearCompact=new THREE.Group(),nearFull=new THREE.Group();
  rootObject.add(nearCompact,nearFull);nearFull.visible=false;
  // Separate stable spatial batches for frustum culling. Instancing preserves
  // every surveyed context transform and all illustrative per-tree heights.
  for(const tree of data.trees){
   if(nearest.includes(tree))continue;
   const id=Math.floor((tree.x+25)/100)+'-'+Math.floor((tree.y+25)/100);
   if(!cells.has(id))cells.set(id,[]);cells.get(id).push(tree)
  }
  const farTrees=[];
  // The compact 08 crown is already authored as independent groups of leaves.
  // At distance keep one complete sprig per four, broadening only that sprig
  // about its own centroid. Preserve the branchwork and stored pivot.
  function reduceCrown(g){
   if(!g.index||g.attributes.position.count!==14325)return g;
   const reduced=g.clone(),p=reduced.attributes.position,f=g.index.array;
   const id=Uint32Array.from({length:p.count},(_,i)=>i);
   function head(i){while(id[i]!==i){id[i]=id[id[i]];i=id[i]}return i}
   for(let i=0;i<f.length;i+=3){
    const a=head(f[i]);id[head(f[i+1])]=a;id[head(f[i+2])]=a
   }
   const groups=new Map(),keep=new Set(),center=new THREE.Vector3(),v=new THREE.Vector3();
   for(let i=0;i<id.length;i++){const k=head(i);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(i)}
   let tiny=0;
   for(const [key,list]of groups){
    if(list.length>8||list.length===3){keep.add(key);continue}
    if(tiny++%4)continue;
    keep.add(key);center.set(0,0,0);
    for(const i of list)center.add(v.fromBufferAttribute(p,i));
    center.divideScalar(list.length);
    for(const i of list){
     v.fromBufferAttribute(p,i).sub(center).multiplyScalar(1.84).add(center);p.setXYZ(i,v.x,v.y,v.z)
    }
   }
   const idx=[];
   for(let i=0;i<f.length;i+=3)if(keep.has(head(f[i])))idx.push(f[i],f[i+1],f[i+2]);
   reduced.setIndex(idx);reduced.computeBoundingSphere();ownedGeometries.add(reduced);return reduced
  }
  function treeDistance(p,q){
   let changed=false;
   for(const {mesh,original,reduced,items}of farTrees){
    const detailed=q==='high'||q==='ultra'||items.some(t=>Math.hypot(t.x-p.x,t.y+p.z,p.y)<(mesh.geometry===original?65:57));
    const value=detailed?original:reduced;
    if(mesh.geometry!==value){mesh.geometry=value;changed=true}
   }
   return changed
  }
  function batch(geo,mat,instances,object,near,transform){
   const group=new THREE.InstancedMesh(geo,mat,instances.length);
   const matrix=new THREE.Matrix4(),q=new THREE.Quaternion(),pos=new THREE.Vector3(),scale=new THREE.Vector3();
   const tint=new THREE.Color();
   instances.forEach((t,i)=>{
    const s=t.height_m/data.tree_asset.height_m;
    pos.set(t.x,t.z,-t.y);q.setFromAxisAngle(THREE.Object3D.DEFAULT_UP,t.rotation);
    scale.set(s*(1.10+.15*Math.cos(t.rotation)),s,s*(1.08+.13*Math.sin(t.rotation)));
    group.setMatrixAt(i,matrix.compose(pos,q,scale).multiply(transform));
    group.setColorAt(i,tint.setRGB(.91+.13*Math.sin(2*t.rotation),.9+.17*Math.cos(t.rotation),.82+.2*Math.cos(3*t.rotation)))
   });
   group.castShadow=near||instances.some(t=>center(t)<140);
   group.receiveShadow=true;group.computeBoundingSphere();group.computeBoundingBox();
   group.name='08 street trees '+treeMeshCount++;
   object.add(group);meshes.push(group);
   if(object!==nearFull){
    lodTreeMeshes[near?'near':'far']++;instancedTreeTriangles+=(geo.index?.count??geo.getAttribute('position').count)/3*instances.length
   }
  }
  if(treeScene){
   treeScene.updateMatrixWorld(true);nearTreeCount=nearest.length;
   treeScene.traverse(source=>{
    if(!source.isMesh)return;
    const g=source.geometry,m=source.material;
    if(!g.attributes.normal)g.computeVertexNormals();
    ownedGeometries.add(g);ownMaterial(m);
    batch(g,m,nearest,nearCompact,true,source.matrixWorld);
    const reduced=reduceCrown(g);
    for(const items of cells.values()){
     batch(reduced,m,items,rootObject,false,source.matrixWorld);
     const mesh=meshes.at(-1);
     farTrees.push({mesh,original:g,reduced,items})
    }
   })
  }
  function attachFullTrees(asset){
   asset.updateMatrixWorld(true);
   asset.traverse(source=>{
    if(!source.isMesh)return;
    ownedGeometries.add(source.geometry);ownMaterial(source.material);
    if(disposed){source.geometry.dispose();source.material.dispose();return}
    if(source.userData?.contextLod!=='near')return;
    const m=source.material;
    if(m.name==='island_tree_02_leaves'&&m.map){
     m.map=m.map.clone();m.map.colorSpace=THREE.LinearSRGBColorSpace;m.map.needsUpdate=true;
     m.alphaTest=.22;m.alphaToCoverage=true;m.side=THREE.DoubleSide;ownedTextures.add(m.map)
    }
    batch(source.geometry,m,nearest,nearFull,true,source.matrixWorld)
   })
  }
  const detail=data.environment_v07?createEnvironmentDetailV7(data.environment_v07):null;
  if(detail)rootObject.add(detail.rootObject);
  const diagnostics = {
    survey09:site?.report||null,land09:land.report,relief09:ridge.report,groundcover:garden.counts,version:data.version,buildings:data.buildings.length,roads:data.roads.length,trees:treeScene?data.trees.length:0,
    instancedTreeMeshes:treeMeshCount,shadowCastingTrees:nearTreeCount,lodTreeMeshes,instancedTreeTriangles,drawObjects:meshes.length,registration:data.registration,
    attribution:data.attribution,sourceGeometryChanged:false,
    immediateEnvironment:detail?.diagnostics || null,
  };
  return {
    rootObject, diagnostics,updateDistance:(p,q)=>{const near=garden.updateDistance(p),trees=treeDistance(p,q);return detail?.updateDistance(p,q)||near||trees},attachFullTrees,selectTrees:detailed=>{nearFull.visible=detailed&&nearFull.children.length>0;nearCompact.visible=!nearFull.visible;diagnostics.nativeNear=nearFull.visible},
    setLook(name) { if (!disposed) {for (const m of glassMaterials) m.emissiveIntensity=name==='evening'?.24:name==='golden'?.035:0;detail?.setLook(name);} },
    dispose() {
      if (disposed) return;disposed=true;rootObject.removeFromParent();
      detail?.dispose();garden.dispose();land.dispose();ridge.dispose();site?.dispose();
      for(const m of meshes) if(m.isInstancedMesh) m.dispose();
      for(const g of ownedGeometries)g.dispose();for(const m of ownedMaterials)m.dispose();for(const t of ownedTextures)t.dispose();
      rootObject.clear();
    },
  };
}

/** Fetches only caller-supplied same-origin manifest/tree; no global singleton. */
export async function loadContextV5({ dataUrl, treeUrl, loader, signal, quality='balanced', changed=()=>{} } = {}) {
  const base=new URL(dataUrl,location.href),tree=new URL(treeUrl,location.href);
  if(base.origin!==location.origin||tree.origin!==location.origin)throw Error('Local context only');
  async function load(url,kind){
   const r=await fetch(url,{signal,cache:'default'});if(!r.ok)throw Error('Context '+r.status);
   if(kind==='data')return r.json();
   const gltf=await loader.parseAsync(await r.arrayBuffer(),new URL('.',url).href);
   return gltf.scene
  }
  const [data,compact,site]=await Promise.all([load(base,'data'),load(new URL('./assets/context/canopy08.glb',import.meta.url),'mesh'),site09(signal).catch(e=>{if(!signal?.aborted)console.warn('Using original landscape.',e);return null})]);
  const result=createContextV5(data,{treeScene:compact,site});
  if(signal?.aborted){result.dispose();signal.throwIfAborted();}
  let wanted=false,phase='idle',done=false;
  const dispose=result.dispose;
  result.dispose=()=>{done=true;dispose()};
  result.setQuality=q=>{
    wanted=q==='high'||q==='ultra';
    result.selectTrees(wanted&&phase==='ready');
    if(wanted&&phase==='idle'){
     phase='loading';
     load(tree,'mesh').then(asset=>{
      if(done){asset.traverse(x=>{x.geometry?.dispose();x.material?.dispose()});return}
      result.attachFullTrees(asset);phase='ready';result.selectTrees(wanted);changed()
     }).catch(err=>{phase='fallback';console.warn('Retaining compact trees',err)});
    }
  };
  result.setQuality(quality);
  return result;
}

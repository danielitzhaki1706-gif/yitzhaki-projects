/* PRESENTATION V5. Deterministic metric finish details adapted from the local
   Beit Heller viewer. These are illustrative finishes, not product scans.
   Source geometry, transforms, source UVs and original materials stay intact. */
import * as THREE from './vendor/three/build/three.module.b20d35a0.js';
import { installFacadeAtmosphere, guardedShaderReplace } from './facade-atmosphere.13e89a9b.js';

const VERSION = 'v05.7-r186';
const roots = new WeakMap();
const meanColors = new WeakMap();
/* CPU pixels only. Texture objects, GPU allocations and disposal remain owned
   by each model. These private typed arrays are never mutated after creation. */
const pixelCache = new Map();
const pixelWarmups = new Map();
import {profiles,createMaterialDetailPixels} from './pixel-source.js';
export {createMaterialDetailPixels};
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
export function classifyMaterialDetail(material, meshName = '') {
  const n = (material.name || '').toLowerCase().replace(/\.\d{3}$/, '');
  const mesh = meshName.toLowerCase();
  if (material.userData?.presentationV5Detail || material.isMeshBasicMaterial || material.alphaTest > 0 || material.alphaMap) return null;
  if (/leaf|leaves|vegetation|foliage|screen|paper|\bink\b|^light(?:[._ ]|$)|luminaire|diffuser|display|signage|road marking|line paint/.test(n) || /^(text|label)(\.|\s|$)/.test(mesh)) return null;
  if (/finish v2\s*\/\s*glazing/.test(n) || n === 'facade_glass') return 'facadeGlass';
  if (/entry_clear_glass|^glass$|guard glass|clear.*glass/.test(n)) return 'glass';
  if (/finish v2\s*\/\s*spandrel|facade_spandrel/.test(n)) return 'cladding';
  if (/carpet/.test(n)) return 'carpet';
  if (/oak|timber deck|\bwood\b/.test(n)) return 'wood';
  /* v2_worktop is the solid kitchen/sink countertop in interior_finish_v2.py. */
  if (/limestone|stone|porcelain|site pavers|cafe_tile|bar_stone|v2_worktop|cafe_floor|paver|tile/.test(n)) return 'stone';
  if (/warm_white|v2_wall_base|core v2\s*\/\s*paint|cream|plaster/.test(n)) return 'plaster';
  if (/v2_upholstery|fabric|leather|v2_outdoor_cloth/.test(n)) return 'fabric';
  if (/site_context_grass|soil|site_bed/.test(n)) return 'ground';
  if (/site_cycleway|asphalt|אספלט|כביש/.test(n)) return 'asphalt';
  if (/concrete|בטון/.test(n)) return 'concrete';
  if (/metal|v2_brushed|brushed stainless|silver|powder coated|powder coat|dark frame|ivory aluminium|entry_frame|entry_head|v2_outdoor_frame|roof_duct|roof_louver/.test(n)) return 'metal';
  return null;
}

function cachedMaterialDetailPixels(role, size) {
  const key = `${role}/${size}`;
  if (!pixelCache.has(key)) pixelCache.set(key, Object.freeze(createMaterialDetailPixels(role, size)));
  return pixelCache.get(key);
}

export function materialDetailPixelCacheInfo() {
  const entries = [...pixelCache.entries()].map(([key, pixels]) => ({ key, size: pixels.size, bytes: pixels.detail.byteLength + pixels.normal.byteLength }));
  return { profiles: entries.length, bytes: entries.reduce((sum, item) => sum + item.bytes, 0),
    lowBytes: entries.filter(item => item.size === 256).reduce((sum, item) => sum + item.bytes, 0),
    desktopBytes: entries.filter(item => item.size === 512).reduce((sum, item) => sum + item.bytes, 0),
    scope: 'page-lifetime CPU pixels; no shared Texture objects or GPU allocations' };
}

export function prewarmMaterialDetailPixels({ low = false } = {}) {
  const size = low ? 256 : 512;
  if (!pixelWarmups.has(size)) {
    const warmup = new Promise(resolve=>{
      let thread,closed=false;
      const end=()=>{if(closed)return;closed=true;clearTimeout(deadline);thread?.terminate();resolve()};
      // A blocked worker, slow CPU or script-load error falls back to the same
      // deterministic per-role synchronous cache below. No textures are skipped.
      const deadline=setTimeout(end,1400);
      try{
       thread=new Worker(new URL('./pixel-thread.js',import.meta.url),{type:'module',name:'finish-08'});
       thread.onmessage=({data})=>{
        if(data.ready){end();return}
        const key=data.role+'/'+size;
        if(!pixelCache.has(key))pixelCache.set(key,Object.freeze(data.pixels));
       };
       thread.onerror=end;
       thread.postMessage({size});
      }catch(e){end()}
    });
    pixelWarmups.set(size, warmup);
    warmup.catch(() => { pixelWarmups.delete(size); });
  }
  return pixelWarmups.get(size).then(() => materialDetailPixelCacheInfo());
}

function createTextures(role, channel, low) {
  const pixels = cachedMaterialDetailPixels(role, low ? 256 : 512), out = {};
  for (const key of ['detail', 'normal']) {
    const texture = new THREE.DataTexture(pixels[key], pixels.size, pixels.size, THREE.RGBAFormat);
    texture.name = `PRESENTATION V5 / ${role} / ${key}`;
    texture.channel = channel; texture.colorSpace = THREE.NoColorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.magFilter = THREE.LinearFilter; texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.generateMipmaps = true; texture.anisotropy = low ? 2 : 8; texture.needsUpdate = true;
    out[key] = texture;
  }
  return out;
}

function installAlbedoDetail(material, role, diagnostics) {
  const p = profiles[role];
  const deck=/timber deck/i.test(material.name);
  const tile=role==='stone'&&/presentation stone_floor/.test(material.name);
  const broadWeight = ['stone', 'plaster', 'wood', 'fabric', 'carpet'].includes(role) ? 0 : .16;
  material.onBeforeCompile = shader => {
    const inject = (source, marker, code) => guardedShaderReplace(source, marker, code, diagnostics, `material ${role}`);
    shader.fragmentShader = inject(shader.fragmentShader, '#include <common>', `#include <common>
float v5FinishHash(vec2 p) { return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
float v5FinishNoise(vec2 p) { vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(v5FinishHash(i),v5FinishHash(i+vec2(1.,0.)),f.x),mix(v5FinishHash(i+vec2(0.,1.)),v5FinishHash(i+vec2(1.,1.)),f.x),f.y); }`);
    shader.fragmentShader = inject(shader.fragmentShader, '#include <color_fragment>', `#include <color_fragment>
#ifdef USE_ROUGHNESSMAP
float v5FinishFine=texture2D(roughnessMap,vRoughnessMapUv).r;
vec2 v5FinishMetres=vRoughnessMapUv*vec2(${p.period[0].toFixed(5)},${p.period[1].toFixed(5)});
float v5FinishBroad=v5FinishNoise(v5FinishMetres/13.0)*.7+v5FinishNoise(v5FinishMetres/4.73+vec2(8.19,1.47))*.3;
diffuseColor.rgb*=1.0+${p.variation.toFixed(4)}*((v5FinishFine-.5)*.85+(v5FinishBroad-.5)*${broadWeight.toFixed(3)});
${deck?`
float board09=floor(v5FinishMetres.y/.132);
float w09=mod(v5FinishMetres.y,.132);
float start09=v5FinishHash(vec2(board09,4.))*2.15;
float d09=mod(v5FinishMetres.x+start09,2.15);
float seam09=min(min(d09,2.15-d09),min(w09,.132-w09));
float aa09=max(.0009,fwidth(seam09));
float gap09=1.-smoothstep(.0009,.0024+aa09,seam09);
float joint09=floor((v5FinishMetres.x+start09)/2.15);
float phase09=(v5FinishHash(vec2(board09,joint09))-.5)*.215;
vec2 grain09=vec2(v5FinishMetres.x*1.7,v5FinishMetres.y*106.+1.7*sin(v5FinishMetres.x*.75+board09));
float ring09=(v5FinishNoise(grain09)-.5)*.32;
diffuseColor.rgb*=vec3(.96,.92,.86)*(1.+phase09+ring09-gap09*.69*clamp(.007/aa09,.12,1.));
`:''}
${tile?`
vec2 grid=v5FinishMetres/vec2(1.2,.6);
vec2 worldDistance=min(fract(grid),vec2(1.)-fract(grid))*vec2(1.2,.6);
float grout=min(worldDistance.x,worldDistance.y);
float width=max(fwidth(grout),.0004);
float line=(1.-smoothstep(.0009,.0025+width,grout))*clamp(.003/width,.0,1.);
float stoneVariation=v5FinishHash(floor(grid))-.5;
diffuseColor.rgb *= 1.+stoneVariation*.125 - line*.58 + (v5FinishNoise(v5FinishMetres*vec2(2.,5.3))-.5)*.07;
`:''}
#endif`);
  };
  material.customProgramCacheKey = () => `ness-ziona-${VERSION}-${role}-${tile}-${deck}`;
}

function installClearPaneDetail(material, diagnostics) {
  const previousCompile = material.onBeforeCompile;
  const previousKey = material.customProgramCacheKey();
  material.onBeforeCompile = function(shader, renderer) {
    previousCompile.call(this, shader, renderer);
    const inject = (source, marker, code, label) => guardedShaderReplace(source, marker, code, diagnostics, label);
    const transmission = inject(THREE.ShaderChunk.transmission_fragment, 'n, v, material.roughness,', 'n, v, roughnessFactor,', 'clear pane r186 roughness');
    /* These thin architectural panes transmit a clear view. Sample their
       existing framebuffer at LOD0; reflection roughness remains untouched.
       The old <=.02 threshold left .045 facade glass in the bicubic blur path. */
    const sampler = inject(THREE.ShaderChunk.transmission_pars_fragment, 'return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );', 'return textureLod( transmissionSamplerMap, fragCoord.xy, 0.0 );', 'clear pane r186 sampling');
    shader.fragmentShader = inject(shader.fragmentShader, '#include <transmission_pars_fragment>', sampler, 'clear pane sampler chunk');
    shader.fragmentShader = inject(shader.fragmentShader, '#include <transmission_fragment>', transmission, 'clear pane transmission chunk');
  };
  material.customProgramCacheKey = () => `${previousKey}|ness-ziona-${VERSION}-clear-pane`;
}

function sourceMeanColor(source) {
  const image = source.map?.image;
  if (!image || typeof document === 'undefined') return null;
  if (meanColors.has(image)) return meanColors.get(image).clone().multiply(source.color);
  try {
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 32;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    context.drawImage(image, 0, 0, 32, 32);
    const pixels = context.getImageData(0, 0, 32, 32).data, color = new THREE.Color(), sum = new THREE.Color(0, 0, 0);
    for (let i = 0; i < pixels.length; i += 4) {
      color.setRGB(pixels[i] / 255, pixels[i + 1] / 255, pixels[i + 2] / 255, THREE.SRGBColorSpace);
      sum.add(color);
    }
    sum.multiplyScalar(1 / (pixels.length / 4)); meanColors.set(image, sum);
    return sum.clone().multiply(source.color);
  } catch (error) {
    console.warn('[presentation-v5] Could not sample source finish mean; retaining original map.', source.name, error.message);
    return null;
  }
}

function refineMaterial(source, role, textures, diagnostics, buildingElevation) {
  const physical = ['facadeGlass', 'glass', 'fabric', 'cladding'].includes(role);
  let material;
  if (physical && !source.isMeshPhysicalMaterial) {
    material = new THREE.MeshPhysicalMaterial();
    THREE.MeshStandardMaterial.prototype.copy.call(material, source);
    material.defines = { ...material.defines, STANDARD: '', PHYSICAL: '' };
  } else material = source.clone();
  material.userData = { ...source.userData, source_class: 'illustrative', presentationV5Detail: { version: VERSION, role } };
  if (role === 'facadeGlass' || role === 'glass') {
    const color = material.color;
    /* Preserve the authored FINISH V2 glazing response: the earlier .74
       transmission introduced a visible opaque-diffuse veil in the A/B. */
    if (role === 'facadeGlass') color.setRGB(.78, .895, .93);
    else color.lerp(new THREE.Color(1, 1, 1), .70);
    material.metalness = 0; material.roughness = role === 'facadeGlass' ? .058 : .022;
    material.transmission = role === 'facadeGlass' ? .94 : .985;
    material.ior = role === 'facadeGlass' ? 1.52 : 1.5; material.thickness = 0; material.opacity = 1;
    material.transparent = false; material.depthWrite = true; material.depthTest = true; material.forceSinglePass = true;
    material.clearcoat = 0; material.specularIntensity = 1; material.envMapIntensity = role === 'facadeGlass' ? 1.3 : 1;
    material.roughnessMap = null; material.normalMap = null; material.bumpMap = null;
    /* The pane patch must also run on facade glazing. Three's transmission
       chunk otherwise samples with reflection antialiasing roughness, which
       includes geometric-normal derivatives. Occupancy composes after it. */
    installClearPaneDetail(material, diagnostics);
    if (role === 'facadeGlass') installFacadeAtmosphere(material, { buildingElevation, diagnostics });
  } else {
    if (['stone', 'plaster', 'wood'].includes(role) && source.map) {
      /* Legacy authored albedo contains broad sine waves. Preserve its mean
         color, then substitute only the V5 finish layer, never the source. */
      const mean = sourceMeanColor(source);
      if (mean) { material.color.copy(mean); material.map = null; material.userData.presentationV5Detail.replacedLegacyAlbedo = true; }
    }
    material.roughness = 1; material.roughnessMap = textures.detail;
    material.normalMap = textures.normal; material.normalMapType = THREE.TangentSpaceNormalMap; material.normalScale.set(1, 1);
    material.bumpMap = null;
    if (role !== 'metal') material.metalness = 0;
    if (/site pavers/.test(source.name)) material.color.multiplyScalar(.72);
    if (/leather/.test(source.name))material.color.setRGB(.037,.069,.061);
    if (/^oak\.001/.test(source.name)&&buildingElevation===18.096)material.color.setRGB(.24,.097,.037);
    if (/^cream\.001/.test(source.name)&&buildingElevation===0)material.color.setRGB(.39,.138,.061);
    if (/presentation stone_floor/.test(source.name))material.color.setRGB(.50,.465,.385);
    if (/entry_frame|ivory aluminium|powder coated|dark frame/.test(source.name))material.color.lerp(new THREE.Color('#a99981'),.18);
    if (role === 'fabric') { material.sheen = .28; material.sheenRoughness = .82; material.sheenColor.copy(material.color); }
    if (role === 'cladding') { material.color.setRGB(.135,.208,.246);material.metalness=.42;material.roughness=.41;material.envMapIntensity=1.14;material.clearcoat = .55; material.clearcoatRoughness = .148; }
    installAlbedoDetail(material, role, diagnostics);
    // The optimized GLB batches 8,114 original signage vertices together
    // with unrelated dark hardware. Refinish only those letters in brass.
    if (source.name==='metal.002' && buildingElevation===0){
      const prev=material.onBeforeCompile,prevKey=material.customProgramCacheKey();
      material.onBeforeCompile=function(shader,renderer){
        prev.call(this,shader,renderer);
        shader.vertexShader=guardedShaderReplace(shader.vertexShader,'#include <common>', '#include <common>\nvarying vec3 architecturalPoint;',diagnostics,'brass vertex');
        shader.vertexShader=guardedShaderReplace(shader.vertexShader,'#include <project_vertex>', '#include <project_vertex>\narchitecturalPoint=(modelMatrix*vec4(transformed,1.)).xyz;',diagnostics,'brass position');
        shader.fragmentShader=guardedShaderReplace(shader.fragmentShader,'#include <common>', '#include <common>\nvarying vec3 architecturalPoint;',diagnostics,'brass fragment');
        shader.fragmentShader=guardedShaderReplace(shader.fragmentShader,'#include <emissivemap_fragment>',`#include <emissivemap_fragment>
          if (all(greaterThan(architecturalPoint,vec3(16.64,1.99,16.745))) && all(lessThan(architecturalPoint,vec3(18.56,2.59,16.782)))){
            diffuseColor.rgb=vec3(.94,.70,.36);metalnessFactor=.62;roughnessFactor=.32;
            totalEmissiveRadiance+=vec3(.15,.086,.039);
          }`,diagnostics,'brass finish')
      };
      material.customProgramCacheKey=()=>prevKey+'|lobby07';
    }
  }
  material.needsUpdate = true;
  return material;
}

function metricGeometry(source, matrixWorld, period, channel) {
  const positions = source.getAttribute('position'), normals = source.getAttribute('normal');
  const geometry = new THREE.BufferGeometry();
  geometry.name = source.name;
  geometry.setIndex(source.index);
  for (const [name, attribute] of Object.entries(source.attributes)) {
    /* UV0 tangents cannot describe UV1 mapping. Derivative tangents are used;
       the untouched source tangent attribute remains on the source geometry. */
    if (name !== 'tangent') geometry.setAttribute(name, attribute);
  }
  geometry.groups = source.groups.map(group => ({ ...group }));
  geometry.drawRange = { ...source.drawRange };
  geometry.morphAttributes = { ...source.morphAttributes };
  geometry.morphTargetsRelative = source.morphTargetsRelative;
  geometry.boundingBox = source.boundingBox?.clone() || null;
  geometry.boundingSphere = source.boundingSphere?.clone() || null;
  const uv = new Float32Array(positions.count * 2);
  const point = new THREE.Vector3(), normal = new THREE.Vector3();
  const normalMatrix = new THREE.Matrix3().getNormalMatrix(matrixWorld);
  for (let i = 0; i < positions.count; i++) {
    /* Attribute getters decode normalized integer accessors. The full world
       matrix then decodes the quantization scale AND origin, preserving both
       metric wavelength and texture phase across compressed derivatives. */
    point.fromBufferAttribute(positions, i).applyMatrix4(matrixWorld);
    normal.fromBufferAttribute(normals, i).applyMatrix3(normalMatrix).normalize();
    const { x, y, z } = point;
    const nx = Math.abs(normal.x), ny = Math.abs(normal.y), nz = Math.abs(normal.z);
    let u, v;
    if (ny >= nx && ny >= nz) { u = x; v = -z; }
    else if (nx >= nz) { u = z; v = y; }
    else { u = x; v = y; }
    uv[i * 2] = u / period[0]; uv[i * 2 + 1] = v / period[1];
  }
  geometry.setAttribute(`uv${channel}`, new THREE.BufferAttribute(uv, 2));
  geometry.userData = { ...source.userData, source_class: 'illustrative', presentationV5MetricUV: channel };
  return geometry;
}

export async function applyMaterialDetails(root, { low = false, buildingElevation = 0 } = {}) {
  if (roots.has(root)) return roots.get(root);
  root.updateMatrixWorld(true);
  const report = { version: VERSION, source_class: 'illustrative', profiles: {}, unclassified: {}, excluded: {},
    meshes: 0, refinedMeshes: 0, materials: 0, metricGeometryCount: 0, textureBytes: 0,
    skippedMixedRoles: 0, positionsChanged: false, indicesChanged: false, sourceUVsChanged: false,
    shaderDiagnostics: { replacements: 0, missing: [] } };
  const originals = [], materials = new Map(), textures = new Map(), geometries = new Map(), occupied = new Set(), pending = [];
  root.traverse(mesh => { if (mesh.isMesh) for (const channel of [1, 2, 3]) if (mesh.geometry.getAttribute(`uv${channel}`)) occupied.add(channel); });
  const channel = [1, 2, 3].find(value => !occupied.has(value));
  report.detailUVChannel = channel ?? null;
  root.traverse(mesh => {
    if (!mesh.isMesh) return;
    report.meshes++;
    const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const roles = list.map(material => classifyMaterialDetail(material, mesh.name));
    list.forEach((material, i) => {
      if (roles[i]) return;
      const key = material.name || '(unnamed)';
      const isExcluded = material.isMeshBasicMaterial || material.alphaTest > 0 || material.alphaMap || /leaf|leaves|vegetation|foliage|screen|paper|ink|^light(?:[._ ]|$)|luminaire|diffuser|display|signage/.test(key.toLowerCase());
      const bucket = isExcluded ? report.excluded : report.unclassified;
      bucket[key] = (bucket[key] || 0) + 1;
    });
    if (roles.some(Boolean)) pending.push({ mesh, list, roles });
  });
  const needed = new Set(pending.flatMap(item => item.roles.filter(role => profiles[role])));
  if(channel&&needed.size)await prewarmMaterialDetailPixels({low});
  if (channel) for (const role of needed) {
    textures.set(role, createTextures(role, channel, low));
    report.textureBytes += 2 * (low ? 256 : 512) ** 2 * 4 * 4 / 3;

  }
  for (const { mesh, list, roles } of pending) {
    const detailRoles = [...new Set(roles.filter(role => profiles[role]))];
    if (detailRoles.length > 1 || detailRoles.length && (!channel || !mesh.geometry.getAttribute('normal'))) { report.skippedMixedRoles++; continue; }
    originals.push({ mesh, material: mesh.material, geometry: mesh.geometry });
    if (detailRoles.length) {
      const key = `${mesh.geometry.uuid}/${detailRoles[0]}/${mesh.matrixWorld.elements.join('/')}`;
      if (!geometries.has(key)) geometries.set(key, metricGeometry(mesh.geometry, mesh.matrixWorld, profiles[detailRoles[0]].period, channel));
      mesh.geometry = geometries.get(key); report.metricGeometryCount++;
    }
    const changed = list.map((source, i) => {
      const role = roles[i];
      if (!role) return source;
      const key = `${source.uuid}/${role}`;
      if (!materials.has(key)) materials.set(key, refineMaterial(source, role, textures.get(role), report.shaderDiagnostics, buildingElevation));
      report.profiles[role] = (report.profiles[role] || 0) + 1;
      return materials.get(key);
    });
    mesh.material = Array.isArray(mesh.material) ? changed : changed[0];
    report.refinedMeshes++;
  }
  report.materials = materials.size;
  report.textureBytes = Math.ceil(report.textureBytes);
  report.cpuPixelCache = materialDetailPixelCacheInfo();
  root.userData.materialDetail = report;
  let disposed = false;
  const result = { report, dispose() {
    if (disposed) return;
    disposed = true;
    for (const original of originals) { original.mesh.material = original.material; original.mesh.geometry = original.geometry; }
    for (const material of materials.values()) material.dispose();
    for (const set of textures.values()) { set.detail.dispose(); set.normal.dispose(); }
    for (const geometry of geometries.values()) geometry.dispose();
    originals.length = 0; materials.clear(); textures.clear(); geometries.clear();
    delete root.userData.materialDetail; roots.delete(root);
  } };
  roots.set(root, result);
  return result;
}

import {packFixed} from './compact.js';
import * as THREE from './vendor/three/build/three.module.b20d35a0.js';

const MODEL_IDS = new Set(['full-building', 'floor-4']);
const point = (value, size) => Array.isArray(value) && value.length === size && value.every(Number.isFinite);

/** Optional, separately owned finish proposal. Never mutates a GLB or creates lights. */
export function createWorkspacePresentationV5(data) {
  const ceiling = data?.ceiling, fixtures = data?.fixtures, materials = data?.materials;
  if (data?.schema_version !== 1 || data.proposal !== true || data.source_geometry_changed !== false ||
      !Number.isFinite(data.elevation_m) || !ceiling || !(ceiling.height_m > 0 && ceiling.thickness_m > 0) ||
      !Array.isArray(ceiling.polygon_m) || ceiling.polygon_m.length !== 6 || !ceiling.polygon_m.every(p => point(p, 2)) ||
      !Array.isArray(fixtures) || fixtures.length !== 5 || !materials) throw new Error('Unsupported workspace presentation data');
  for (const fixture of fixtures) {
    if (!point(fixture.center_m, 3) || !Number.isFinite(fixture.rotation_z_rad) ||
        !Number.isFinite(fixture.diffuser_offset_z_m) ||
        !['length_m', 'width_m', 'body_depth_m', 'diffuser_length_m', 'diffuser_width_m', 'diffuser_depth_m']
          .every(key => Number.isFinite(fixture[key]) && fixture[key] > 0)) throw new Error('Invalid workspace fixture');
  }
  for (const key of ['ceiling', 'body', 'diffuser']) {
    const material = materials[key];
    if (!material || !point(material.color_linear, 3) || !Number.isFinite(material.roughness) ||
        !Number.isFinite(material.metalness)) throw new Error('Invalid workspace finish');
  }
  if (!point(materials.diffuser.emissive_linear, 3) || !Number.isFinite(materials.diffuser.emissive_intensity)) {
    throw new Error('Invalid workspace emissive finish');
  }
  const rootObject = new THREE.Group();
  rootObject.name = 'PRESENTATION V5 · proposed F4 workspace finish';
  rootObject.visible = false;
  rootObject.userData = { presentationOnly: true, proposal: true, sourceGeometryChanged: false, attribution: data.label };
  const geometries = new Set(), ownedMaterials = new Set();
  const makeMaterial = (key) => {
    const spec = materials[key];
    const material = new THREE.MeshStandardMaterial({ name: `V05 workspace proposal ${key}`,
      color: new THREE.Color().setRGB(...spec.color_linear), roughness: spec.roughness,
      metalness: spec.metalness, side: THREE.DoubleSide });
    if (key === 'diffuser') {
      material.emissive.setRGB(...spec.emissive_linear);
      material.emissiveIntensity = spec.emissive_intensity;
    }
    ownedMaterials.add(material);
    return material;
  };
  const ceilingMaterial = makeMaterial('ceiling'), bodyMaterial = makeMaterial('body'), diffuserMaterial = makeMaterial('diffuser');
  const shape = new THREE.Shape(ceiling.polygon_m.map(([x, y]) => new THREE.Vector2(x, y)));
  const ceilingGeometry = new THREE.ExtrudeGeometry(shape, { depth: ceiling.thickness_m, bevelEnabled: false, steps: 1 });
  // Blender [x,y,z] -> Three [x,z,-y]; extrusion remains above the ceiling underside.
  ceilingGeometry.rotateX(-Math.PI / 2);
  geometries.add(ceilingGeometry);
  const ceilingMesh = new THREE.Mesh(ceilingGeometry, ceilingMaterial);
  ceilingMesh.name = 'V05 proposed F4 L ceiling';
  ceilingMesh.position.y = data.elevation_m + ceiling.height_m;
  ceilingMesh.castShadow = true; ceilingMesh.receiveShadow = true;
  ceilingMesh.userData = { presentationOnly: true, proposal: true, role: 'ceiling' };
  rootObject.add(ceilingMesh);
  const box = new THREE.BoxGeometry(1, 1, 1);
  geometries.add(box);
  for (const fixture of fixtures) {
    for (const diffuser of [false, true]) {
      const mesh = new THREE.Mesh(box, diffuser ? diffuserMaterial : bodyMaterial);
      mesh.name = `V05 proposed F4 ${fixture.id} ${diffuser ? 'diffuser' : 'body'}`;
      const [x, y, z] = fixture.center_m;
      mesh.position.set(x, z + (diffuser ? fixture.diffuser_offset_z_m : 0), -y);
      mesh.rotation.y = fixture.rotation_z_rad;
      mesh.scale.set(diffuser ? fixture.diffuser_length_m : fixture.length_m,
        diffuser ? fixture.diffuser_depth_m : fixture.body_depth_m,
        diffuser ? fixture.diffuser_width_m : fixture.width_m);
      mesh.castShadow = !diffuser; mesh.receiveShadow = !diffuser;
      mesh.userData = { presentationOnly: true, proposal: true, role: 'ceiling', fixtureId: fixture.id };
      rootObject.add(mesh);
    }
  }
  let disposed = false;
  packFixed(rootObject);
  return {
    rootObject,
    diagnostics: { version: data.version, proposal: true, label: data.label, fixtures: fixtures.length,
      dynamicLights: 0, sourceGeometryChanged: false, ownedGeometries: geometries.size, ownedMaterials: ownedMaterials.size },
    setVisibility({ modelId = null, isFloorOverview = false, isCutaway = false } = {}) {
      if (!disposed) rootObject.visible = MODEL_IDS.has(modelId) && !isFloorOverview && !isCutaway;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      rootObject.traverse(o=>{if(o.isInstancedMesh)o.dispose()});rootObject.removeFromParent(); rootObject.clear();
      for (const geometry of geometries) geometry.dispose();
      for (const material of ownedMaterials) material.dispose();
      geometries.clear(); ownedMaterials.clear();
    },
  };
}

export async function loadWorkspacePresentationV5({ dataUrl, signal } = {}) {
  const url = new URL(dataUrl, location.href);
  if (url.origin !== location.origin) throw new Error('Workspace presentation data must be same-origin');
  const response = await fetch(url, { signal, cache: 'default' });
  if (!response.ok) throw new Error(`Workspace presentation data HTTP ${response.status}`);
  const data = await response.json(); signal?.throwIfAborted();
  const layer = createWorkspacePresentationV5(data);
  if (signal?.aborted) { layer.dispose(); signal.throwIfAborted(); }
  return layer;
}

/* PRESENTATION V5: illustrative occupancy, not a lighting calculation. */
import * as THREE from './vendor/three/build/three.module.b20d35a0.js';

export const FACADE_LEVELS = Object.freeze([6.09, 10.092, 14.094, 18.096, 23.49, 28.784]);
/* Existing facade_geometry.py subdivides each run with round(length / 1.30).
   The measured, pane-weighted median of 645 authored edge modules is 1.298 m.
   This occupancy shader is illustrative; individual short returns vary. */
export const FACADE_MODULE_WIDTH = 1.298;
const installed = new WeakMap();
const looks = {
  morning:{glow:.025,transmission:.94,reflection:1.47},
  day: { glow: 0, transmission: .94, reflection: 1.41 },
  golden: { glow: .035, transmission: .94, reflection: 1.3 },
  evening: { glow: .48, transmission: .94, reflection: 1.4 },
};

export function guardedShaderReplace(source, marker, replacement, diagnostics, label) {
  if (!source.includes(marker)) {
    const message = `${label}: shader marker missing: ${marker}`;
    if (!diagnostics.missing.includes(message)) diagnostics.missing.push(message);
    console.warn('[presentation-v5]', message);
    return source;
  }
  diagnostics.replacements++;
  return source.replace(marker, replacement);
}

export function installFacadeAtmosphere(material, { buildingElevation = 0, diagnostics = { replacements: 0, missing: [] } } = {}) {
  if (installed.has(material)) return material;
  const state = {
    strength: { value: 0 },
    eveningWindow: { value: 0 },
    elevation: { value: buildingElevation },
    levels: { value: new Float32Array(FACADE_LEVELS) },
    module: { value: FACADE_MODULE_WIDTH },
    look: 'day', diagnostics,
  };
  installed.set(material, state);
  material.userData.presentationV5Facade = true;
  const previousCompile = material.onBeforeCompile;
  const previousKey = material.customProgramCacheKey();
  material.onBeforeCompile = function(shader, renderer) {
    /* Retain the clear-pane transmission correction installed by the finish
       layer; occupancy is additive and must not replace that shader hook. */
    previousCompile.call(this, shader, renderer);
    shader.uniforms.v5WindowGlow = state.strength;
    shader.uniforms.v5EveningWindow = state.eveningWindow;
    shader.uniforms.v5BuildingElevation = state.elevation;
    shader.uniforms.v5FloorLevels = state.levels;
    shader.uniforms.v5WindowModule = state.module;
    const inject = (source, marker, code, label) => guardedShaderReplace(source, marker, code, diagnostics, label);
    shader.vertexShader = inject(shader.vertexShader, '#include <common>', `#include <common>
varying vec3 pane09;
varying vec3 v5FacadePosition;
varying vec3 v5FacadeNormal;
attribute float batch09;`, 'facade vertex declarations');
    shader.vertexShader = inject(shader.vertexShader, '#include <worldpos_vertex>', `#include <worldpos_vertex>
v5FacadePosition = worldPosition.xyz;
pane09 = vec3(uv, batch09);
v5FacadeNormal = inverseTransformDirection(transformedNormal, viewMatrix);`, 'facade world position');
    shader.fragmentShader = inject(shader.fragmentShader, '#include <common>', `#include <common>
varying vec3 pane09;
varying vec3 v5FacadePosition;
varying vec3 v5FacadeNormal;
uniform float v5WindowGlow;
uniform float v5EveningWindow;
uniform float v5BuildingElevation;
uniform float v5FloorLevels[6];
uniform float v5WindowModule;
float v5WindowHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }`, 'facade fragment declarations');
    shader.fragmentShader = inject(shader.fragmentShader, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
float v5Y = v5FacadePosition.y + v5BuildingElevation;
float v5Level = -1.0;
float v5Bottom = 0.0;
float v5Top = v5FloorLevels[0];
for (int v5I = 0; v5I < 6; v5I++) {
  if (v5Y >= v5FloorLevels[v5I]) {
    v5Level = float(v5I);
    v5Bottom = v5FloorLevels[v5I];
    v5Top = v5I < 5 ? v5FloorLevels[v5I + 1] : v5FloorLevels[5] + 3.0;
  }
}
/* Pick the facade's horizontal tangent, not a diagonal sum of X and Z. */
float v5Run = abs(v5FacadeNormal.x) > abs(v5FacadeNormal.z) ? v5FacadePosition.z : v5FacadePosition.x;
float v5Cell = floor(v5Run / v5WindowModule);
float v5Seed = v5WindowHash(vec2(v5Cell + 19.0, v5Level * 3.7 + 11.0));
float v5On = step(.40, v5Seed);
float v5Height = clamp((v5Y - v5Bottom) / max(.1, v5Top - v5Bottom), 0.0, 1.0);
/* Keep the pane dark enough to retain transmitted depth and sky reflection.
   Light is concentrated near the ceiling, not painted across the glass. */
float v5CeilingLine = smoothstep(.78, .795, v5Height) * (1.0 - smoothstep(.825, .85, v5Height));
float v5Ceiling = .07 + .10 * smoothstep(.15, .76, v5Height) + .95 * v5CeilingLine;
/* Candidate: broad, subdued room light for evening only. Soft module insets
   break adjacent cells; retained per-cell intensity and hue avoid flat blocks. */
float v5CellX = fract(v5Run / v5WindowModule);
float v5WindowInset = smoothstep(.06, .14, v5CellX) * (1.0 - smoothstep(.86, .94, v5CellX));
float v5WindowHeight = smoothstep(.20, .30, v5Height) * (1.0 - smoothstep(.84, .93, v5Height));
float v5WindowWash = (.22 + .10 * smoothstep(.28, .80, v5Height)) * v5WindowHeight * v5WindowInset;
float v5WindowLight = mix(v5Ceiling, v5WindowWash, v5EveningWindow);
/* Module-scale differences avoid broad, uniformly lit rectangles. */
vec2 gap09 = min(pane09.xy, vec2(1.)-pane09.xy);
float border09 = min(gap09.x, gap09.y*2.74);
float feather09 = clamp(fwidth(border09)*.55,.002,.08);
float frit09 = 1. - smoothstep(.031-feather09,.036+feather09,border09);
vec3 lot09 = mix(vec3(.806,.855,.886),vec3(1.094,1.083,1.066),pane09.z);
diffuseColor.rgb *= lot09 * (1.0 - frit09*.65);
normal = normalize(normal + vec3((pane09.x-.5)*.019,(pane09.y-.5)*.008,0.)*(pane09.z-.35));
float v5Intensity = .24 + .76 * v5WindowHash(vec2(v5Cell * 2.3 + 7.0, v5Level + 23.0));
vec3 v5Warm = mix(vec3(1.0, .53, .24), vec3(1.0, .77, .48), v5Seed);
float v5Facing = abs(dot(normalize(v5FacadeNormal), normalize(cameraPosition - v5FacadePosition)));
float v5InteriorVisibility = .25 + .75 * v5Facing;
float v5Office = step(v5FloorLevels[0], v5Y) * (1.0 - step(v5FloorLevels[5], v5Y));
totalEmissiveRadiance += v5Warm * v5WindowGlow * v5On * v5Intensity * v5WindowLight * v5Office * v5InteriorVisibility;
/* The ground-floor entrance lobby remains occupied whenever evening is on. */
float v5Lobby = smoothstep(.08, .35, v5Y) * (1.0 - smoothstep(v5FloorLevels[0] - .30, v5FloorLevels[0], v5Y));
totalEmissiveRadiance += vec3(1.0, .72, .42) * v5WindowGlow * .75 * v5Lobby * v5WindowLight * (.48 + .52 * v5Seed) * v5InteriorVisibility;`, 'facade occupied windows');
  };
  material.customProgramCacheKey = () => `${previousKey}|ness-ziona-studio-09-bilinear-r186`;
  material.needsUpdate = true;
  return material;
}

export function createFacadeAtmosphere(root, { buildingElevation = 0 } = {}) {
  const materials = new Set();
  let meshCount = 0;
  root.traverse(mesh => {
    if (!mesh.isMesh) return;
    for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      if (installed.has(material)) { materials.add(material); meshCount++; }
    }
  });
  let look = 'day', active = true;
  const report = () => ({ look, enabled: active, materials: materials.size, facadeMeshes: meshCount,
    floorLevels: [...FACADE_LEVELS], buildingElevation, moduleWidth: FACADE_MODULE_WIDTH,
    expectedOfficeOccupancy: .60, groundLobbyAlwaysOn: true, source_class: 'illustrative' });
  return {
    setLook(value = 'day', enabled = true) {
      look = value === 'daylight' ? 'day' : value === 'twilight' ? 'evening' : value;
      if (!looks[look]) look = 'day';
      active = enabled;
      const profile = looks[enabled ? look : 'day'];
      for (const material of materials) {
        const state = installed.get(material);
        state.strength.value = profile.glow;
        state.eveningWindow.value = enabled && look === 'evening' ? 1 : 0;
        state.elevation.value = buildingElevation;
        state.look = look;
        material.transmission = profile.transmission;
        material.envMapIntensity = profile.reflection;
      }
      return report();
    },
    report,
    dispose() { materials.clear(); },
  };
}

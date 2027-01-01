import * as THREE from './vendor/three/build/three.module.b20d35a0.js';
import { groundContact } from './shade09.js';
import { OrbitControls } from './vendor/three/examples/jsm/controls/OrbitControls.9a25881e.js';
import { GLTFLoader } from './vendor/three/examples/jsm/loaders/GLTFLoader.5628c297.js';
import { MeshoptDecoder } from './vendor/three/examples/jsm/libs/meshopt_decoder.module.d428e73a.js';
import { createModelCache } from './model-cache.8628b210.js';
import { createLighting } from './lighting.d0ed1640.js';
import { createVisualPipeline } from './visual-pipeline.3117fdb9.js';
import { applyMaterialDetails, prewarmMaterialDetailPixels } from './material-detail.0f2cbcd3.js';
import { createFacadeAtmosphere } from './facade-atmosphere.13e89a9b.js';
import { loadContextV5 } from './context-v5.a4031bdf.js?v=1201';
import { loadPresentationV5 } from './presentation-v5.326e338a.js';
import { loadWorkspacePresentationV5 } from './workspace-presentation-v5.0e66f30b.js';
import { createSectionLabels } from './section-labels.2235b879.js';
import { correctBoardroomCeiling } from './ceiling-correction-v06.db8b886c.js';
import { createInteriorV06 } from './interior-v06.2c12b912.js';
import { interiorLayout } from './interior-layout-v06.6b4ed1a2.js';
import { createServicesV061 } from './services-v061.d42afe55.js';
import { correctServiceOpenings } from './service-openings-v061.e15d9558.js';
import { serviceLayout } from './services-layout-v061.2876a74c.js';

const $ = (id) => document.getElementById(id);
const ui = Object.fromEntries([...document.querySelectorAll('[id]')].map((el) => [el.id, el]));
const sectionLabels = createSectionLabels({ container: ui.viewport });
let interiorV06, servicesV061;
for (const level of interiorLayout.levels) {
  if (['floor-1','floor-2'].includes(level.id)) sectionLabels.setZones(level.id,[
    ...level.zones.map((zone,i)=>({id:`proposal-${i}`,text:zone.label,point:zone.point,basis:'proposal'})),
    {id:'lifts',text:'מבואת מעליות',point:[22,.22,14.2],basis:'plan'},
    {id:'stairs',text:'מדרגות',point:[13.3,.22,10.3],basis:'plan'}]);
}
for (const level of serviceLayout.levels) {
  const zones=level.zones||[];
  sectionLabels.setZones(level.id+':services',zones);
  sectionLabels.prependZones(level.id,zones.slice(1));
  sectionLabels.setZones(level.id+':lifts',zones.slice(0,1));
}
import { fetchModel, takeCanvas } from './boot.296db03e.js?v=1201';
import { activeShot, requestedShot, registerShot, fitFilm, photoBridge } from './camera09.js';
import { studioTools } from './studio.js?v=1201';
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const lowQuality = matchMedia('(pointer:coarse)').matches || (navigator.deviceMemory && navigator.deviceMemory <= 4);
const wallExposureRoles = new Set(['wall', 'glass', 'door']);
const roofExposureRoles = new Set(['roof', 'ceiling']);
const statusLabels = {
  sourced: 'מבוסס תוכניות', verified: 'מקור נבדק', confirmed: 'מקור נבדק',
  derived: 'נגזר ממקור', illustrative: 'הצעה להמחשה', mixed: 'תכנון עם הצעת גמר',
  'ai-illustrative': 'המחשת AI · התאמה למודל לא אומתה',
  unverified: 'מקור טרם אומת', reference: 'ייחוס חזותי',
};
const state = {
  project: null, view: null, model: null, gltf: null, selectedId: null,
  sequence: 0, abort: null, manifestAbort: null, phase: 'initializing', tab: 'model',
  light: 'day', roofOpen: false, wallsOpen: false, sourceOpen: false, sourceChoice: null,
  roleCounts: { roof: 0, wall: 0 }, meshes: [], modelLights: [], currentSourceIds: [],
  rendererError: null, bounds: null, disposedLoads: 0, topView: false, sourceSequence: 0,
  cameraPresetId: null, cameraInteracted: false, cameraFit: 'authored', sourceZoom: 1,
  contextLost: false, contextLossCount: 0, modelLease: null, shift: 0, cameraLevel: false, framing: null,
  urbanContext: null, urbanContextPhase: 'idle', urbanContextAbort: null, contextCompiling: false,
  presentationLayer: null, presentationPhase: 'idle', presentationError: null,
  workspacePresentationLayer: null, workspacePresentationPhase: 'idle', workspacePresentationError: null,
};
let renderer, scene, perspective, orthographic, camera, controls, lighting, pipeline;
let resizeObserver, renderFrame = 0, lastRenderedAt = 0, orthoSpan = 20, authoredFov = 43;
let compileTail = Promise.resolve();
const modelCache = createModelCache({ capacity: lowQuality ? 1 : 2, dispose: (gltf) => { disposeGLTF(gltf); state.disposedLoads++; } });

function setText(id, text) { ui[id].textContent = text ?? ''; }
function setPressed(id, value) { ui[id].setAttribute('aria-pressed', String(value)); }
function validVector(value) { return Array.isArray(value) && value.length === 3 && value.every(Number.isFinite); }
function localUrl(value) {
  if (typeof value !== 'string' || !value.trim()) throw new Error('Asset URL is missing.');
  const url = new URL(value, document.baseURI);
  if (!['http:', 'https:'].includes(url.protocol) || url.origin !== location.origin) {
    throw new Error('Only same-origin local project assets are supported.');
  }
  return url.href;
}
function element(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text != null) el.textContent = text;
  return el;
}
function setStatus(el, value, label) {
  const key = statusLabels[value] ? value : 'unverified';
  el.dataset.class = key;
  el.textContent = label || statusLabels[key];
  el.hidden = false;
}
function currentModel(view = state.view) {
  return state.project?.models.find((model) => model.id === view?.modelId) || null;
}
function sourcesFor(view, model) {
  const ids = [...new Set([...(view?.sourceIds || []), ...(model?.sourceIds || [])])];
  return ids.map((id) => state.project.sources.find((s) => s.id === id)).filter(Boolean);
}
function usableSource(source) {
  if (source.availability !== 'ready') return false;
  if (source.type === 'summary') return typeof source.label === 'string';
  try { localUrl(source.previewUrl || source.url); return true; } catch { return false; }
}
function availability(view) {
  const model = currentModel(view);
  if (model?.availability === 'ready' && model.url) return 'ready';
  return sourcesFor(view, model).some(usableSource) ? 'source-only' : 'pending';
}
function phase(value) {
  state.phase = value;
  ui.app.dataset.state = value;
}
function stage(title, detail, code, retry = false) {
  setText('stage-message-title', title);
  setText('stage-message-detail', detail);
  setText('stage-message-code', code);
  ui['stage-message'].hidden = false;
  ui['retry-button'].hidden = !retry;
  ui['scene-caption'].hidden = true;
}

function validateProject(data) {
  if (!data || typeof data !== 'object') throw new Error('Invalid project document.');
  for (const key of ['views', 'models', 'sources', 'gallery']) {
    if (!Array.isArray(data[key])) throw new Error(`project.${key} must be an array.`);
    const ids = new Set();
    for (const item of data[key]) {
      if (!item || typeof item.id !== 'string' || ids.has(item.id)) throw new Error(`Invalid or duplicate id in ${key}.`);
      ids.add(item.id);
    }
  }
  data.metadata ||= {};
  data.limitations = Array.isArray(data.limitations) ? data.limitations : [];
  return data;
}

async function loadProject() {
  state.manifestAbort?.abort();
  const controller = new AbortController();
  state.manifestAbort = controller;
  phase('loading');
  stage('טוען את הפרויקט', 'מכינים את המודל לצפייה', 'תכנון המבנה');
  const timeout = setTimeout(() => controller.abort(), 20000);
  try {
    if (location.protocol === 'file:') throw new Error('FILE_PROTOCOL');
    const response = window.__nz08Manifest ? await window.__nz08Manifest : await fetch('./project.json?v=1201', { signal: controller.signal, cache: 'no-cache' });
    window.__nz08Manifest=null;
    if (!response.ok) throw new Error(response.status === 404 ? 'MANIFEST_MISSING' : `HTTP ${response.status}`);
    state.project = validateProject(await response.json());
    if(new URLSearchParams(location.search).get('tab')!=='gallery')void prewarmMaterialDetailPixels({low:lowQuality}).catch(()=>{});
    applyProjectMetadata();
    buildNavigation();
    buildGallery();
    const selected=requestedShot();registerShot(state,selected);
    const requested = selected?.view||new URLSearchParams(location.search).get('view');
    const views = state.project.views.filter((view) => view.hidden !== true);
    const initial = views.find((view) => view.id === requested)
      || views.find((view) => availability(view) === 'ready')
      || views.find((view) => availability(view) === 'source-only') || views[0];
    if (initial) await selectView(initial.id, 'replace', selected?.id||(requested===initial.id?new URLSearchParams(location.search).get('camera'):null));
    else {
      phase('pending');
      stage('טרם נבנה', 'טרם נוספו מבטים למודל.', 'תכנון המבנה');
      setText('ready-count', '0 זמינים');
    }
  } catch (error) {
    if (controller !== state.manifestAbort) return;
    phase('error');
    const missing = error.message === 'MANIFEST_MISSING';
    if (error.message === 'FILE_PROTOCOL') {
      stage('יש לפתוח דרך הכתובת המקומית', 'קובצי תלת־ממד נטענים דרך שרת מקומי של הפרויקט. פתיחה ישירה של הקובץ אינה נתמכת.', 'פתיחת הפרויקט', false);
    } else {
      stage(missing ? 'טרם נבנה' : 'הפרויקט לא נטען', missing ? 'נתוני הפרויקט עדיין לא צורפו לתצוגה. אין כאן מודל זמין בשלב זה.' : 'לא ניתן לקרוא את נתוני הפרויקט. אפשר לנסות שוב; קובצי המקור לא השתנו.', 'תכנון המבנה', true);
    }
    setText('model-status-note', missing ? 'ממתין לחבילת הפרויקט.' : 'הטעינה לא הושלמה.');
    console.warn('[viewer] Project unavailable:', error.message);
  } finally { clearTimeout(timeout); }
}

function applyProjectMetadata() {
  const meta = state.project.metadata;
  setText('project-title', meta.title || 'נס ציונה — משרדים');
  document.title = `${meta.title || 'נס ציונה — משרדים'} · משרדים`;
  setText('project-phase', meta.phase || 'תכנון המבנה');
  setText('project-version', meta.version ? `גרסה ${meta.version}` : '');
  setText('project-description', meta.description || 'הכניסה, המעטפת וחללי הפנים — באותו מרחב, עם המקור לידם.');
  setText('project-status', meta.statusLabel || 'הפקה מקומית');
  ui['limitations-list'].replaceChildren(...state.project.limitations.map((item) => element('li', '', typeof item === 'string' ? item : item.text || '')));
}

function buildNavigation() {
  const views = state.project.views.filter((view) => view.hidden !== true);
  const ready = views.filter((view) => availability(view) === 'ready').length;
  setText('ready-count', `${ready} מתוך ${views.length}`);
  const groups = new Map();
  const groupNames = { building: 'הבניין והסביבה', floors: 'קומות המשרדים', interiors: 'חללי פנים', basements: 'מרתפים וחניה', roofs: 'גגות' };
  const groupFor = (view) => view.group || (/^(entrance|lobby|office-4|meeting-4|interior-|service-|wc-)/.test(view.id) ? 'interiors' : /^basement-/.test(view.id) ? 'basements' : /roof/.test(view.id) ? 'roofs' : /^floor-/.test(view.id) ? 'floors' : 'building');
  views.forEach((view, index) => {
    const status = availability(view);
    const button = element('button', 'view-choice');
    button.dataset.viewId = view.id;
    button.setAttribute('aria-current', String(view.id === state.selectedId));
    button.disabled = status === 'pending';
    const floor = /^floor-(\d+)$/.exec(view.id);
    const basement = /^basement-(\d+)$/.exec(view.id);
    const number = element('span', 'view-number', floor ? floor[1] : basement ? `−${basement[1]}` : view.id === 'ground' ? '0' : '');
    const content = element('span');
    content.append(element('strong', '', view.label || view.id));
    content.append(element('small', '', status === 'ready' ? (view.subtitle || 'המודל זמין לבדיקה') : status === 'source-only' ? 'מקור זמין · המודל טרם נבנה' : 'טרם נבנה'));
    button.append(number, content);
    button.addEventListener('click', () => {
      setMapOpen(false);
      switchTab('model');
      selectView(view.id, 'push');
      ui['nav-toggle'].focus();
    });
    const key = groupFor(view);
    if (!groups.has(key)) {
      const section = element('section', 'nav-group');
      section.setAttribute('aria-label', groupNames[key] || key);
      section.append(element('h3', 'nav-group-label', groupNames[key] || key));
      const items = element('div', 'nav-group-items');
      section.append(items);
      groups.set(key, { section, items });
    }
    groups.get(key).items.append(button);
  });
  ui['view-nav'].replaceChildren(...[...groups.values()].map((group) => group.section));
  if (!views.length) ui['view-nav'].append(element('p', 'nav-empty', 'עדיין אין אזורים זמינים להצגה.'));
}

function updateViewHeading(view, model) {
  setText('view-title', view.label || view.id);
  setText('view-kicker', view.kicker || 'ביקורת אדריכלית');
  setText('view-purpose', view.purpose || '');
  setStatus(ui['source-status'], model?.sourceStatus || view.sourceStatus || 'unverified', model?.sourceStatusLabel || view.sourceStatusLabel);
  const elevation = view.buildingElevation ?? model?.buildingElevation;
  ui.elevation.hidden = !Number.isFinite(elevation);
  if (Number.isFinite(elevation)) {
    const number = `${elevation > 0 ? '+' : ''}${elevation.toFixed(3)}`;
    ui.elevation.replaceChildren(document.createTextNode('מפלס '), element('bdi', '', number), document.createTextNode(' מ׳'));
  }
  // Preserve the user's map choice across views; initial HTML opens it by default.
}

async function selectView(id, historyMode = 'none', requestedCamera = null) {
  const view = state.project?.views.find((entry) => entry.id === id && entry.hidden !== true);
  if (!view) return;
  studio.beforeView(id);
  const token = ++state.sequence;
  state.abort?.abort();
  state.abort = null;
  state.view = view;
  state.selectedId = id;
  state.roofOpen = false;
  state.wallsOpen = false;
  state.topView = false;
  state.cameraPresetId = cameraPresetsFor(view).find(p=>p.id===requestedCamera)?.id || view.defaultCameraPreset || view.cameraPresets?.[0]?.id || null;
  state.cameraInteracted = false;
  const shot=activeShot(state);
  if(shot){state.returnTo=shot.shot;state.light=shot.look}
  photo.clear();photo.sync();
  const model = currentModel(view);
  updateViewHeading(view, model);
  buildNavigation();
  populateSources(sourcesFor(view, model));
  buildCameraPresets();
  if (historyMode !== 'none') {
    const url = new URL(location.href);
    url.searchParams.set('view', id);
    if(shot)url.searchParams.set('shot',shot.shot);else url.searchParams.delete('shot');
    if(requestedCamera&&state.cameraPresetId===requestedCamera)url.searchParams.set('camera',requestedCamera);else url.searchParams.delete('camera');
    const method = historyMode === 'push' && url.href !== location.href ? 'pushState' : 'replaceState';
    history[method]({ view: id }, '', url);
  }
  if (model?.id === state.model?.id && state.gltf && model.availability === 'ready') {
    applyVisibility();
    applyCamera(view);
    showReady(model);
    return;
  }
  releaseModel();
  if (!model || model.availability !== 'ready' || !model.url) {
    phase(availability(view));
    stage('טרם נבנה', availability(view) === 'source-only' ? 'מקור התכנון זמין בצד. המודל של האזור עדיין לא נבנה, ולכן אינו מוצג.' : 'המודל של האזור עדיין לא נבנה. התצוגה תתעדכן לאחר השלמת ההפקה.', 'אזור בהכנה');
    setText('model-status-note', 'טרם נבנה · אין גאומטריית המחשה זמנית.');
    return;
  }
  if (!ensureRenderer()) {
    phase('error');
    stage('תצוגת התלת־ממד אינה זמינה', 'הדפדפן לא הצליח להפעיל תצוגת תלת־ממד. אפשר להמשיך לעיין במקורות ובתמונות.', 'תצוגה מקומית', true);
    setText('model-status-note', 'המודל לא הוצג: מנוע התלת־ממד אינו זמין.');
    return;
  }
  phase('loading');
  ui.app.dataset.step='2';
  stage('טוען את המרחב', view.label || 'מודל הפיילוט', 'מקור ותכנון');
  setText('model-status-note', 'טוען את המודל הנבחר…');
  const controller = new AbortController();
  state.abort = controller;
  const timeout = setTimeout(() => controller.abort(), 90000);
  let parsed, lease;
  try {
    const url = localUrl(model.url);
    // This exterior, the ground survey and both finish layers are owned by
    // the same scene. Build them in parallel, then compile their shaders once.
    const surroundings = model.id === 'full-building' ? ensureUrbanContext(true) : null;
    lease = await modelCache.acquire(url, async ({ signal }) => {
      let manager = new THREE.LoadingManager();
      // Generate identical immutable finish pixels while bytes are in flight.
      // Each model still owns its own GPU textures and disposal lifecycle.
      void prewarmMaterialDetailPixels({ low: lowQuality }).catch(error => console.warn('[presentation-v5] Pixel prewarm:', error.message));

      manager.setURLModifier((resource) => {
        if (resource.startsWith('blob:') || resource.startsWith('data:')) return resource;
        return localUrl(resource);
      });
      const gltf=await fetchModel(url,signal,buffer=>{
        if(token===state.sequence){
          ui.app.dataset.step='3';setText('stage-message-code','מודל · חומרים ופרטים')
        }
        return new GLTFLoader(manager).setMeshoptDecoder(MeshoptDecoder).parseAsync(buffer,new URL('.',url).href)
      });
      try {
        gltf.presentation = {};
        await studio.seam(gltf.scene,model.id);
        await studio.slab(gltf.scene,model.id);
        gltf.presentation.serviceOpenings = correctServiceOpenings(gltf.scene, model);
        gltf.presentation.ceilingCorrection = correctBoardroomCeiling(gltf.scene, model);
        gltf.presentation.detail = await applyMaterialDetails(gltf.scene, { low: lowQuality, buildingElevation: model.buildingElevation || 0 });
        gltf.presentation.contact09 = await groundContact(gltf.scene,model.id);
        gltf.presentation.atmosphere = createFacadeAtmosphere(gltf.scene, { buildingElevation: model.buildingElevation || 0 });
        return gltf;
      } catch (error) { disposeGLTF(gltf); throw error; }
    }, { signal: controller.signal });
    parsed = lease.value;
    if (token !== state.sequence) {
      lease.release();
      return;
    }
    const bounds = new THREE.Box3().setFromObject(parsed.scene);
    if (bounds.isEmpty() || ![...bounds.min.toArray(), ...bounds.max.toArray()].every(Number.isFinite)) throw new Error('Model has no finite visible geometry.');
    state.gltf = parsed;
    state.modelLease = lease;
    state.model = model;
    state.bounds = bounds;
    ui.app.dataset.step='4';
    setText('stage-message-code','תאורה ומצלמה');
    scene.add(parsed.scene);
    prepareModel(parsed.scene);
    applyVisibility();
    applyCamera(view);
    await Promise.all([lighting.ready,surroundings]);
    if (token !== state.sequence) return;
    await compileScene();
    if (token !== state.sequence) return;
    // Compile and draw into the actual presentation target before announcing
    // readiness; shader compilation used to stall the first visible frame.
    drawScene();
    showReady(model);
  } catch (error) {
    if (lease && state.modelLease !== lease) lease.release();
    if (token !== state.sequence) return;
    releaseModel();
    phase('error');
    stage('המודל לא נטען', 'הקובץ הנבחר לא נטען בהצלחה. המקורות עדיין זמינים, ואפשר לנסות שוב.', 'טעינה לא הושלמה', true);
    setText('model-status-note', 'הטעינה נכשלה · לא מוצג מודל חלופי.');
    console.warn('[viewer] Model unavailable:', model.id, error.message);
  } finally { clearTimeout(timeout); }
}

function ensureRenderer() {
  if (renderer) return true;
  try {
    const gpu=takeCanvas();
    if(!gpu)throw Error('WebGL 2 unavailable');
    renderer = new THREE.WebGLRenderer({ ...gpu,antialias: true, alpha: false, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, lowQuality ? 1.25 : 1.6));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    // The building and lights are static. Camera motion does not require
    // rendering thousands of shadow casters again on every orbit frame.
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    renderer.domElement.setAttribute('aria-hidden', 'true');
    ui.viewport.prepend(renderer.domElement);
    scene = new THREE.Scene();
    interiorV06=createInteriorV06();scene.add(interiorV06.rootObject);
    servicesV061=createServicesV061();scene.add(servicesV061.rootObject);
    perspective = new THREE.PerspectiveCamera(43, 1, 0.02, 1000);
    orthographic = new THREE.OrthographicCamera(-10, 10, 10, -10, 0.02, 1000);
    camera = perspective;
    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !reducedMotion;
    controls.dampingFactor = 0.12;
    controls.screenSpacePanning = true;
    controls.maxPolarAngle = Math.PI * 0.94;
    controls.minDistance = 0.15;
    controls.addEventListener('change', requestRender);
    controls.listenToKeyEvents(ui.viewport);
    lighting = createLighting(renderer, scene, { low: lowQuality, onReady: requestRender });
    pipeline = createVisualPipeline(renderer, scene, camera, { low: lowQuality, onFallback: requestRender });
    studio.initialize();
    resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(ui.viewport);
    renderer.domElement.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      state.contextLost = true;
      state.contextLossCount++;
      state.urbanContextAbort?.abort();
      phase('error');
      stage('התצוגה נעצרה', 'הדפדפן הפסיק את עיבוד התלת־ממד. אפשר לנסות לטעון שוב את האזור.', 'תצוגה מקומית', true);
    });
    renderer.domElement.addEventListener('webglcontextrestored', () => {
      // Generated PMREM/render-target pixels are lost with the context.
      // Reload rebuilds them and preserves the selected view in the URL.
      location.reload();
    });
    applyLighting();
    resize();
    return true;
  } catch (error) {
    state.rendererError = error.message;
    renderer?.dispose();
    renderer?.domElement.remove();
    renderer = null;
    console.warn('[viewer] WebGL unavailable:', error.message);
    return false;
  }
}

function objectRole(node, root) {
  let current = node;
  while (current) {
    const explicit = current.userData?.role;
    if (typeof explicit === 'string') return explicit.toLowerCase();
    const name = current.name || '';
    const match = /^(ROOF|CEILING|WALL|DOOR|FLOOR|GLASS|FURNITURE|FIXTURE|CONTEXT)__/i.exec(name);
    if (match) return match[1].toLowerCase();
    if (current === root) break;
    current = current.parent;
  }
  return '';
}
function prepareModel(root) {
  state.meshes = [];
  state.modelLights = [];
  state.roleCounts = { roof: 0, wall: 0 };
  root.traverse((node) => {
    if (node.isLight) {
      node.userData.v05BaseIntensity ??= node.intensity;
      state.modelLights.push({ node, intensity: node.userData.v05BaseIntensity });
    }
    if (!node.isMesh) return;
    const role = objectRole(node, root);
    node.userData.v05BaseVisible ??= node.visible;
    state.meshes.push({ node, role, visible: node.userData.v05BaseVisible });
    if (roofExposureRoles.has(role)) state.roleCounts.roof++;
    if (wallExposureRoles.has(role)) state.roleCounts.wall++;
    const materials = Array.isArray(node.material) ? node.material : [node.material];
    const clearPane = materials.every(material => material?.transmission > .1);
    node.castShadow = role !== 'glass' && !clearPane;
    node.receiveShadow = !clearPane;
  });
}
function applyVisibility() {
  interiorV06?.setModel(state.model?.id,state.model?.buildingElevation||0);
  servicesV061?.setModel(state.model?.id,state.model?.buildingElevation||0,state.roofOpen||state.wallsOpen||state.topView);
  for (const { node, role, visible } of state.meshes) {
    const hideRoof = state.roofOpen && roofExposureRoles.has(role);
    const hideWall = state.wallsOpen && wallExposureRoles.has(role);
    node.visible = visible && !hideRoof && !hideWall && studio.isShown(node,role);
  }
  setPressed('roof-button', state.roofOpen);
  setPressed('walls-button', state.wallsOpen);
  setText('roof-button', state.roofOpen ? 'סגירת גג' : 'פתיחת גג');
  setText('walls-button', state.wallsOpen ? 'קירות מלאים' : 'חשיפת פנים');
  const labels = [];
  if (state.roofOpen) labels.push('גג / תקרה פתוחים');
  if (state.wallsOpen) labels.push('קירות מוסתרים');
  ui['exposure-note'].hidden = !labels.length;
  setText('exposure-note', `${labels.join(' · ')} · לצפייה בחלוקה הפנימית`);
  setText('visibility-status', labels.length ? labels.join(' · ') : 'קירות מלאים · מעטפת סגורה');
  syncPresentation();
  studio.sync();
  if (renderer) renderer.shadowMap.needsUpdate = true;
  requestRender();
}
function showReady(model) {
  if (state.contextLost) return;
  phase('ready');
  studio.onReady();
  const revisions=state.gltf?.scene.userData.room08?.layers||[];
  const roofA=model.id==='upper-roof'&&revisions.includes('roof8.glb');
  const exitA=model.id==='technical-roof'&&revisions.includes('roofExitA8.glb');
  const roofB=model.id==='technical-roof'&&revisions.includes('roofB8.glb');
  if(roofA)ui.elevation.replaceChildren(document.createTextNode('מפלסי גג '),element('bdi','','A +31.68 / B +31.78'),document.createTextNode(' מ׳'));
  ui['stage-message'].hidden = true;
  ui['scene-caption'].hidden = false;
  setText('model-caption',model.caption);
  setText('model-status-note', model.limitation || 'המודל נטען · הצעות גמר מסומנות בנפרד ממידע תכנוני.');
  ui['reset-button'].disabled = false;
  ui['top-button'].disabled = false;
  ui['roof-button'].disabled = !state.roleCounts.roof;
  ui['walls-button'].disabled = !state.roleCounts.wall;
  ui['fullscreen-button'].disabled = false;
  syncCameraPresets();
  ui['roof-button'].title = state.roleCounts.roof ? 'מסתיר רק גג ותקרה שסומנו במודל' : 'לא סומנו רכיבי גג או תקרה במודל';
  ui['walls-button'].title = state.roleCounts.wall ? 'מסתיר רק קירות שסומנו במודל' : 'לא סומנו קירות למצב חשיפה';
  requestRender();
  void ensureUrbanContext();
  const url=new URL(location.href),start=url.searchParams.get('start');
  if(start){
    url.searchParams.delete('start');history.replaceState(history.state,'',url);
    requestAnimationFrame(()=>{
      if(start==='levels')setMapOpen(true);
      else if(['walk','cut','explode'].includes(start)){
        if(start==='explode')ui['studio-toggle'].click();
        document.getElementById(start).click();
      }
    });
  }
}

function activeCameraSpec(view = state.view) {
  const preset = view?.cameraPresets?.find((entry) => entry.id === state.cameraPresetId);
  return preset ? { ...view, ...preset } : view;
}
function cameraPresetsFor(view) {
  return (view?.cameraPresets || []).filter((entry) => typeof entry.id === 'string' && (entry.projection === 'orthographic' || (validVector(entry.cameraPosition) && validVector(entry.target))));
}
function buildCameraPresets() {
  const presets = cameraPresetsFor(state.view);
  ui['camera-presets'].replaceChildren(...presets.map((preset) => {
    const button = element('button', 'camera-preset', preset.label || preset.id);
    button.type = 'button';
    button.dataset.cameraPreset = preset.id;
    button.setAttribute('aria-pressed', String(preset.id === state.cameraPresetId));
    button.disabled = !state.gltf;
    button.addEventListener('click', () => {
      studio.stopTour();
      state.cameraPresetId = preset.id;photo.clear();
      if(preset.shot){state.light=preset.look;state.returnTo=preset.shot}
      const url=new URL(location.href);url.searchParams.set('view',state.view.id);url.searchParams.set('camera',preset.id);
      if(preset.shot)url.searchParams.set('shot',preset.shot);else url.searchParams.delete('shot');
      history.replaceState({view:state.view.id,camera:preset.id},'',url);
      applyCamera(state.view);
      studio.reveal();
    });
    return button;
  }));
  ui['camera-presets'].hidden = !presets.length;
}
function syncCameraPresets() {
  studio.menu.sync();photo.sync();
  ui['camera-presets'].querySelectorAll('button').forEach((button) => {
    button.disabled = !state.gltf;
    button.setAttribute('aria-pressed', String(button.dataset.cameraPreset === state.cameraPresetId && !state.topView));
  });
}
function overviewFit(view) {
  if (view.fit === 'authored' || view.mode === 'interior') return false;
  if (view.fit === 'bounds' || view.fit === 'site-bounds' || view.mode === 'overview') return true;
  // Legacy close interior views keep their exact position. Whole-floor and
  // building views get a viewport-aware frame instead of an ever wider lens.
  return !['entrance', 'lobby', 'meeting-4'].includes(state.view?.id);
}
function fitPerspectiveBounds() {
  if (!state.bounds || !controls || camera !== perspective) return;
  const spec = activeCameraSpec();
  const focusBuilding = state.view?.id === 'full-building' && spec?.fit !== 'site-bounds';
  const floorOverview = state.model?.id !== 'full-building';
  const meshes = state.meshes.filter(({ node, role }) => node.visible && (!focusBuilding || role !== 'context') && (!floorOverview || !/pergola/i.test(node.name)));
  let box = state.bounds;
  if ((focusBuilding || floorOverview) && meshes.length) {
    box = new THREE.Box3();
    for (const { node } of meshes) box.expandByObject(node);
    if (box.isEmpty()) box = state.bounds;
  }
  const target = box.getCenter(new THREE.Vector3());
  const basementOverview = /^basement-[123]$/.test(state.model?.id || '') && spec?.id === 'overview';
  const basementWide = basementOverview && ui.viewport.clientWidth >= 1024;
  // Recompute the authored direction on both sides of the breakpoint. Resize
  // must not carry the desktop tilt or lens shift into the portrait preset.
  const backwards = basementOverview
    ? (basementWide ? new THREE.Vector3(.16, 1.0, 1.4) : new THREE.Vector3(...spec.cameraPosition).sub(new THREE.Vector3(...spec.target))).normalize()
    : camera.position.clone().sub(controls.target).normalize();
  if (basementOverview) { state.shift = 0; state.framing = null; camera.clearViewOffset(); }
  const right = new THREE.Vector3().crossVectors(camera.up, backwards).normalize();
  const up = new THREE.Vector3().crossVectors(backwards, right).normalize();
  const tanY = Math.tan(THREE.MathUtils.degToRad(perspective.fov / 2));
  const tanX = tanY * perspective.aspect;
  const fill = basementWide ? .93 : floorOverview ? .90 : .86;
  let distance = .1;
  // Fit actual mesh vertices. The eight corners of a global AABB invent large
  // empty upper corners above the site and make a tall building look tiny.
  const point = new THREE.Vector3();
  state.gltf?.scene.updateMatrixWorld(true);
  for (const { node } of meshes) {
    const positions = node.geometry?.getAttribute('position');
    if (!positions) continue;
    for (let i = 0; i < positions.count; i++) {
      point.fromBufferAttribute(positions, i).applyMatrix4(node.matrixWorld).sub(target);
      const depth = point.dot(backwards);
      distance = Math.max(distance, depth + Math.abs(point.dot(right)) / (tanX * fill), depth + Math.abs(point.dot(up)) / (tanY * fill));
    }
  }
  camera.position.copy(target).addScaledVector(backwards, distance);
  controls.target.copy(target);
  camera.far = Math.max(1210, distance * 12);
  camera.updateProjectionMatrix();
  controls.update();
  if (floorOverview && ui.viewport.clientWidth >= 1024) {
    camera.clearViewOffset(); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const { node } of meshes) {
      const positions = node.geometry?.getAttribute('position');
      if (!positions) continue;
      for (let i = 0; i < positions.count; i++) {
        point.fromBufferAttribute(positions, i).applyMatrix4(node.matrixWorld).project(camera);
        minX = Math.min(minX, point.x); maxX = Math.max(maxX, point.x);
        minY = Math.min(minY, point.y); maxY = Math.max(maxY, point.y);
      }
    }
    // Perspective makes the near terrace dominate the lower half. Center the
    // measured floor image between the floating title and bottom controls.
    state.shift = (-.07 - (minY + maxY) / 2) / 2;
    camera.setViewOffset(ui.viewport.clientWidth, ui.viewport.clientHeight, 0, ui.viewport.clientHeight * state.shift, ui.viewport.clientWidth, ui.viewport.clientHeight);
    camera.updateProjectionMatrix();
    state.framing = { widthFraction: (maxX - minX) / 2, heightFraction: (maxY - minY) / 2, basis: 'visible floor vertices excluding pergola' };
  }
}
function fitLevelExterior() {
  if (!state.gltf || !controls || camera !== perspective) return;
  const box = new THREE.Box3(), points = [];
  state.gltf.scene.updateMatrixWorld(true);
  for (const { node, role } of state.meshes) {
    if (!node.visible || role === 'context') continue;
    const bounds = new THREE.Box3().setFromObject(node);
    if (bounds.isEmpty()) continue;
    box.union(bounds);
    for (const x of [bounds.min.x, bounds.max.x]) for (const y of [bounds.min.y, bounds.max.y]) for (const z of [bounds.min.z, bounds.max.z]) points.push(new THREE.Vector3(x, y, z));
  }
  if (!points.length) return;
  const spec = activeCameraSpec(), focus = box.getCenter(new THREE.Vector3());
  const eye = spec.cameraPosition[1], backwards = new THREE.Vector3(...spec.cameraPosition).sub(new THREE.Vector3(...spec.target));
  backwards.y = 0; backwards.normalize();
  const width = ui.viewport.clientWidth, height = ui.viewport.clientHeight;
  const tanY = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const desktop = width >= 1024, top = desktop ? .61 : .88, bottom = desktop ? -.80 : -.88;
  // Fit the complete facade into the usable canvas while keeping the eye level.
  // Lens shift, rather than camera tilt, centers the roof above the street.
  function evaluateDistance(distance) {
    camera.position.copy(focus).addScaledVector(backwards, distance); camera.position.y = eye;
    controls.target.copy(focus); controls.target.y = eye; controls.update();
    state.shift = -(focus.y - eye) / (2 * distance * tanY);
    camera.setViewOffset(width, height, 0, height * state.shift, width, height);
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    let minY = Infinity, maxY = -Infinity, maxX = 0;
    for (const point of points) {
      const projected = point.clone().project(camera);
      minY = Math.min(minY, projected.y); maxY = Math.max(maxY, projected.y); maxX = Math.max(maxX, Math.abs(projected.x));
    }
    state.shift += ((top + bottom) / 2 - (minY + maxY) / 2) / 2;
    return Math.max(maxX / .88, (maxY - minY) / (top - bottom));
  }
  let near = Math.max(1, ...points.map(point => point.clone().sub(focus).dot(backwards) + camera.near + .1));
  let far = Math.max(near * 1.1, Math.hypot(spec.cameraPosition[0] - focus.x, spec.cameraPosition[2] - focus.z));
  while (evaluateDistance(far) > 1 && far < 2000) far *= 1.5;
  // Perspective near corners can project far beyond the frame at the starting
  // position. Binary search avoids overreacting and shrinking the building.
  for (let iteration = 0; iteration < 14; iteration++) {
    const middle = (near + far) / 2;
    if (evaluateDistance(middle) > 1) near = middle;
    else far = middle;
  }
  evaluateDistance(far * 1.015);
  camera.setViewOffset(width, height, 0, height * state.shift, width, height);
  camera.updateProjectionMatrix();
}
function applyCamera(view) {
  if (!state.bounds || !controls) return;
  studio.beforeCamera();
  const spec = activeCameraSpec(view);
  state.topView = false;
  state.shift = 0;
  state.framing = null;
  state.cameraLevel = false;
  perspective.clearViewOffset();
  state.roofOpen = /^(ground|floor-|basement-)/.test(state.model?.id || '') && (['overview','section'].includes(spec.mode) || spec.projection === 'orthographic');
  applyVisibility();
  const center = state.bounds.getCenter(new THREE.Vector3());
  const size = state.bounds.getSize(new THREE.Vector3());
  const aspect = Math.max(ui.viewport.clientWidth / Math.max(ui.viewport.clientHeight, 1), 0.3);
  const selectedFov = aspect < 1 && Number.isFinite(spec.portraitFov) ? spec.portraitFov : spec.fov;
  authoredFov = Number.isFinite(selectedFov) ? THREE.MathUtils.clamp(selectedFov, 20, 85) : 43;
  perspective.fov = authoredFov;
  perspective.aspect = aspect;
  const halfFov = THREE.MathUtils.degToRad(perspective.fov * 0.5);
  const distance = Math.max(size.length() * 0.45, size.y / (2 * Math.tan(halfFov)), Math.max(size.x, size.z) / (2 * Math.tan(halfFov) * Math.min(aspect, 1))) * 1.22;
  camera = perspective;
  camera.up.set(0, 1, 0);
  // Millimetre-thick glazing needs a useful depth range at street distance.
  // A 2 cm near plane lost centimetres of depth precision on the far facade.
  camera.near = spec.lightingProfile === 'interior' ? .04 : .5;
  camera.far = Math.max(1210, distance * 12);
  const target = validVector(spec.target) ? new THREE.Vector3(...spec.target) : center;
  camera.position.copy(validVector(spec.cameraPosition) ? new THREE.Vector3(...spec.cameraPosition) : center.clone().add(new THREE.Vector3(0.9, 0.68, 1).normalize().multiplyScalar(distance)));
  if(!spec.shot&&view.id==='lobby'&&spec.mode==='interior'&&aspect<.85) target.set(18.7,2.25,18.7);
  if (state.roofOpen && /^floor-|^ground$/.test(state.model?.id || '') && spec.mode === 'overview') {
    camera.position.copy(target).add(new THREE.Vector3(.16, .62, 1.4).multiplyScalar(40));
  }
  const exteriorEye = spec.lightingProfile === 'exterior' && (['arrival', 'west', 'north'].includes(state.cameraPresetId) || (view.id === 'entrance' && state.cameraPresetId === 'eye'));
  if (exteriorEye) {
    if (view.id === 'entrance') {
      // The authored target is the actual door recess, not the building center.
      // Keep enough stand-off to see the projecting canopy above the approach.
      camera.position.y = 1.6;
    } else {
      const eyeHeight = camera.position.y;
      const approach = camera.position.clone().sub(target); approach.y = 0;
      camera.position.copy(target).addScaledVector(approach, 1.35); camera.position.y = eyeHeight;
    }
    const horizontalDistance = Math.hypot(target.x - camera.position.x, target.z - camera.position.z);
    state.shift = -(target.y - camera.position.y) / (2 * Math.max(horizontalDistance, .1) * Math.tan(halfFov));
    target.y = camera.position.y;
    state.cameraLevel = true;
  }
  if (!exteriorEye && spec.mode === 'interior' && Number.isFinite(spec.verticalViewOffset)) {
    // The offset is authored at spec.fov. Apply the same focal-length scaling
    // on initial portrait load as resize() does after an orientation change.
    const referenceFov = Number.isFinite(spec.fov) ? THREE.MathUtils.clamp(spec.fov, 20, 85) : authoredFov;
    state.shift = THREE.MathUtils.clamp(spec.verticalViewOffset, -.4, .4)
      * Math.tan(THREE.MathUtils.degToRad(referenceFov / 2)) / Math.tan(halfFov);
    target.y = camera.position.y;
    state.cameraLevel = true;
  }
  if (camera.position.distanceTo(target) < 0.001) camera.position.add(new THREE.Vector3(0, 0, 0.15));
  const authoredDistance = camera.position.distanceTo(target);
  replaceControls(camera, target);
  state.cameraInteracted = false;
  lastRenderedAt = 0;
  state.cameraFit = exteriorEye && view.id === 'full-building' ? 'level-bounds' : overviewFit(spec) ? 'bounds' : 'authored';
  // resize() computes the vertex-tight fit once, after installing the controls.
  // An interior camera must never be pushed outside its room by a minimum
  // derived from the entire building. Preserve even a very close look target.
  controls.minDistance = Math.min(0.15, authoredDistance * 0.5);
  controls.maxDistance = Math.max(size.length() * 6, authoredDistance * 2, 100);
  controls.enableDamping = !reducedMotion;
  controls.update();
  controls.saveState();
  state.topView = false;
  setPressed('top-button', false);
  syncCameraPresets();
  applyLighting();
  resize();
  if (spec.projection === 'orthographic') topView();
}
function topView() {
  studio.beforeCamera();
  if (!state.bounds || !controls) return;
  if (state.topView) { applyCamera(state.view); return; }
  const center = state.bounds.getCenter(new THREE.Vector3());
  const size = state.bounds.getSize(new THREE.Vector3());
  const aspect = Math.max(ui.viewport.clientWidth / Math.max(ui.viewport.clientHeight, 1), 0.3);
  orthoSpan = Math.max(size.z, size.x / aspect, 1) * 1.12;
  orthographic.up.set(0, 0, -1);
  orthographic.position.copy(center).add(new THREE.Vector3(0, Math.max(size.length() * 2, 15), 0));
  orthographic.zoom = 1;
  orthographic.far = Math.max(size.length() * 8, 1000);
  camera = orthographic;
  state.shift = 0;
  state.cameraLevel = false;
  if (/^(ground|floor-|basement-)/.test(state.model?.id || '')) { state.roofOpen = true; applyVisibility(); }
  replaceControls(camera, center);
  controls.update();
  state.topView = true;
  state.cameraInteracted = false;
  setPressed('top-button', true);
  syncCameraPresets();
  applyLighting();
  resize();
}
function replaceControls(nextCamera, target) {
  // OrbitControls caches the camera's up axis at construction. Recreate on a
  // perspective/orthographic swap instead of mutating private cached fields.
  controls?.dispose();
  controls = new OrbitControls(nextCamera, renderer.domElement);
  controls.enableDamping = !reducedMotion;
  controls.dampingFactor = 0.12;
  controls.screenSpacePanning = true;
  controls.maxPolarAngle = Math.PI * 0.94;
  controls.minDistance = 0.15;
  controls.target.copy(target);
  controls.addEventListener('change', requestRender);
  controls.addEventListener('start', () => { state.cameraInteracted = true; });
  controls.listenToKeyEvents(ui.viewport);
  studio.monitor(controls);
}
function presentationMode() {
  const spec = activeCameraSpec();
  if(studio.stacked) return 'floor-overview';
  if (/^basement-/.test(state.view?.id || '')) return state.roofOpen ? 'floor-overview' : 'enclosed';
  if (spec?.lightingProfile === 'interior') return 'interior';
  if (state.model?.id !== 'full-building' && (state.topView || ['overview','section'].includes(spec?.mode))) return 'floor-overview';
  return 'exterior';
}
function urbanContextVisible() {
  return Boolean(state.gltf) && !/^basement-/.test(state.view?.id || '') && presentationMode() !== 'floor-overview';
}
function presentationContentPresent() {
  return Boolean(state.gltf) && (state.project?.presentation?.modelIds || []).includes(state.model?.id);
}
function workspacePresentationContentPresent() {
  return Boolean(state.gltf) && (state.project?.workspacePresentation?.modelIds || []).includes(state.model?.id);
}
function syncPresentation() {
  const layer = state.presentationLayer;
  if (layer) {
    layer.rootObject.position.y = -(state.model?.buildingElevation || 0);
    layer.setVisibility({ hasRoofOrFloor5Content: presentationContentPresent(),
      isFloorOverview: presentationMode() === 'floor-overview', isCutaway: state.roofOpen || state.wallsOpen });
  }
  const workspace = state.workspacePresentationLayer;
  if (workspace) {
    workspace.rootObject.position.y = -(state.model?.buildingElevation || 0);
    workspace.setVisibility({ modelId: workspacePresentationContentPresent() ? state.model.id : null,
      isFloorOverview: state.topView || presentationMode() === 'floor-overview',
      isCutaway: state.roofOpen || state.wallsOpen });
  }
}
function compileScene() {
  const current = pipeline;
  // The model and independent presentation layers share one compile queue.
  // A model switch during an asset fetch cannot start overlapping compile calls.
  const pending = compileTail.catch(() => {}).then(() => {
    if (renderer && !state.contextLost && pipeline === current) return current.compile();
  });
  compileTail = pending;
  return pending;
}
function syncUrbanContext() {
  const context = state.urbanContext;
  if (!context) return;
  context.rootObject.visible = urbanContextVisible();
  context.rootObject.position.y = -(state.model?.buildingElevation || 0);
  if(context.diagnostics?.survey09){
   for(const {node,role}of state.meshes){
    if(role==='context'&&/site pavers|site_bed|site_context_grass|site_cycleway/i.test(node.material?.name||''))node.visible=false;
   }
   lighting.setGroundElevation(-6.0-(state.model?.buildingElevation||0))
  }
  context.setLook(state.light);
  ui['context-credit'].hidden = !context.rootObject.visible;
}
async function ensureUrbanContext(startExterior = false) {
  if (!scene || state.contextLost || state.urbanContextAbort || state.contextCompiling) return;
  const spec = state.project?.context, presentationSpec = state.project?.presentation;
  const workspaceSpec = state.project?.workspacePresentation;
  const needContext = spec && (startExterior || urbanContextVisible()) && state.urbanContextPhase === 'idle';
  const needPresentation = presentationSpec && state.presentationPhase === 'idle' && (needContext || presentationContentPresent());
  const needWorkspace = workspaceSpec && state.workspacePresentationPhase === 'idle' && (startExterior || workspacePresentationContentPresent());
  if (!needContext && !needPresentation && !needWorkspace) return;
  const controller = new AbortController();
  state.urbanContextAbort = controller;
  const started = performance.now();
  const jobs = [], attached = [];
  const detachNewLayers = () => {
    for (const job of attached) {
      job.layer.dispose();
      if (state[job.slot] === job.layer) { state[job.slot] = null; state[job.phase] = 'idle'; }
    }
  };
  try {
    // Fetch independently, then attach before one shared compile. A failed
    // pergola request must not discard a successfully loaded urban context.
    if (needContext) jobs.push({ slot: 'urbanContext', phase: 'urbanContextPhase', label: 'Urban context',
      load: () => loadContextV5({ dataUrl: localUrl(spec.dataUrl), treeUrl: localUrl(spec.treeUrl),quality:state.preferredQuality,changed:()=>{renderer.shadowMap.needsUpdate=true;requestRender()},
        loader: new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), signal: controller.signal }) });
    if (needPresentation) jobs.push({ slot: 'presentationLayer', phase: 'presentationPhase', label: 'Pergola layer',
      load: () => loadPresentationV5({ dataUrl: localUrl(presentationSpec.dataUrl), signal: controller.signal }) });
    if (needWorkspace) jobs.push({ slot: 'workspacePresentationLayer', phase: 'workspacePresentationPhase', label: 'Workspace finish proposal',
      load: () => loadWorkspacePresentationV5({ dataUrl: localUrl(workspaceSpec.dataUrl), signal: controller.signal }) });
    for (const job of jobs) state[job.phase] = 'loading';
    const results = await Promise.allSettled(jobs.map(job => Promise.resolve().then(job.load)));
    for (const [index, result] of results.entries()) {
      const job = jobs[index];
      if (result.status === 'rejected') {
        state[job.phase] = controller.signal.aborted ? 'idle' : 'error';
        if (!controller.signal.aborted) {
          if (job.slot === 'presentationLayer') state.presentationError = result.reason?.message || String(result.reason);
          if (job.slot === 'workspacePresentationLayer') state.workspacePresentationError = result.reason?.message || String(result.reason);
          console.warn(`[presentation-v5] ${job.label} unavailable:`, result.reason?.message || result.reason);
        }
        continue;
      }
      if (!renderer || state.contextLost || controller.signal.aborted) { result.value.dispose(); state[job.phase] = 'idle'; continue; }
      job.layer = result.value;
      state[job.slot] = job.layer;
      scene.add(job.layer.rootObject);
      if(job.slot==='urbanContext')job.layer.setQuality?.(state.preferredQuality);
      attached.push(job);
    }
    if (!attached.length) return;
    state.contextCompiling = true;
    syncUrbanContext();
    syncPresentation();
    studio.sync();
    if (!startExterior || state.phase === 'ready') await compileScene();
    if (!renderer || state.contextLost || controller.signal.aborted) { detachNewLayers(); return; }
    renderer.shadowMap.needsUpdate = true;
    for (const job of attached) {
      state[job.phase] = 'ready';
      job.layer.diagnostics.loadMs = performance.now() - started;
    }
  } catch (error) {
    if (controller.signal.aborted) detachNewLayers();
    else { for (const job of attached) state[job.phase] = 'error'; console.warn('[presentation-v5] Layer compile unavailable:', error.message); }
  } finally {
    if (state.urbanContextAbort === controller) state.urbanContextAbort = null;
    state.contextCompiling = false;
    ui.app.dataset.siteReady = state.urbanContextPhase;
    requestRender();
    // A view may become eligible while another independent layer was loading.
    if (state.phase === 'ready' && state.workspacePresentationPhase === 'idle' && workspacePresentationContentPresent()) {
      void ensureUrbanContext();
    }
  }
}
function applyLighting() {
  for (const look of ['morning','day', 'golden', 'evening']) setPressed(`${look}-button`, state.light === look);
  if (!scene || !lighting) return;
  const mode = presentationMode();
  lighting.setMode(mode);
  lighting.setLook(state.light);
  lighting.setGroundElevation(-1.1 - (state.model?.buildingElevation || 0));
  lighting.update(camera, controls.target, state.bounds);
  pipeline?.setMode(mode);
  state.gltf?.presentation?.atmosphere?.setLook(state.light);
  syncUrbanContext();
  syncPresentation();
  studio.sync();
  for (const item of state.modelLights) {
    const eveningOnly = item.node.userData?.light_period === 'evening';
    item.node.intensity = item.intensity * (eveningOnly && state.light === 'day' ? 0 : 1);
  }
  requestRender();
  if (state.phase === 'ready') void ensureUrbanContext();
}
function resize() {
  if (!renderer || !camera) return;
  // A hidden model panel has zero layout size. Keep its existing drawing
  // buffers while the gallery is open; resize when returning to the model.
  // Reallocating the WebGL target to1x1 during the dialog transition also
  // races Chromium's compositor capture after camera/control changes.
  if (state.tab !== 'model' || ui['model-panel'].hidden) return;
  const width = Math.max(ui.viewport.clientWidth, 1);
  const height = Math.max(ui.viewport.clientHeight, 1);
  const currentSize = renderer.getSize(new THREE.Vector2());
  if (currentSize.x !== width || currentSize.y !== height) renderer.setSize(width, height, false);
  pipeline?.resize(width, height);
  const aspect = width / height;
  perspective.aspect = aspect;
  const spec = activeCameraSpec();
  const responsiveFov = aspect < 1 && Number.isFinite(spec?.portraitFov) ? spec.portraitFov : spec?.fov;
  if (Number.isFinite(responsiveFov) && responsiveFov !== authoredFov) {
    const nextFov = THREE.MathUtils.clamp(responsiveFov, 20, 85);
    state.shift *= Math.tan(THREE.MathUtils.degToRad(authoredFov / 2)) / Math.tan(THREE.MathUtils.degToRad(nextFov / 2));
    authoredFov = nextFov;
  }
  // Explicit portrait lenses retain room positions; exterior overviews move
  // backwards to fit instead of applying an extreme wide-angle lens.
  perspective.fov = authoredFov;
  const shiftX = 0; // The open map has its own reserved strip outside the canvas.
  if (state.shift || shiftX) perspective.setViewOffset(width, height, width * shiftX, height * state.shift, width, height);
  else perspective.clearViewOffset();
  perspective.updateProjectionMatrix();
  if(spec?.shot&&!state.topView&&!studio.stacked){
   state.framing=fitFilm(perspective,spec,width,height,document.fullscreenElement||ui['model-panel'].classList.contains('is-expanded'));
   state.shift=state.framing.shift;photo.place()
  }
  if(studio.stacked)studio.fitStack();
  if (state.cameraFit === 'bounds' && !state.cameraInteracted && !state.topView) fitPerspectiveBounds();
  if (state.cameraFit === 'level-bounds' && !state.cameraInteracted && !state.topView) fitLevelExterior();
  if (state.topView && state.bounds && !state.cameraInteracted) {
    const size = state.bounds.getSize(new THREE.Vector3());
    orthoSpan = Math.max(size.z, size.x / aspect, 1) * 1.12;
  }
  orthographic.left = -orthoSpan * aspect / 2;
  orthographic.right = orthoSpan * aspect / 2;
  orthographic.top = orthoSpan / 2;
  orthographic.bottom = -orthoSpan / 2;
  orthographic.updateProjectionMatrix();
  requestRender();
}
function drawScene() {
  controls?.update();
  studio.frame();
  sectionLabels.update({camera,modelId:state.model?.id+(['services','lifts'].includes(state.cameraPresetId)?':'+state.cameraPresetId:''),viewId:state.view?.id,
    roofOpen:state.roofOpen,wallsOpen:state.wallsOpen,topView:state.topView,
    sidebarOpen:ui.sidebar.classList.contains('open')});
  lighting?.update(camera, controls.target, state.bounds);
  pipeline?.setCamera(camera);
  if (pipeline) pipeline.render();
  else renderer.render(scene, camera);
}
function requestRender() {
  // Loading applies camera/light changes that emit OrbitControls events. Those
  // events must not draw the new model before its asynchronous shader compile.
  if (state.phase !== 'ready' || state.contextCompiling || renderFrame || !renderer || state.contextLost || state.tab !== 'model' || document.hidden) return;
  renderFrame = requestAnimationFrame((timestamp) => {
    renderFrame = 0;
    if (state.phase !== 'ready' || state.contextCompiling || !renderer || !scene || !camera || state.contextLost || document.hidden || state.tab !== 'model') return;
    drawScene();
    lighting?.afterReadyFrame();
    // CPU submission time excludes GPU work. Consecutive RAF timestamps
    // measure the delivered cadence while OrbitControls animates the camera.
    if (lastRenderedAt && state.cameraInteracted) pipeline?.reportFrame(timestamp - lastRenderedAt);
    lastRenderedAt = timestamp;
  });
}

function disposeGLTF(gltf) {
  gltf.presentation?.contact09?.dispose();
  gltf.presentation?.atmosphere?.dispose();
  gltf.presentation?.detail?.dispose();
  const geometries = new Set(), materials = new Set(), textures = new Set(), bitmaps = new Set(), skeletons = new Set();
  for (const root of gltf.scenes || [gltf.scene]) {
    for (const geometry of root?.userData.v061OriginalGeometries || []) geometries.add(geometry);
    root?.traverse((node) => {
      if (node.geometry) geometries.add(node.geometry);
      if (node.skeleton) skeletons.add(node.skeleton);
      const mats = Array.isArray(node.material) ? node.material : node.material ? [node.material] : [];
      for (const material of mats) {
        materials.add(material);
        for (const value of Object.values(material)) if (value?.isTexture) textures.add(value);
        if (material.uniforms) for (const uniform of Object.values(material.uniforms)) if (uniform?.value?.isTexture) textures.add(uniform.value);
      }
      if (node.isLight) node.shadow?.dispose();
    });
  }
  for (const texture of textures) {
    if (texture.image?.close) bitmaps.add(texture.image);
    texture.dispose();
  }
  for (const bitmap of bitmaps) bitmap.close();
  for (const geometry of geometries) geometry.dispose();
  for (const material of materials) material.dispose();
  for (const skeleton of skeletons) skeleton.dispose();
}
function releaseModel() {
  if (state.gltf) {
    scene?.remove(state.gltf.scene);
    state.modelLease?.release();
  }
  state.modelLease = null;
  state.gltf = null;
  state.model = null;
  state.bounds = null;
  state.meshes = [];
  state.modelLights = [];
  state.roleCounts = { roof: 0, wall: 0 };
  for (const id of ['reset-button', 'top-button', 'roof-button', 'walls-button', 'fullscreen-button']) ui[id].disabled = true;
  syncCameraPresets();
  ui['scene-caption'].hidden = true;
  state.roofOpen = false;
  state.wallsOpen = false;
  state.topView = false;
  setPressed('top-button', false);
  applyVisibility();
  renderer?.renderLists.dispose();
}

function populateSources(sources) {
  const usable = sources.filter(usableSource).sort((a,b)=>Number(b.id.startsWith('diagram-'))-Number(a.id.startsWith('diagram-')));
  state.currentSourceIds = usable.map((source) => source.id);
  ui['source-toggle'].disabled = !usable.length;
  ui['source-select'].replaceChildren(...usable.map((source) => {
    const option = element('option', '', source.label || source.id);
    option.value = source.id;
    return option;
  }));
  const selected = usable.find((s) => s.id === state.sourceChoice) || usable[0];
  if (selected) {
    ui['source-select'].value = selected.id;
    displaySource(selected.id);
  } else {
    state.sourceChoice = null;
    ui['source-preview'].replaceChildren();
    ui['source-detail'].replaceChildren();
  }
  updateSourcePanel();
}
function updateSourcePanel() {
  const open = state.sourceOpen && state.currentSourceIds.length > 0;
  ui['source-panel'].hidden = !open;
  ui.workspace.classList.toggle('source-open', open);
  ui['source-toggle'].setAttribute('aria-expanded', String(open));
  requestRender();
}
function displaySource(){}
function sourceZoom(){}
function updateSourceZoom(){}
function syncFullscreen() {
  const active = document.fullscreenElement === ui['model-panel'] || ui['model-panel'].classList.contains('is-expanded');
  setText('fullscreen-button', active ? 'יציאה ממסך מלא' : 'מסך מלא');
  setPressed('fullscreen-button', active);
  ui['fullscreen-button'].title = active ? 'יציאה עם Escape' : 'הרחבת המודל והפקדים למסך';
  resize();
}
async function toggleFullscreen() {
  if (document.fullscreenElement) {
    await document.exitFullscreen();
  } else if (ui['model-panel'].classList.contains('is-expanded')) {
    ui['model-panel'].classList.remove('is-expanded');
    document.body.classList.remove('model-expanded');
  } else {
    try {
      if (!ui['model-panel'].requestFullscreen) throw new Error('Fullscreen is unavailable');
      await ui['model-panel'].requestFullscreen();
    } catch {
      // iOS and embedded browser fallback: same controls, same model, no tab.
      ui['model-panel'].classList.add('is-expanded');
      document.body.classList.add('model-expanded');
    }
  }
  syncFullscreen();
}

function buildGallery() {
  const items = state.project.gallery.filter((item) => {
    if (item.availability !== 'ready' || !item.url) return false;
    try { localUrl(item.url); return true; } catch { return false; }
  });
  setText('gallery-count', String(items.length));
  ui['gallery-empty'].hidden = items.length > 0;
  ui['gallery-grid'].replaceChildren(...items.map((item) => {
    const button = element('button', 'gallery-card');
    const wrap = element('span', 'image-wrap');
    const img = document.createElement('img');
    img.alt = item.label || 'תמונת הפרויקט';
    img.loading = 'lazy';
    img.decoding = 'async';
    if (Array.isArray(item.responsiveImageUrls)) {
      img.srcset = item.responsiveImageUrls.filter(entry => Number.isFinite(entry.width) && entry.width > 0).map(entry => `${localUrl(entry.url)} ${entry.width}w`).join(', ');
      img.sizes = '(max-width: 760px) 95vw, (max-width: 1200px) 45vw, 30vw';
      const small = item.responsiveImageUrls[0];
      if (small?.width && small?.height) { img.width = small.width; img.height = small.height; }
    }
    img.src = localUrl(item.thumbnailUrl || item.url);
    img.addEventListener('error', () => {
      wrap.replaceChildren(element('span', 'image-error', 'התמונה לא נטענה'));
    }, { once: true });
    wrap.append(img);
    const badge = element('span', 'status-chip');
    setStatus(badge, item.sourceClass || 'illustrative', item.statusLabel);
    button.append(wrap, element('h4', '', item.label || 'תמונת הפרויקט'), badge);
    button.addEventListener('click', () => openImage(item));
    return button;
  }));
}
function clearDialogImage() {
  ui['dialog-image'].removeAttribute('srcset');
  ui['dialog-image'].removeAttribute('src');
}
function closeImage() {
  // The native close event is queued after the dialog becomes hidden.
  clearDialogImage();
  ui['image-dialog'].close();
}
function openImage(item) {
  ui['dialog-image'].src = localUrl(item.previewUrl || item.url);
  ui['dialog-image'].alt = item.label || 'תמונת הפרויקט';
  ui['dialog-original'].href = localUrl(item.url);
  ui['dialog-original'].textContent = 'פתיחת התמונה בגודל מלא';
  if (item.width && item.height) {
    const dimensions = element('bdi', '', `${item.width} × ${item.height}`);
    dimensions.dir = 'ltr';
    ui['dialog-original'].append(' · ', dimensions);
  }
  setText('dialog-title', item.label || 'תמונת הפרויקט');
  setText('dialog-description', item.description || '');
  setStatus(ui['dialog-status'], item.sourceClass || 'illustrative', item.statusLabel);
  ui['image-dialog'].showModal();
}
function switchTab(name) {if(name!=='model')return;
  studio.menu.close();
  if(name==='gallery')studio.dismiss();
  state.tab = name;
  if (name==='gallery') { setMapOpen(false);state.sourceOpen=false;updateSourcePanel(); }
  for (const tab of ['model', 'gallery']) {
    const selected = tab === name;
    ui[`${tab}-tab`].setAttribute('aria-selected', String(selected));
    ui[`${tab}-tab`].tabIndex = selected ? 0 : -1;
    ui[`${tab}-panel`].hidden = !selected;
  }
  if (name === 'model') { resize(); requestRender(); }
}

function setMapOpen(open) {
  if(open)studio.dismiss();
  ui.sidebar.classList.toggle('open',open);
  if(open && state.sourceOpen){state.sourceOpen=false;updateSourcePanel();}
  ui['nav-toggle'].setAttribute('aria-expanded', String(open));
  resize();
}
ui['nav-toggle'].addEventListener('click',()=>setMapOpen(!ui.sidebar.classList.contains('open')));
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&ui.sidebar.classList.contains('open')){setMapOpen(false);ui['nav-toggle'].focus();}
});
ui['labels-button'].addEventListener('click', () => {
  const enabled=ui['labels-button'].getAttribute('aria-pressed')!=='true';
  ui['labels-button'].setAttribute('aria-pressed',String(enabled));
  sectionLabels.setEnabled(enabled);requestRender();
});
ui['source-toggle'].addEventListener('click', () => { studio.dismiss();switchTab('model'); setMapOpen(false); state.sourceOpen = !state.sourceOpen; updateSourcePanel(); });
ui['source-close'].addEventListener('click', () => { state.sourceOpen = false; updateSourcePanel(); ui['source-toggle'].focus(); });
ui['source-select'].addEventListener('change', (event) => displaySource(event.target.value));
ui['source-zoom-in'].addEventListener('click', () => sourceZoom(.5));
ui['source-zoom-out'].addEventListener('click', () => sourceZoom(-.5));
ui['source-zoom-reset'].addEventListener('click', () => { state.sourceZoom = 1; updateSourceZoom(); });
ui['fullscreen-button'].addEventListener('click', toggleFullscreen);
document.addEventListener('fullscreenchange', syncFullscreen);
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && ui['model-panel'].classList.contains('is-expanded')) {
    ui['model-panel'].classList.remove('is-expanded');
    document.body.classList.remove('model-expanded');
    syncFullscreen();
    ui['fullscreen-button'].focus();
  }
});
ui['day-button'].addEventListener('click', () => { state.light = 'day'; applyLighting(); });
ui['golden-button'].addEventListener('click', () => { state.light = 'golden'; applyLighting(); });
ui['evening-button'].addEventListener('click', () => { state.light = 'evening'; applyLighting(); });
ui['roof-button'].addEventListener('click', () => { if (state.gltf) { state.roofOpen = !state.roofOpen; applyVisibility(); } });
ui['walls-button'].addEventListener('click', () => { if (state.gltf) { state.wallsOpen = !state.wallsOpen; applyVisibility(); } });
ui['reset-button'].addEventListener('click', () => { if (state.gltf) applyCamera(state.view); });
ui['top-button'].addEventListener('click', topView);
ui['retry-button'].addEventListener('click', () => {
  if (state.contextLost) { location.reload(); return; }
  if (state.view && state.project) selectView(state.view.id);
  else loadProject();
});
for (const tab of ['model', 'gallery']) {
  ui[`${tab}-tab`].addEventListener('click', () => switchTab(tab));
  ui[`${tab}-tab`].addEventListener('keydown', (event) => {
    if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
      event.preventDefault();
      const name = event.key === 'Home' ? 'model' : event.key === 'End' ? 'gallery' : tab === 'model' ? 'gallery' : 'model';
      switchTab(name);
      ui[`${name}-tab`].focus();
    }
  });
}
ui['dialog-close'].addEventListener('click', closeImage);
ui['image-dialog'].addEventListener('click', (event) => {
  if (event.target === ui['image-dialog']) {
    const box = ui['image-dialog'].getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) closeImage();
  }
});
ui['image-dialog'].addEventListener('cancel', (event) => {
  event.preventDefault();
  closeImage();
});
ui['image-dialog'].addEventListener('close', () => {
  // A queued close from an earlier image must not clear a newly opened one.
  if (!ui['image-dialog'].open) clearDialogImage();
});
window.addEventListener('popstate', () => {
  const saved=requestedShot();
  const id=saved?.view||new URLSearchParams(location.search).get('view');
  if (id && state.project){registerShot(state,saved);selectView(id,'none',saved?.id||new URLSearchParams(location.search).get('camera'))}
});
document.addEventListener('visibilitychange', requestRender);
window.addEventListener('pagehide', (event) => {
  if (event.persisted) return;
  state.sequence++;
  studio.dispose();
  sectionLabels.dispose();
  interiorV06?.dispose();
  servicesV061?.dispose();
  state.abort?.abort();
  state.manifestAbort?.abort();
  state.urbanContextAbort?.abort();
  state.urbanContext?.dispose();
  state.urbanContext = null;
  state.presentationLayer?.dispose();
  state.presentationLayer = null;
  state.workspacePresentationLayer?.dispose();
  state.workspacePresentationLayer = null;
  if (renderFrame) cancelAnimationFrame(renderFrame);
  releaseModel();
  if (renderFrame) cancelAnimationFrame(renderFrame);
  resizeObserver?.disconnect();
  controls?.dispose();
  modelCache.clear();
  pipeline?.dispose();
  lighting?.dispose();
  renderer?.dispose();
  renderer = null;
});

function modelTextureInfo() {
  const textures = new Set();
  for (const { node } of state.meshes) {
    for (const material of Array.isArray(node.material) ? node.material : [node.material]) {
      if (!material) continue;
      for (const value of Object.values(material)) if (value?.isTexture) textures.add(value);
    }
  }
  return [...textures].map((texture) => ({
    name: texture.name || '', width: texture.image?.width || 0, height: texture.image?.height || 0,
    colorSpace: texture.colorSpace, decoded: Boolean(texture.image?.width && texture.image?.height),
  }));
}
const photo=photoBridge({ui,state,applyCamera,selectView,close:()=>studio.dismiss()});
const studio = studioTools({ui,state, reducedMotion, lowQuality, selectView,applyCamera, applyVisibility,applyLighting,requestRender,
  resize, setMapOpen, switchTab, presentationMode, objectRole, sectionLabels, GLTFLoader, MeshoptDecoder,
  active:()=>({lighting,renderer,pipeline,scene,controls,camera,interiorV06,servicesV061})});
loadProject();


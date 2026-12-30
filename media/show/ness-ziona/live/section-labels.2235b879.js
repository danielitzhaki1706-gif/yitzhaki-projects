import * as THREE from './vendor/three/build/three.module.b20d35a0.js';

// Registered plan XY anchors; no room geometry is inferred from these labels.
// Sources: full-building-levels, floor4-trace, geometry (lobby registration),
// floor5-finish-v2 and basements-circulation. Presentation fit-out is identified
// separately from the source-derived circulation and service-room uses.
const row = (id, text, x, y, z = .22, basis = 'plan') => ({ id, text, point: [x, z, -y], basis });
const core = [row('lifts', 'מבואת מעליות', 22, -14.2), row('stairs', 'מדרגות', 13.3, -10.3),
  row('services', 'שירותים', 7.2, -14.4)];
const office = [row('offices', 'משרדים', 7, -4), ...core];
const zones = {
  ground: [row('lobby', 'לובי וקבלה', 17.8, -18.3), row('lounge', 'פינת המתנה', 23.7, -21.8, .3, 'proposal'),
    row('lifts', 'מבואת מעליות', 21.8, -14.3), row('refuse', 'חדר אשפה', 5.2, -12.5, -.45),
    row('loading', 'פריקה וטעינה', 6.5, -22.5, 0)],
  'floor-1': office,
  'floor-2': [...office, row('balcony', 'מרפסת', 1.3, -12.5)],
  'floor-3': [row('vacant', 'חלל פנוי', 7, -4), ...core, row('balcony', 'מרפסת', 1.3, -12.5)],
  'floor-4': [row('meeting', 'חדר ישיבות', 23.99, -1.46, .85, 'review-plan'),
    row('offices', 'משרדים', 2.5, -20, .22, 'review-plan'),
    row('cafe', 'מטבחון', 25.8, -6.9, .22, 'review-plan'), ...core,
    row('terrace', 'מרפסת', 15.9, -22)],
  'floor-5': [row('lounge', 'טרקלין', 31.9, -10.5, .3, 'review-plan'),
    row('cafe', 'קפטריה', 31.4, -15.8, .3, 'review-plan'),
    row('terrace', 'מרפסת אירוח', 27.4, -25, .2, 'review-plan'), ...office],
};
// Basement floors are sloped: retain each source room's actual local elevation.
for (const [n, nominal, lobbyZ, electricZ, parkingZ] of [
  [1, -6.792, -6.8, -5.09, -5.9], [2, -9.75, -9.8, -8.04, -8.9],
  [3, -12.75, -13.18, -11.04, -11.9],
]) {
  zones[`basement-${n}`] = [row('parking', 'חניון', 10.4, -4.4, parkingZ - nominal + .22),
    row('lifts', 'מבואת מעליות', 22, -13.9, lobbyZ - nominal + .22),
    row('electrical', 'חדר חשמל', 18.5, -10, electricZ - nominal + .22),
    row('pedestrian', 'מעבר הולכי רגל', 15, -18.1, lobbyZ - nominal + .22)];
}

/** Small, non-interactive screen labels. All anchors use isolated-floor coordinates. */
export function createSectionLabels({ container }) {
  if (!container?.appendChild) throw new TypeError('Section-label container is required');
  const document = container.ownerDocument;
  const layer = document.createElement('div');
  layer.className = 'section-label-layer';
  layer.setAttribute('aria-label', 'אזורי המפלס');
  layer.hidden = true;
  container.appendChild(layer);
  const point = new THREE.Vector3();
  let enabled = true, disposed = false, currentId = null, entries = [], visible = [];
  const intersects = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  const reset = (modelId) => {
    currentId = modelId;
    entries = (zones[modelId] || []).map((spec) => {
      const el = document.createElement('span');
      el.className = 'section-label'; el.dataset.zone = spec.id; el.dataset.basis = spec.basis;
      const dot = document.createElement('i'); dot.className = 'section-label-dot'; dot.setAttribute('aria-hidden', 'true');
      const leader = document.createElement('i'); leader.className = 'section-label-leader'; leader.setAttribute('aria-hidden', 'true');
      const text = document.createElement('span'); text.className = 'section-label-text'; text.dir = 'rtl'; text.textContent = spec.text;
      el.append(dot, leader, text);
      return { spec, el, text, leader };
    });
    layer.replaceChildren(...entries.map(item => item.el));
  };
  return {
    update({ camera, modelId, viewId, roofOpen = false, wallsOpen = false, topView = false,
      width = container.clientWidth, height = container.clientHeight, sidebarOpen = false } = {}) {
      if (disposed) return;
      if (modelId !== currentId) reset(modelId);
      visible = [];
      const active = enabled && camera && width > 0 && height > 0 && entries.length && (roofOpen || topView);
      layer.hidden = !active;
      if (!active) return;
      // This module annotates open floor views, not eye-level rooms or the full stack.
      const mobile = width < 760, limit = mobile ? 3 : 5;
      const margin = mobile ? 10 : 18, top = mobile ? 40 : 86, bottom = mobile ? 42 : 76;
      const occupied = [];
      if (sidebarOpen) {
        const sidebar = document.getElementById('sidebar');
        const base = container.getBoundingClientRect(), box = sidebar?.getBoundingClientRect();
        if (box?.width && box?.height) occupied.push({ x: box.left - base.left - 8,
          y: box.top - base.top - 8, w: box.width + 16, h: box.height + 16 });
      }
      camera.updateMatrixWorld();
      for (const entry of entries) {
        entry.el.hidden = true;
        if (visible.length >= limit) continue;
        point.set(...entry.spec.point).project(camera);
        if (point.z < -1 || point.z > 1 || Math.abs(point.x) > 1 || Math.abs(point.y) > 1) continue;
        const x = (point.x * .5 + .5) * width, y = (-point.y * .5 + .5) * height;
        if (x < margin || x > width - margin || y < top || y > height - bottom) continue;
        entry.el.hidden = false;
        entry.el.style.left = `${x}px`; entry.el.style.top = `${y}px`;
        const w = entry.text.offsetWidth || 80, h = entry.text.offsetHeight || 22;
        // Prefer a short horizontal leader; move the label, never its physical anchor.
        const candidates = [[12, -h / 2], [-12 - w, -h / 2], [-w / 2, -h - 12], [-w / 2, 12]];
        let placement = null;
        for (const [dx, dy] of candidates) {
          const box = { x: x + dx - 4, y: y + dy - 4, w: w + 8, h: h + 8 };
          if (box.x < margin || box.x + box.w > width - margin || box.y < top || box.y + box.h > height - bottom) continue;
          if (occupied.some(other => intersects(box, other))) continue;
          placement = { dx, dy, box }; break;
        }
        if (!placement) { entry.el.hidden = true; continue; }
        const { dx, dy, box } = placement;
        entry.text.style.transform = `translate(${dx}px, ${dy}px)`;
        const targetX = Math.min(Math.max(0, dx), dx + w), targetY = Math.min(Math.max(0, dy), dy + h);
        entry.leader.style.width = `${Math.hypot(targetX, targetY)}px`;
        entry.leader.style.transform = `rotate(${Math.atan2(targetY, targetX)}rad)`;
        occupied.push(box);
        visible.push({ id: entry.spec.id, text: entry.spec.text, basis: entry.spec.basis,
          anchor: [...entry.spec.point], screen: [x, y], box: { ...box } });
      }
    },
    setEnabled(value) { enabled = Boolean(value); if (!enabled) { layer.hidden = true; visible = []; } },
    // Optional proposal anchors may be supplied by the same fit-out data as its geometry.
    setZones(modelId, rows) {
      if (!Array.isArray(rows) || !rows.every(r => typeof r.id === 'string' && typeof r.text === 'string' &&
          Array.isArray(r.point) && r.point.length === 3 && r.point.every(Number.isFinite))) throw new TypeError('Invalid section zones');
      zones[modelId] = rows.map(r => ({ ...r, point: [...r.point] }));
      if (currentId === modelId) reset(modelId);
    },
    prependZones(modelId, rows) {
      this.setZones(modelId,[...rows,...(zones[modelId]||[]).filter(r=>!rows.some(n=>n.text===r.text))]);
    },
    snapshot() { return { enabled, modelId: currentId, visible: visible.map(r => ({ ...r })), count: visible.length }; },
    dispose() { if (disposed) return; disposed = true; layer.remove(); entries = []; visible = []; },
  };
}

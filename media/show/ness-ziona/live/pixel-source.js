const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const fract = v => v - Math.floor(v);
const hash = (x, y, seed) => fract(Math.sin(x * 127.1 + y * 311.7 + seed * 47.31) * 43758.5453123);
export const profiles = {
  asphalt: { period: [2.4, 2.4], rough: .88, range: .14, relief: .00085, variation: .38 },
  concrete: { period: [1.2, 1.2], rough: .78, range: .18, relief: .00024, variation: .19 },
  stone: { period: [.24, .24], rough: .57, range: .10, relief: .00005, variation: .16 },
  wood: { period: [2.4, .32], rough: .48, range: .20, relief: .00014, variation: .49 },
  fabric: { period: [.12, .12], rough: .91, range: .08, relief: .00012, variation: .20 },
  carpet: { period: [.32, .32], rough: .97, range: .04, relief: .00035, variation: .22 },
  plaster: { period: [.18, .18], rough: .86, range: .05, relief: .00002, variation: .06 },
  metal: { period: [.24, .24], rough: .34, range: .13, relief: .000006, variation: .06 },
  cladding: { period: [.6, .6], rough: .29, range: .09, relief: .000010, variation: .05 },
  ground: { period: [5, 5], rough: .98, range: .04, relief: .0014, variation: .16 },
};

export function createMaterialDetailPixels(role, size = 512) {
  const p = profiles[role];
  if (!p) throw new Error(`Unknown material profile: ${role}`);
  const height = new Float32Array(size * size), detail = new Uint8Array(size * size * 4), normal = new Uint8Array(size * size * 4);
  const seed = [...role].reduce((a, c) => a + c.charCodeAt(0), 0);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = x / size, v = y / size, f = hash(x, y, seed), f2 = hash(Math.floor(x / 3), Math.floor(y / 3), seed + 4);
    const cloud = .5 + .22 * Math.sin(u * Math.PI * 6 + Math.sin(v * Math.PI * 4)) + .15 * Math.cos(v * Math.PI * 6 - u * Math.PI * 2);
    let grain = .45 * f + .35 * f2 + .20 * cloud, albedo = .5 + (cloud - .5) * .65 + (f - .5) * .18;
    if (role === 'asphalt') { const stone = f > .89; grain = stone ? .95 : grain * .53; albedo = .5 + (cloud - .5) * .75 + (stone ? .32 : (f - .5) * .23); }
    if (role === 'concrete') { const pore = f < .012; grain = pore ? .04 : .5 + (grain - .5) * .48; albedo = .5 + (cloud - .5) * .12 + (pore ? -.18 : (f - .5) * .07); }
    if (role === 'stone' || role === 'plaster') {
      /* Fine non-directional pores, no sinusoidal clouds or centimetre waves. */
      const pore = f < (role === 'stone' ? .009 : .004);
      grain = pore ? .18 : .5 + (f - .5) * .22 + (f2 - .5) * .12;
      albedo = .5 + (f2 - .5) * (role === 'stone' ? .42 : .15) + (f - .5) * .08 - (pore ? .16 : 0);
    }
    if (role === 'wood') { const bent = v*74 + Math.sin(u*Math.PI*2+Math.sin(v*Math.PI*4))*1.4 + Math.cos(18.84956*u+6.28319*v)*.22 + Math.sin(v*69.115)*.9, ring = Math.sin(bent * Math.PI * 2); grain = .5 + .20 * ring + (f - .5) * .18; albedo = .5 + .19*ring + .085*Math.sin(bent*6.283/2)*Math.cos(v*31.416) + .15*Math.sin(v*37.699+Math.sin(6.283*u)+Math.sin(12.566*v)) + (f-.5)*.14; }
    if (role === 'fabric') { const warp = Math.sin(u * Math.PI * 200), weft = Math.sin(v * Math.PI * 200); grain = .5 + .22 * warp + .22 * weft; albedo = .5 + .12 * warp * weft + (f - .5) * .12; }
    if (role === 'carpet') { grain = .35 + .55 * f2 + (f - .5) * .10; albedo = .5 + (f2 - .5) * .42 + (cloud - .5) * .14; }
    if (role === 'metal') { grain = .5 + .15 * Math.sin(v * Math.PI * 340) + (f - .5) * .15; albedo = .5 + (f2 - .5) * .08; }
    if (role === 'cladding') { grain = .5 + (f - .5) * .12; albedo = .5 + (cloud - .5) * .11; }
    if (role === 'ground') { grain = .6 * f2 + .4 * f; albedo = .5 + (cloud - .5) * .9 + (f2 - .5) * .16; }
    height[y * size + x] = grain * p.relief;
    const k = (y * size + x) * 4;
    detail[k] = Math.round(clamp(albedo) * 255); detail[k + 1] = Math.round(clamp(p.rough + (grain - .5) * p.range, .05, 1) * 255); detail[k + 2] = 128; detail[k + 3] = 255;
  }
  const at = (x, y) => height[((y + size) % size) * size + (x + size) % size];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = (at(x + 1, y) - at(x - 1, y)) * size / (2 * p.period[0]), dy = (at(x, y + 1) - at(x, y - 1)) * size / (2 * p.period[1]);
    const length = Math.sqrt(dx * dx + dy * dy + 1), k = (y * size + x) * 4;
    normal[k] = Math.round((.5 - dx / length * .5) * 255); normal[k + 1] = Math.round((.5 - dy / length * .5) * 255); normal[k + 2] = Math.round((.5 + 1 / length * .5) * 255); normal[k + 3] = 255;
  }
  return { size, detail, normal };
}


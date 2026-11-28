/* TEAL Engineering OS — geometry/parametric
 *
 * Dimension-driven generators. Each returns, from one set of parameters:
 *   shapes  — the members to draw (boxes and cylinders, mm, local to the instance)
 *   qty     — BOM quantities per line key: { q, uom, src, basis }
 *             src 'geometry' = counted or measured from the generated members;
 *             src 'template' = a stated rule applied to them (shown with its basis)
 *   cut     — cut list rows: { key, name, len, qty, section }
 *   holes   — machined holes in instance coordinates (plates)
 * This is concept geometry from boxes and cylinders, not a solid-model CAD kernel:
 * no tolerances, fits, thread engagement or capacities are produced here.
 */
(function (E) {
  'use strict';
  const n = (v, d) => (Number.isFinite(Number(v)) && v !== '' && v !== null ? Number(v) : d);
  const G = (q, uom, basis) => ({ q, uom, src: 'geometry', basis });
  const T = (q, uom, basis) => ({ q, uom, src: 'template', basis });
  const box = (sx, sy, sz, x, y, z, mat) => ({ t: 'box', s: [sx, sy, sz], p: [x, y, z], mat });
  const cyl = (r, h, x, y, z, axis, mat) => ({ t: 'cyl', r, h, p: [x, y, z], axis: axis || 'y', mat });

  /* holes of one pattern, centred plate coordinates (x across width, z across depth) */
  function patternHoles(pt, W, D) {
    const out = [], dia = n(pt.dia, null), kind = pt.kind || 'rect';
    if (kind === 'rect') {
      const nx = Math.max(1, Math.min(50, n(pt.nx, 2) | 0)), nz = Math.max(1, Math.min(50, n(pt.nz, 2) | 0)), px = n(pt.px, 0), pz = n(pt.pz, 0);
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) out.push({ x: n(pt.x0, 0) + (i - (nx - 1) / 2) * px, z: n(pt.z0, 0) + (j - (nz - 1) / 2) * pz, dia, type: pt.type || 'through', thread: pt.thread || '' });
    } else if (kind === 'circle') {
      const c = Math.max(1, Math.min(72, n(pt.count, 4) | 0)), r = n(pt.pcd, 0) / 2, a0 = n(pt.start, 0) * Math.PI / 180;
      for (let i = 0; i < c; i++) { const a = a0 + i * 2 * Math.PI / c; out.push({ x: n(pt.x0, 0) + r * Math.cos(a), z: n(pt.z0, 0) + r * Math.sin(a), dia, type: pt.type || 'through', thread: pt.thread || '' }); }
    }
    return out;
  }
  const DENSITY = { aluminium: 2.70, aluminum: 2.70, steel: 7.85, 'stainless steel': 8.0 };   /* g/cm³, textbook nominal values */
  function massOf(material, mm3) { const k = String(material || '').toLowerCase().trim(); const d = DENSITY[k]; return d ? { q: +(mm3 / 1000 * d / 1000).toFixed(3), basis: 'volume × nominal density ' + d + ' g/cm³ (' + k + ')' } : null; }

  const GEN = {
    extrusionFrame(p) {
      const W = n(p.w, 1400), D = n(p.d, 1000), H = n(p.h, 1800), P = n(p.profile, 45), Lv = Math.max(2, n(p.levels, 3) | 0), M = Math.max(0, n(p.mid, 1) | 0);
      const shapes = [], ups = [];
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) ups.push([sx * (W / 2 - P / 2), sz * (D / 2 - P / 2)]);
      for (let i = 1; i <= M; i++) for (const sz of [-1, 1]) ups.push([-W / 2 + P / 2 + i * (W - P) / (M + 1), sz * (D / 2 - P / 2)]);
      ups.forEach(([x, z]) => shapes.push(box(P, H, P, x, H / 2, z, 'alu')));
      for (let l = 0; l < Lv; l++) {
        const y = l === 0 ? P / 2 : l === Lv - 1 ? H - P / 2 : P / 2 + l * (H - P) / (Lv - 1);
        for (const sz of [-1, 1]) shapes.push(box(W - 2 * P, P, P, 0, y, sz * (D / 2 - P / 2), 'alu'));
        for (const sx of [-1, 1]) shapes.push(box(P, P, D - 2 * P, sx * (W / 2 - P / 2), y, 0, 'alu'));
      }
      ups.forEach(([x, z]) => { shapes.push(cyl(P * 0.42, 22, x, -11, z, 'y', 'steel')); shapes.push(box(P * 0.98, 3, P * 0.98, x, H + 1.5, z, 'black')); });
      const nUp = ups.length, nLong = 2 * Lv, nShort = 2 * Lv, joints = 2 * (nLong + nShort);
      return { shapes,
        qty: { upright: G(nUp, 'pcs', nUp + ' uprights × ' + H + ' mm'), long: G(nLong, 'pcs', Lv + ' levels × 2 at ' + (W - 2 * P) + ' mm'), short: G(nShort, 'pcs', Lv + ' levels × 2 at ' + (D - 2 * P) + ' mm'),
          bracket: G(joints, 'sets', 'one per rail end'), tnut: T(joints * 2, 'sets', '2 per corner bracket (rule, edit if the bracket differs)'), endcap: G(nUp, 'pcs', 'one per upright top'), foot: G(nUp, 'pcs', 'one per upright') },
        cut: [{ key: 'upright', name: 'Upright', len: H, qty: nUp, section: P + '×' + P }, { key: 'long', name: 'Long rail', len: W - 2 * P, qty: nLong, section: P + '×' + P }, { key: 'short', name: 'Short rail', len: D - 2 * P, qty: nShort, section: P + '×' + P }],
        size: [W, H, D] };
    },
    weldedBase(p) {
      const W = n(p.w, 1400), D = n(p.d, 900), H = n(p.h, 800), t = n(p.tube, 60), C = Math.max(0, n(p.cross, 2) | 0), cast = n(p.castors, 0) === 4;
      const shapes = [], lift = cast ? 110 : 60, Ht = H - lift;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) shapes.push(box(t, Ht, t, sx * (W / 2 - t / 2), lift + Ht / 2, sz * (D / 2 - t / 2), 'paint'));
      for (const y of [lift + t / 2, H - t / 2]) {
        for (const sz of [-1, 1]) shapes.push(box(W, t, t, 0, y, sz * (D / 2 - t / 2), 'paint'));
        for (let i = 0; i < C + 2; i++) shapes.push(box(t, t, D - 2 * t, -W / 2 + t / 2 + i * (W - t) / (C + 1), y, 0, 'paint'));
      }
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        if (cast) { shapes.push(box(70, 12, 70, sx * (W / 2 - t / 2), lift - 6, sz * (D / 2 - t / 2), 'steel')); shapes.push(cyl(40, 30, sx * (W / 2 - t / 2), 40, sz * (D / 2 - t / 2), 'x', 'rubber')); }
        shapes.push(cyl(28, lift - (cast ? 30 : 0), sx * (W / 2 - t / 2) + (cast ? 60 * sx : 0), (lift - (cast ? 30 : 0)) / 2, sz * (D / 2 - t / 2), 'y', 'steel'));
      }
      const posts = 4, rails = 4, cross = 2 * (C + 2), len = posts * Ht + rails * W + cross * (D - 2 * t);
      return { shapes,
        qty: { post: G(posts, 'pcs', '4 × ' + Ht + ' mm'), rail: G(rails, 'pcs', '2 levels × 2 at ' + W + ' mm'), cross: G(cross, 'pcs', '2 levels × ' + (C + 2) + ' at ' + (D - 2 * t) + ' mm'),
          foot: G(4, 'pcs', 'one per post'), castor: G(cast ? 4 : 0, 'pcs', cast ? 'one per post' : 'feet only'), skin: G(+(len * 4 * t / 1e6).toFixed(2), 'm²', 'outer tube surface: ' + (len / 1000).toFixed(2) + ' m × perimeter ' + 4 * t + ' mm') },
        cut: [{ key: 'post', name: 'Post', len: Ht, qty: posts, section: t + '×' + t }, { key: 'rail', name: 'Rail', len: W, qty: rails, section: t + '×' + t }, { key: 'cross', name: 'Cross member', len: D - 2 * t, qty: cross, section: t + '×' + t }],
        size: [W, H, D] };
    },
    plate(p) {
      const W = n(p.w, 400), D = n(p.d, 300), Tt = n(p.h, 15), holes = [];
      (Array.isArray(p.holes) ? p.holes : []).forEach((pt) => patternHoles(pt, W, D).forEach((h) => holes.push(h)));
      const shapes = [box(W, Tt, D, 0, Tt / 2, 0, 'steel')];
      holes.forEach((h) => shapes.push(cyl(Math.max(1, (h.dia || 6) / 2), Tt + 0.6, h.x, Tt / 2, h.z, 'y', 'hole')));
      const vol = W * D * Tt - holes.reduce((s, h) => s + Math.PI * Math.pow((h.dia || 0) / 2, 2) * Tt, 0), m = massOf(p.material, vol);
      const fast = holes.filter((h) => h.type !== 'locating').length;
      return { shapes, holes,
        qty: { blank: G(1, 'pcs', W + ' × ' + D + ' × ' + Tt + ' mm' + (m ? ', ≈ ' + m.q + ' kg (' + m.basis + ')' : ', mass needs a material')), holes: G(holes.length, 'holes', 'counted from the hole patterns'),
          fasteners: T(fast, 'pcs', 'one per non-locating hole (rule); size and length still to be specified') },
        cut: [{ key: 'blank', name: 'Plate blank', len: W, qty: 1, section: D + ' × ' + Tt }], mass: m, size: [W, Tt, D] };
    },
    sheetPanel(p) {
      const W = n(p.w, 800), t = n(p.d, 2), H = n(p.h, 1200), f = n(p.flange, 20), V = Math.max(0, n(p.vents, 0) | 0), win = Math.max(0, Math.min(70, n(p.window, 0)));
      const shapes = [box(W, H, t, 0, H / 2, 0, 'paint')];
      if (f > 0) { shapes.push(box(W, t, f, 0, H - t / 2, -f / 2, 'paint')); shapes.push(box(W, t, f, 0, t / 2, -f / 2, 'paint')); shapes.push(box(t, H, f, -W / 2 + t / 2, H / 2, -f / 2, 'paint')); shapes.push(box(t, H, f, W / 2 - t / 2, H / 2, -f / 2, 'paint')); }
      const slots = V * Math.max(0, Math.floor((W - 80) / 40));
      for (let r = 0; r < V; r++) for (let i = 0; i < Math.floor((W - 80) / 40); i++) shapes.push(box(26, 6, t + 0.8, -W / 2 + 60 + i * 40, 80 + r * 22, 0, 'black'));
      if (win > 0) shapes.push(box(W * 0.7, H * win / 100, t + 1, 0, H * 0.62, 0, 'glass'));
      return { shapes, qty: { blank: G(+(((W + 2 * f) * (H + 2 * f)) / 1e6).toFixed(3), 'm²', 'flat blank incl. flanges, before bend allowance'), bends: G(f > 0 ? 4 : 0, 'bends', f > 0 ? 'four edge flanges' : 'flat'), vents: G(slots, 'slots', V + ' rows') }, cut: [], size: [W, H, t] };
    },
    servoAxis(p) {
      const L = n(p.w, 800), Wd = n(p.d, 160), Hh = n(p.h, 110), S = n(p.stroke, 500);
      const shapes = [box(L, 18, Wd, 0, 9, 0, 'alu')];
      for (const sz of [-1, 1]) shapes.push(box(L - 40, 16, 20, 0, 26, sz * (Wd / 2 - 22), 'steel'));
      shapes.push(cyl(8, L - 120, 0, 40, 0, 'x', 'steel'));
      shapes.push(box(150, 30, Wd - 10, 0, 50, 0, 'alu'));
      shapes.push(box(40, 60, 70, -L / 2 + 20, 40, 0, 'black')); shapes.push(box(40, 60, 70, L / 2 - 20, 40, 0, 'black'));
      shapes.push(box(110, 80, 80, L / 2 + 75, 40, 0, 'black'));
      return { shapes, qty: { rail: G(2, 'pcs', '2 × ' + (L - 40) + ' mm'), carriage: T(4, 'pcs', '2 per rail (rule)'), screw: G(1, 'pcs', 'length ' + (L - 120) + ' mm'), bearing: G(2, 'pcs', 'fixed + floating end'),
        coupling: G(1, 'pcs', 'motor to screw'), motor: G(1, 'pcs', 'one axis'), drive: G(1, 'pcs', 'one axis'), chain: T(+(S / 2 / 1000).toFixed(3), 'm', 'stroke ÷ 2 (rule), loop allowance not included') },
        cut: [{ key: 'rail', name: 'Guide rail', len: L - 40, qty: 2, section: 'per guide size' }], size: [L + 150, Hh, Wd] };
    },
    clampFixture(p) {
      const W = n(p.w, 300), D = n(p.d, 250), H = n(p.h, 80), C = Math.max(1, n(p.clamps, 2) | 0), Pn = Math.max(0, n(p.locators, 2) | 0);
      const shapes = [box(W, 20, D, 0, 10, 0, 'alu')];
      for (let i = 0; i < C; i++) { const a = i * 2 * Math.PI / C; shapes.push(box(40, H - 20, 30, Math.cos(a) * (W / 2 - 30), 20 + (H - 20) / 2, Math.sin(a) * (D / 2 - 25), 'black')); }
      for (let i = 0; i < Pn; i++) shapes.push(cyl(5, 18, (i % 2 ? 1 : -1) * W * 0.3, 29, (i < 2 ? -1 : 1) * D * 0.3, 'y', 'steel'));
      return { shapes, qty: { nest: G(1, 'pcs', W + ' × ' + D + ' mm'), clamp: G(C, 'pcs', 'parameter'), pin: G(Pn, 'pcs', 'parameter'), sensor: T(1, 'pcs', 'one presence sensor (rule)'), valve: T(C, 'pcs', 'one valve per clamp (rule)') }, cut: [], size: [W, H, D] };
    }
  };
  function generate(comp, params) { const g = comp && comp.param && GEN[comp.param]; return g ? g(params || {}) : null; }
  E.parametric = { generate, patternHoles, massOf, families: Object.keys(GEN) };
})(globalThis.EOS = globalThis.EOS || {});

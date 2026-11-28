/* TEAL Engineering OS — validation/dfm + validation/release
 *
 * Rule-based screening. Each finding: rule id, target, severity, description, evidence,
 * corrective action, owner, status, project revision, closure evidence.
 * The checks are screening on concept geometry (axis-aligned boxes). They separate
 * 'potential' findings from 'unchecked' conditions; no finding is ever a proof of
 * manufacturability or safety, and the screen says so.
 */
(function (E) {
  'use strict';
  const RULES = {
    'MECH-001': ['high', 'Invalid dimension', 'A dimension is missing, zero or negative.'],
    'MECH-010': ['medium', 'Potential interference', 'Bounding boxes overlap beyond resting contact (axis-aligned screening, not a precise collision check).'],
    'MECH-020': ['medium', 'Hole edge distance below screening value', 'Hole centre closer to an edge than the screening factor × diameter. Confirm against the design standard.'],
    'MECH-021': ['high', 'Hole outside the plate', 'A hole centre lies outside the plate outline.'],
    'MECH-022': ['medium', 'Hole without diameter', 'A hole pattern has no diameter.'],
    'MECH-030': ['low', 'Outside the station footprint', 'The component extends beyond its station footprint.'],
    'MFG-001': ['medium', 'Missing material', 'A fabricated part has no material.'],
    'MFG-010': ['medium', 'Missing quantity', 'A BOM line has no quantity.'],
    'MFG-011': ['low', 'Unverified part number', 'A bought line has no manufacturer part number.'],
    'MFG-012': ['low', 'No supplier', 'A bought line has no supplier.'],
    'MFG-013': ['low', 'No unit cost', 'A counted line has no unit cost.'],
    'ELEC-001': ['medium', 'Electrical port not connected', 'The component has an electrical port with no modelled connection.'],
    'UTIL-001': ['medium', 'Pneumatic port not connected', 'The component has a pneumatic port with no modelled connection.'],
    'OPT-001': ['high', 'Laser source without processing optics', 'A station has a laser source but no scan head or processing head.'],
    'OPT-002': ['medium', 'Processing optics without a source', 'A station has processing optics but no laser source in the machine.']
  };
  function aabb(p, i) {
    const c = E.lib.get(i.comp), g = E.parametric.generate(c, i.params), w = E.model.world(p, i);
    const [sx, sy, sz] = g ? g.size : [i.params.w, i.params.h, i.params.d];
    const cos = Math.abs(Math.cos(w.ry)), sin = Math.abs(Math.sin(w.ry)), hx = (sx * cos + sz * sin) / 2, hz = (sx * sin + sz * cos) / 2;
    return { min: [w.x - hx, w.y, w.z - hz], max: [w.x + hx, w.y + sy, w.z + hz], vol: sx * sy * sz };
  }
  function run(p, opts) {
    opts = Object.assign({ edgeFactor: 1.0, interference: true }, p.dfmSettings || {}, opts || {});
    const out = [], add = (rule, target, evidence, extra) => { const r = RULES[rule]; out.push(Object.assign({ id: rule + ':' + target, rule, target, severity: r[0], title: r[1], desc: r[2], evidence, action: '', rev: p.meta.revision }, extra || {})); };
    const parentOf = new Map(p.instances.map((i) => [i.id, i.parent]));
    const boxes = new Map();
    p.instances.forEach((i) => {
      const c = E.lib.get(i.comp); if (!c) return;
      ['w', 'd', 'h'].forEach((k) => { const v = Number(i.params[k]); if (!(v > 0)) add('MECH-001', i.id, k + ' = ' + i.params[k]); });
      boxes.set(i.id, aabb(p, i));
      if (c.makeBuy === 'Fabricate' && c.param && !String(i.params.material || '').trim() && !c.material) add('MFG-001', i.id, c.name);
      if (c.param === 'plate') {
        const W = Number(i.params.w), D = Number(i.params.d);
        (i.params.holes || []).forEach((pt, k) => {
          if (!(Number(pt.dia) > 0)) add('MECH-022', i.id + '#' + k, 'pattern ' + (k + 1));
          E.parametric.patternHoles(pt, W, D).forEach((h, j) => {
            const e = Math.min(W / 2 - Math.abs(h.x), D / 2 - Math.abs(h.z));
            if (e < 0) add('MECH-021', i.id + '#' + k + '.' + j, 'hole at (' + h.x.toFixed(1) + ', ' + h.z.toFixed(1) + ') mm');
            else if (h.dia > 0 && e < opts.edgeFactor * h.dia) add('MECH-020', i.id + '#' + k + '.' + j, 'edge distance ' + e.toFixed(1) + ' mm < ' + opts.edgeFactor + ' × Ø' + h.dia);
          });
        });
      }
      const st = i.station && E.model.station(p, i.station);
      if (st && !i.parent) { const b = boxes.get(i.id), hw = st.footprint[0] / 2 + 1, hd = st.footprint[1] / 2 + 1;
        if (b.min[0] < st.x - hw || b.max[0] > st.x + hw || b.min[2] < st.z - hd || b.max[2] > st.z + hd) add('MECH-030', i.id, i.name + ' in ' + st.name); }
      (c.ports || []).forEach((pt) => {
        const used = p.connections.some((cn) => (cn.from.inst === i.id && cn.from.port === pt.key) || (cn.to.inst === i.id && cn.to.port === pt.key));
        if (!used && pt.kind === 'electrical' && c.cat !== 'Fixtures & workpiece') add('ELEC-001', i.id + '.' + pt.key, i.name + ' · ' + pt.key, { severity: 'low' });
        if (!used && pt.kind === 'pneumatic' && /cylinder|valve|fixture|clamp|vacuum/i.test(c.id)) add('UTIL-001', i.id + '.' + pt.key, i.name + ' · ' + pt.key);
      });
    });
    /* interference: pairs in the same station, not parent/child, overlap beyond 2 mm resting contact */
    if (opts.interference) {
      const list = p.instances.filter((i) => boxes.has(i.id) && !/slab|sheet|pcbwork/.test(i.comp));
      for (let a = 0; a < list.length; a++) for (let b = a + 1; b < list.length; b++) {
        const A = list[a], B = list[b];
        if ((A.station || 'M') !== (B.station || 'M') || parentOf.get(A.id) === B.id || parentOf.get(B.id) === A.id) continue;
        const x = boxes.get(A.id), y = boxes.get(B.id), ov = [0, 1, 2].map((k) => Math.min(x.max[k], y.max[k]) - Math.max(x.min[k], y.min[k]));
        if (ov.every((v) => v > 2)) { const v = ov[0] * ov[1] * ov[2], f = v / Math.min(x.vol, y.vol); if (f > 0.02) add('MECH-010', A.id + '×' + B.id, A.name + ' × ' + B.name + ': overlap ' + ov.map((q) => q.toFixed(0)).join(' × ') + ' mm (' + (f * 100).toFixed(0) + ' % of the smaller)'); }
      }
    }
    /* optics per station */
    const machineHasSource = p.instances.some((i) => /lib-laser/.test(i.comp));
    p.stations.forEach((st) => {
      const mine = p.instances.filter((i) => i.station === st.id).map((i) => i.comp);
      const src = mine.some((c) => c === 'lib-laser'), head = mine.some((c) => /lib-(head|weld|cuthead|solderhead)$/.test(c));
      if (src && !head) add('OPT-001', st.id, st.name);
      if (head && !src && !machineHasSource) add('OPT-002', st.id, st.name);
    });
    /* manufacturing data from the BOM */
    E.bom.rows(p).filter((r) => r.level === 2 && !r.included).forEach((r) => {
      if (r.qty === null) add('MFG-010', r.bomId, r.name);
      if (/^Buy/.test(r.disp) && !r.mpn) add('MFG-011', r.bomId, r.name);
      if (/^Buy/.test(r.disp) && !r.supplier) add('MFG-012', r.bomId, r.name);
      if (r.disp && !/^(Customer supplied|Excluded|Included|Stock)/.test(r.disp) && r.cost === null) add('MFG-013', r.bomId, r.name);
    });
    const fs = p.findingState || {};
    out.forEach((f) => { const s = fs[f.id] || {}; f.owner = s.owner || ''; f.status = s.status || 'open'; f.closure = s.closure || ''; });
    return { findings: out, settings: opts,
      unchecked: ['Precise solid-model collision', 'Dynamic motion envelopes', 'Structural capacity', 'Thread engagement and fastener selection', 'Laser safety and guarding performance', 'Electrical protection coordination'] };
  }

  /* ---- release: reviews tied to a signature of what was reviewed ------------------- */
  function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(16).padStart(8, '0'); }
  function sig(p, key) {
    if (key === 'bom') return hash(JSON.stringify(E.bom.rows(p).map((r) => [r.bomId, r.qty, r.uom, r.mpn, r.spec, r.drawing, r.rev, r.disp, r.supplier])));
    if (key === 'geometry') return hash(JSON.stringify(p.instances.map((i) => [i.id, i.comp, i.x, i.y, i.z, i.ry, i.params, i.parent, i.station])));
    if (key.startsWith('station:')) { const id = key.slice(8); return hash(JSON.stringify(p.instances.filter((i) => i.station === id).map((i) => [i.id, i.comp, i.x, i.y, i.z, i.params, i.lines]))); }
    return hash(JSON.stringify(p[key] || null));
  }
  const release = {
    sig,
    mark(S, key, by, ref) { return S.commit('review ' + key, (p) => { p.reviews[key] = { status: 'reviewed', sig: sig(p, key), by: String(by || ''), ref: String(ref || ''), at: new Date().toISOString(), note: 'Reference to an external approval; not an electronic signature.' }; }); },
    status(p, key) { const r = p.reviews && p.reviews[key]; if (!r) return 'not reviewed'; if (r.status === 'invalidated') return 'invalidated by a later change'; return r.sig === sig(p, key) ? 'reviewed' : 'invalidated by a later change'; },
    invalidate(p) { Object.entries(p.reviews || {}).forEach(([k, r]) => { if (r.status === 'reviewed' && r.sig !== sig(p, k)) { r.status = 'invalidated'; r.invalidatedAt = new Date().toISOString(); } }); },
    snapshot(S, note) { return S.commit('revision snapshot', (p) => { const body = JSON.stringify(Object.assign({}, p, { revisions: [] })); p.revisions.push({ rev: p.meta.revision, at: new Date().toISOString(), note: String(note || ''), sig: hash(body), size: body.length, data: body.length < 1.5e6 ? body : null }); }); },
    compare(a, b) {
      const ia = new Map(a.instances.map((i) => [i.id, i])), ib = new Map(b.instances.map((i) => [i.id, i]));
      const added = [...ib.keys()].filter((k) => !ia.has(k)), removed = [...ia.keys()].filter((k) => !ib.has(k));
      const changed = [...ib.keys()].filter((k) => ia.has(k) && JSON.stringify(ia.get(k)) !== JSON.stringify(ib.get(k)));
      return { added, removed, changed };
    }
  };
  E.dfm = { RULES, run, aabb };
  E.release = release;
})(globalThis.EOS = globalThis.EOS || {});

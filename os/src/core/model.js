/* TEAL Engineering OS — core/project-model
 *
 * One canonical project for every workspace. Hierarchy:
 *   Enterprise → Product family → Platform → Project → Machine → Station →
 *   Assembly (component instance with children) → Component instance → Part (BOM line)
 *
 * Identities are immutable strings minted once (never array indices). A copy gets
 * new identities; a deleted object's identity is never reused in the same project.
 * Every change goes through store.commit(label, fn), which records an undo step,
 * bumps the dirty revision, invalidates affected reviews and notifies listeners.
 */
(function (E) {
  'use strict';
  const SCHEMA = 'teal-eos/1';
  const KEY = 'teal-eos-project-v1';

  /* ---- identities ---------------------------------------------------------------- */
  function mint(prefix, taken) {
    for (let i = 0; i < 50; i++) {
      const id = prefix + '-' + Date.now().toString(36).slice(-5).toUpperCase() + Math.random().toString(36).slice(2, 6).toUpperCase();
      if (!taken || !taken.has(id)) { if (taken) taken.add(id); return id; }
    }
    throw new Error('could not mint a unique id');
  }
  function idsOf(p) {
    const s = new Set([p.id, p.machine.id]);
    p.stations.forEach((x) => s.add(x.id)); p.instances.forEach((x) => s.add(x.id));
    p.connections.forEach((x) => s.add(x.id)); (p.retired || []).forEach((x) => s.add(x));
    return s;
  }

  /* ---- the empty project ------------------------------------------------------- */
  const REQ_FIELDS = [
    ['customer', 'Customer'], ['project', 'Customer project'], ['industry', 'Industry'], ['application', 'Application'],
    ['material', 'Workpiece material'], ['partSize', 'Workpiece dimensions (mm)'], ['partMass', 'Workpiece mass (g)'], ['variants', 'Product variants'],
    ['cadRef', 'Customer CAD reference'], ['process', 'Required process'], ['accuracy', 'Required accuracy'], ['quality', 'Process-quality requirement'],
    ['cycle', 'Target cycle time (s)'], ['uph', 'Target UPH'], ['shift', 'Shift duration (h)'], ['oee', 'OEE target (%)'], ['volume', 'Production volume'],
    ['loading', 'Loading / unloading'], ['automation', 'Automation'], ['vision', 'Vision and inspection'], ['trace', 'Traceability'], ['mes', 'MES / factory communication'],
    ['footprint', 'Facility footprint'], ['utilities', 'Utility availability'], ['safety', 'Safety requirements'], ['budget', 'Budget'], ['delivery', 'Delivery requirement']
  ];
  function fresh(name) {
    const taken = new Set();
    const now = new Date().toISOString();
    return {
      schema: SCHEMA, id: mint('PRJ', taken),
      hierarchy: { enterprise: 'TEAL', family: '', platform: '' },
      meta: { name: name || 'New equipment project', code: '', revision: 'A', created: now, updated: now, template: 'blank', mode: 'C' },
      requirements: Object.fromEntries(REQ_FIELDS.map(([k]) => [k, ''])),
      machine: { id: mint('MCH', taken), name: name || 'Machine 1', envelope: [null, null, null] },
      stations: [], instances: [], connections: [],
      pr: { header: { requester: '', department: '', costCentre: '', wbs: '', location: '', needDate: '', budgetRef: '', priority: 'Normal', justification: '', reviewer: '', approvalRef: '' }, scope: 'all' },
      reviews: {},                 /* reviewKey → { status:'reviewed', sig, by, ref, at } */
      revisions: [], retired: []
    };
  }

  /* ---- validation of anything loaded from outside -------------------------------- */
  const num = (v) => Number.isFinite(v);
  function validate(p) {
    const err = [];
    if (!p || typeof p !== 'object') return ['not an object'];
    if (p.schema !== SCHEMA) err.push('schema is not ' + SCHEMA);
    if (!Array.isArray(p.stations) || !Array.isArray(p.instances) || !Array.isArray(p.connections)) err.push('missing stations / instances / connections');
    if (err.length) return err;
    if (p.instances.length > 2000) err.push('more than 2000 component instances');
    if (p.stations.length > 100) err.push('more than 100 stations');
    const ids = new Set(), dup = [];
    [...p.stations, ...p.instances, ...p.connections].forEach((o) => { if (typeof o.id !== 'string' || !/^[A-Z]{2,4}-[A-Z0-9]{4,16}$/.test(o.id)) err.push('bad id ' + String(o.id).slice(0, 30)); if (ids.has(o.id)) dup.push(o.id); ids.add(o.id); });
    if (dup.length) err.push('duplicate ids: ' + dup.slice(0, 5).join(', '));
    const st = new Set(p.stations.map((s) => s.id)), inst = new Set(p.instances.map((i) => i.id));
    p.instances.forEach((i) => {
      if (i.station && !st.has(i.station)) err.push(i.id + ' refers to a missing station');
      if (i.parent && !inst.has(i.parent)) err.push(i.id + ' refers to a missing parent');
      ['x', 'y', 'z', 'ry'].forEach((k) => { if (!num(i[k]) || Math.abs(i[k]) > 1e6) err.push(i.id + '.' + k + ' is not a finite position'); });
      if (!i.params || typeof i.params !== 'object') err.push(i.id + ' has no parameters');
    });
    p.connections.forEach((c) => { if (!inst.has(c.from && c.from.inst) || !inst.has(c.to && c.to.inst)) err.push(c.id + ' connects a missing component'); });
    /* parent cycles */
    const parent = new Map(p.instances.map((i) => [i.id, i.parent]));
    p.instances.forEach((i) => { let n = i.parent, hops = 0; while (n && hops < 2001) { if (n === i.id) { err.push(i.id + ' is its own ancestor'); break; } n = parent.get(n); hops++; } });
    return err;
  }

  /* ---- migration from the V8R5_2 Custom Machine Builder (teal-custom-concept-v1) --- */
  function fromLegacy(x, lib) {
    if (!x || !Array.isArray(x.modules) || !Array.isArray(x.envelope)) throw new Error('not a V8R5 custom-concept project');
    const p = fresh(String(x.name || 'Imported V8R5 concept').slice(0, 120));
    const taken = idsOf(p), stMap = new Map(), report = { stations: 0, instances: 0, lines: 0, unmapped: [] };
    p.meta.revision = String(x.revision || 'A').slice(0, 12); p.meta.template = 'legacy-v8r5'; p.meta.mode = 'C';
    p.requirements.customer = String(x.customer || ''); p.requirements.application = String(x.application || '');
    p.requirements.material = String(x.material || ''); p.requirements.uph = String(x.target || '');
    p.machine.envelope = x.envelope.map((n) => (num(Number(n)) ? Number(n) : null));
    (x.stations || []).forEach((s, i) => {
      const id = mint('STN', taken); stMap.set(s.id, id); report.stations++;
      p.stations.push({ id, name: String(s.name || 'Station ' + (i + 1)), type: String(s.type || 'blank'), x: Number(s.x) || 0, z: Number(s.z) || 0, ry: 0, order: i, footprint: [1400, 1000], owner: String(s.owner || ''), notes: String(s.notes || ''), legacyId: String(s.id || '') });
    });
    const mMap = new Map();
    x.modules.forEach((m) => {
      const id = mint('CMP', taken); mMap.set(m.id, id);
      const comp = lib.fromLegacyKind(m.kind);
      if (!comp) report.unmapped.push(m.kind);
      const c = comp || lib.get('custom-envelope');
      const lines = {};
      (m.parts || []).forEach((d, i) => {
        if (!d) return; const key = c.parts[i] ? c.parts[i].key : 'legacy' + (i + 1);
        lines[key] = { qty: d.qty === '' || d.qty == null ? null : Number(d.qty), cost: d.cost === '' || d.cost == null ? null : Number(d.cost),
          mpn: String(d.part || ''), supplier: String(d.vendor || ''), notes: String(d.notes || ''), uom: String(d.uom || ''), rev: String(d.revision || ''), spec: String(d.spec || ''),
          lead: d.lead === '' || d.lead == null ? null : Number(d.lead), disp: String(d.disp4 || ''), quote: String(d.quote4 || ''), evidence: String(d.evidence4 || ''), why: String(d.why4 || '') };
        report.lines++;
      });
      p.instances.push({ id, comp: c.id, name: String(m.name || c.name), station: m.stationId ? stMap.get(m.stationId) || null : null, parent: null,
        x: Number(m.x) || 0, y: Number(m.y) || 0, z: Number(m.z) || 0, ry: (Number(m.r) || 0) * Math.PI / 180,
        params: { w: Number(m.w) || c.dims[0], d: Number(m.d) || c.dims[1], h: Number(m.h) || c.dims[2] }, lines,
        bom: { cost: m.cost === '' || m.cost == null ? null : Number(m.cost), supplier: String(m.vendor || ''), mpn: String(m.part || ''), disp: '' },
        legacy: { id: String(m.id), kind: String(m.kind) } });
      report.instances++;
    });
    p.legacySource = { schema: 'teal-custom-concept-v1', importedAt: new Date().toISOString(), modules: x.modules.length };
    return { project: p, report };
  }

  /* ---- the store: one state for every workspace ---------------------------------- */
  function createStore(lib, storage) {
    const S = { project: fresh(), undo: [], redo: [], listeners: new Set(), dirty: 0, lib, storage: storage || null };
    const snap = () => JSON.stringify(S.project);
    S.on = (fn) => { S.listeners.add(fn); return () => S.listeners.delete(fn); };
    S.emit = (why) => S.listeners.forEach((fn) => { try { fn(why); } catch (e) { console.error(e); } });
    S.taken = () => idsOf(S.project);
    S.commit = (label, fn) => {
      const before = snap();
      const out = fn(S.project);
      const after = snap();
      if (before === after) return out;
      S.undo.push({ label, json: before }); if (S.undo.length > 80) S.undo.shift(); S.redo = [];
      S.project.meta.updated = new Date().toISOString(); S.dirty++;
      E.release && E.release.invalidate && E.release.invalidate(S.project);
      S.persist(); S.emit(label); return out;
    };
    S.doUndo = () => { const u = S.undo.pop(); if (!u) return false; S.redo.push({ label: u.label, json: snap() }); S.project = JSON.parse(u.json); S.persist(); S.emit('undo'); return true; };
    S.doRedo = () => { const r = S.redo.pop(); if (!r) return false; S.undo.push({ label: r.label, json: snap() }); S.project = JSON.parse(r.json); S.persist(); S.emit('redo'); return true; };
    S.persist = () => { if (!S.storage) return; try { S.storage.setItem(KEY, snap()); } catch (e) { S.persistError = String(e); } };
    S.load = () => {
      if (!S.storage) return false;
      try { const p = JSON.parse(S.storage.getItem(KEY) || 'null'); if (p && !validate(p).length) { S.project = p; return true; } } catch (e) {}
      return false;
    };
    S.replace = (p, label) => { const err = validate(p); if (err.length) throw new Error('Project rejected: ' + err.slice(0, 4).join('; ')); S.undo.push({ label: label || 'replace', json: snap() }); S.redo = []; S.project = p; S.persist(); S.emit(label || 'replace'); };
    return S;
  }

  /* ---- queries ------------------------------------------------------------------- */
  const byId = (p, id) => p.instances.find((i) => i.id === id) || null;
  const station = (p, id) => p.stations.find((s) => s.id === id) || null;
  const children = (p, id) => p.instances.filter((i) => i.parent === id);
  function descendants(p, id) { const out = []; const walk = (k) => children(p, k).forEach((c) => { out.push(c); walk(c.id); }); walk(id); return out; }
  /* world position: station offset (rotated) + parent chain */
  function world(p, inst) {
    let x = inst.x, y = inst.y, z = inst.z, ry = inst.ry || 0, n = inst, hops = 0;
    while (n.parent && hops++ < 2000) { const q = byId(p, n.parent); if (!q) break; const c = Math.cos(q.ry || 0), s = Math.sin(q.ry || 0); [x, z] = [q.x + x * c + z * s, q.z - x * s + z * c]; y += q.y; ry += q.ry || 0; n = q; }
    const st = n.station ? station(p, n.station) : null;
    if (st) { const c = Math.cos(st.ry || 0), s = Math.sin(st.ry || 0); [x, z] = [st.x + x * c + z * s, st.z - x * s + z * c]; ry += st.ry || 0; }
    return { x, y, z, ry };
  }

  E.model = { SCHEMA, KEY, REQ_FIELDS, mint, idsOf, fresh, validate, fromLegacy, createStore, byId, station, children, descendants, world };
})(globalThis.EOS = globalThis.EOS || {});

/* TEAL Engineering OS — core/ops: the editing operations every workspace uses.
 * Each one runs inside store.commit, so it is undoable, saved and propagated. */
(function (E) {
  'use strict';
  const M = () => E.model;
  function newInstance(p, compId, at, params, taken) {
    const c = E.lib.get(compId); if (!c) throw new Error('unknown component ' + compId);
    const prm = Object.assign(E.lib.defaults(c), params || {});
    return { id: M().mint('CMP', taken), comp: c.id, name: c.name, station: at.station || null, parent: at.parent || null,
      x: +at.x || 0, y: +at.y || 0, z: +at.z || 0, ry: +at.ry || 0, params: prm, lines: {}, bom: { cost: null, supplier: '', mpn: '', disp: '' } };
  }
  const ops = {
    addComponent(S, compId, at, params) {
      return S.commit('add ' + compId, (p) => { if (p.instances.length >= 2000) throw new Error('2000 component instances is the project limit'); const i = newInstance(p, compId, at || {}, params, S.taken()); p.instances.push(i); return i.id; });
    },
    addStation(S, type, opts) {
      const t = E.stations.ST[type]; if (!t) throw new Error('unknown station type ' + type);
      opts = opts || {};
      return S.commit('add station ' + type, (p) => {
        if (p.stations.length >= 100) throw new Error('100 stations is the project limit');
        const taken = S.taken(), id = M().mint('STN', taken);
        const xs = p.stations.map((s) => s.x + s.footprint[0] / 2);
        const x = opts.x != null ? opts.x : (xs.length ? Math.max(...xs) + 120 + t.fp[0] / 2 : 0);
        p.stations.push({ id, name: opts.name || t.n, type, x, z: opts.z || 0, ry: 0, order: p.stations.length, footprint: t.fp.slice(), owner: '', notes: '' });
        t.items.forEach(([cid, lx, ly, lz, prm]) => p.instances.push(newInstance(p, cid, { station: id, x: lx, y: ly, z: lz }, prm, taken)));
        return id;
      });
    },
    /* copy a station and everything in it: new identities, same parameters, BOM inputs kept */
    duplicateStation(S, sid, dx) {
      return S.commit('duplicate station', (p) => {
        const s = M().station(p, sid); if (!s) throw new Error('no station ' + sid);
        const taken = S.taken(), nid = M().mint('STN', taken), map = new Map();
        p.stations.push(Object.assign(JSON.parse(JSON.stringify(s)), { id: nid, name: s.name + ' (copy)', x: s.x + (dx != null ? dx : s.footprint[0] + 150), order: p.stations.length }));
        const mine = p.instances.filter((i) => i.station === sid || (i.parent && isUnder(p, i, sid)));
        mine.forEach((i) => map.set(i.id, M().mint('CMP', taken)));
        mine.forEach((i) => { const c = JSON.parse(JSON.stringify(i)); c.id = map.get(i.id); if (c.station === sid) c.station = nid; if (c.parent) c.parent = map.get(c.parent) || c.parent; delete c.legacy; p.instances.push(c); });
        return nid;
      });
    },
    moveStation(S, sid, x, z, ry) { return S.commit('move station', (p) => { const s = M().station(p, sid); if (!s) return; if (Number.isFinite(x)) s.x = x; if (Number.isFinite(z)) s.z = z; if (Number.isFinite(ry)) s.ry = ry; }); },
    setStationOrder(S, ids) { return S.commit('reorder stations', (p) => { ids.forEach((id, k) => { const s = M().station(p, id); if (s) s.order = k; }); }); },
    removeStation(S, sid) {
      return S.commit('remove station', (p) => {
        const gone = new Set(p.instances.filter((i) => i.station === sid || isUnder(p, i, sid)).map((i) => i.id));
        p.instances = p.instances.filter((i) => !gone.has(i.id)); p.connections = p.connections.filter((c) => !gone.has(c.from.inst) && !gone.has(c.to.inst));
        p.stations = p.stations.filter((s) => s.id !== sid); p.retired.push(sid, ...gone);
      });
    },
    removeComponent(S, id) {
      return S.commit('remove component', (p) => {
        const gone = new Set([id, ...M().descendants(p, id).map((d) => d.id)]);
        p.instances = p.instances.filter((i) => !gone.has(i.id)); p.connections = p.connections.filter((c) => !gone.has(c.from.inst) && !gone.has(c.to.inst)); p.retired.push(...gone);
      });
    },
    duplicateComponent(S, id) {
      return S.commit('duplicate component', (p) => {
        const src = M().byId(p, id); if (!src) return null; const taken = S.taken(), map = new Map();
        const all = [src, ...M().descendants(p, id)]; all.forEach((i) => map.set(i.id, M().mint('CMP', taken)));
        all.forEach((i) => { const c = JSON.parse(JSON.stringify(i)); c.id = map.get(i.id); if (c.parent) c.parent = map.get(c.parent) || c.parent; if (i === src) { c.x += 150; c.z += 150; } delete c.legacy; p.instances.push(c); });
        return map.get(id);
      });
    },
    setInstance(S, id, patch, label) {
      return S.commit(label || 'edit component', (p) => { const i = M().byId(p, id); if (!i) return; for (const k of ['x', 'y', 'z', 'ry']) if (k in patch) { const v = Number(patch[k]); if (Number.isFinite(v)) i[k] = v; }
        if ('name' in patch) i.name = String(patch.name).slice(0, 120); if ('station' in patch) i.station = patch.station || null;
        if ('parent' in patch) { if (patch.parent && (patch.parent === id || M().descendants(p, id).some((d) => d.id === patch.parent))) throw new Error('that would make a cycle'); i.parent = patch.parent || null; }
        if (patch.params) Object.assign(i.params, patch.params); if (patch.bom) Object.assign(i.bom, patch.bom); });
    },
    setLine(S, id, key, patch) { return S.commit('edit BOM line', (p) => { const i = M().byId(p, id); if (!i) return; i.lines[key] = Object.assign(i.lines[key] || {}, patch); }); },
    connect(S, from, to, kind) {
      return S.commit('connect', (p) => { if (!M().byId(p, from.inst) || !M().byId(p, to.inst)) throw new Error('both ends must be components'); const id = M().mint('CON', S.taken()); p.connections.push({ id, from, to, kind: kind || 'signal', via: [], slack: null }); return id; });
    },
    /* Mode A: a whole machine from an equipment template */
    applyTemplate(S, key) {
      const t = E.stations.EQ[key]; if (!t) throw new Error('unknown template ' + key);
      const p0 = M().fresh(t.n); p0.meta.template = key; p0.meta.mode = key === 'blank' ? 'C' : 'A'; p0.hierarchy.family = t.family; p0.hierarchy.platform = t.platform;
      S.replace(p0, 'new from template ' + key);
      t.stations.forEach((st) => ops.addStation(S, st));
      if (t.stations.length) {
        const p = S.project, x0 = Math.min(...p.stations.map((s) => s.x - s.footprint[0] / 2));
        S.commit('machine-level items', (q) => { const taken = S.taken(); E.stations.MACHINE.forEach(([cid, lx, ly, lz], k) => q.instances.push(newInstance(q, cid, { x: x0 - 500 - (k === 3 ? 600 : 0), y: ly, z: lz }, null, taken))); });
      }
      return S.project.id;
    }
  };
  function isUnder(p, i, sid) { let n = i, h = 0; while (n && n.parent && h++ < 2000) n = M().byId(p, n.parent); return !!n && n.station === sid; }
  E.ops = ops;
})(globalThis.EOS = globalThis.EOS || {});

/* TEAL Engineering OS — manufacturing/bom + commercial/costing
 *
 * One authoritative BOM, derived from the component instances on every call, so the
 * 3D model, the BOM, the costs and the requisition can never disagree.
 *
 * Quantity provenance (qtySrc):
 *   manual   — typed by a person on that line
 *   geometry — counted or measured from the generated geometry (with its basis)
 *   template — a stated rule (with its basis)
 *   missing  — nothing known: the quantity stays null, it never becomes 1
 * An unknown unit cost stays null and is never added as zero; totals say how many
 * lines they cover. A line inside an assembly bought as a whole is marked included
 * and left out of costs and requisitions, so nothing is counted twice.
 */
(function (E) {
  'use strict';
  const DISC = { 'Mechanical': 'Mechanical', 'Fixtures & workpiece': 'Mechanical', 'Motion & automation': 'Motion', 'Laser & optics': 'Optical', 'Vision & metrology': 'Vision',
    'Electrical & controls': 'Electrical', 'Pneumatic & utilities': 'Pneumatic & utilities', 'Material handling': 'Material handling', 'Safety': 'Safety', 'Custom': 'Custom' };
  const numOrNull = (v) => (v === '' || v === null || v === undefined || !Number.isFinite(Number(v)) ? null : Number(v));
  const s = (v) => (v == null ? '' : String(v));

  function rows(p) {
    const out = [], stName = new Map(p.stations.map((x) => [x.id, x.name]));
    p.instances.forEach((inst) => {
      const c = E.lib.get(inst.comp); if (!c) return;
      const geo = E.parametric.generate(c, inst.params);
      const boughtWhole = inst.bom && inst.bom.disp === 'Buy as assembly';
      const st = inst.station || topStation(p, inst);
      /* level 1: the assembly itself */
      out.push({ bomId: inst.id, level: 1, inst: inst.id, comp: c.id, key: '', station: st, stationName: st ? stName.get(st) || '' : 'Machine level', name: inst.name, cat: c.cat, discipline: DISC[c.cat] || 'Custom',
        makeBuy: c.makeBuy, qty: 1, qtySrc: 'geometry', qtyBasis: 'one modelled instance', uom: 'assy', cost: boughtWhole ? numOrNull(inst.bom.cost) : null, mpn: s(inst.bom.mpn), supplier: s(inst.bom.supplier),
        disp: s(inst.bom.disp), material: s(inst.params.material || c.material || ''), included: false, assembly: true, approval: c.approval, rev: c.rev });
      /* level 2: the parts */
      c.parts.forEach((pt, idx) => {
        const d = inst.lines[pt.key] || {}, g = geo && geo.qty[pt.key];
        let qty = numOrNull(d.qty), src = 'manual', basis = 'entered';
        if (qty === null && g) { qty = g.q; src = g.src; basis = g.basis; }
        if (qty === null && !geo && idx === 0) { qty = 1; src = 'template'; basis = '1 per module instance (template estimate, principal item)'; }
        if (qty === null) { src = 'missing'; basis = 'no quantity entered or derivable'; }
        const cost = numOrNull(d.cost);
        out.push({ bomId: inst.id + '/' + pt.key, level: 2, inst: inst.id, comp: c.id, key: pt.key, station: st, stationName: st ? stName.get(st) || '' : 'Machine level', name: pt.name, cat: c.cat, discipline: DISC[c.cat] || 'Custom',
          makeBuy: c.makeBuy, qty, qtySrc: src, qtyBasis: basis, uom: s(d.uom) || (g && g.uom) || '', cost, ext: qty !== null && cost !== null ? qty * cost : null,
          mpn: s(d.mpn), mfr: s(d.mfr), supplier: s(d.supplier), spec: s(d.spec), drawing: s(d.drawing), rev: s(d.rev), lead: numOrNull(d.lead), coo: s(d.coo), quote: s(d.quote), evidence: s(d.evidence),
          disp: s(d.disp), why: s(d.why), material: s(d.material || (pt.key === 'blank' ? inst.params.material : '') || ''), remarks: s(d.notes), included: boughtWhole, assembly: false,
          qual: d.evidence ? 'evidence referenced' : 'unverified', approval: s(d.approval) || 'concept' });
      });
    });
    /* routes: one line per modelled connection, length from the model */
    p.connections.forEach((cn) => {
      const a = E.model.byId(p, cn.from.inst), b = E.model.byId(p, cn.to.inst); if (!a || !b) return;
      const wa = E.model.world(p, a), wb = E.model.world(p, b), straight = Math.hypot(wa.x - wb.x, wa.y - wb.y, wa.z - wb.z) / 1000;
      const slack = numOrNull(cn.slack), len = +(straight * (1 + (slack || 0) / 100)).toFixed(3), d = cn.line || {};
      out.push({ bomId: cn.id, level: 2, inst: cn.from.inst, comp: 'route', key: cn.kind, station: a.station || null, stationName: 'Routes', name: routeName(cn.kind) + ' ' + a.name + ' → ' + b.name, cat: 'Routes', discipline: cn.kind === 'pneumatic' ? 'Pneumatic & utilities' : cn.kind === 'optical' ? 'Optical' : 'Electrical',
        makeBuy: 'Buy', qty: len, qtySrc: 'geometry', qtyBasis: 'straight line between component origins' + (slack === null ? ' — no slack or route path entered yet' : ' + ' + slack + ' % slack'), uom: 'm',
        cost: numOrNull(d.cost), ext: numOrNull(d.cost) !== null ? len * numOrNull(d.cost) : null, mpn: s(d.mpn), supplier: s(d.supplier), spec: s(d.spec), lead: numOrNull(d.lead), disp: s(d.disp), evidence: s(d.evidence), included: false, assembly: false, qual: 'unverified' });
    });
    return out;
  }
  function routeName(k) { return ({ electrical: 'Power cable', signal: 'Signal cable', optical: 'Fibre', pneumatic: 'Air tube', cooling: 'Cooling hose' })[k] || 'Route'; }
  function topStation(p, inst) { let n = inst, h = 0; while (n.parent && h++ < 2000) n = E.model.byId(p, n.parent) || {}; return n.station || null; }

  /* standard-part aggregation and where-used */
  function aggregate(R) {
    const m = new Map();
    R.filter((r) => r.level === 2 && !r.included).forEach((r) => {
      const k = r.mpn ? 'MPN:' + r.mpn : r.comp + '/' + r.key;
      const a = m.get(k) || { key: k, name: r.name, mpn: r.mpn, qty: 0, missing: 0, uom: r.uom, where: [] };
      if (r.qty === null) a.missing++; else a.qty += r.qty; a.where.push(r.bomId); m.set(k, a);
    });
    return [...m.values()];
  }
  function whereUsed(R, compId) { return R.filter((r) => r.comp === compId).map((r) => r.bomId); }

  /* costing: complete only when every counted line has a quantity and a cost */
  function costing(p, R) {
    R = R || rows(p);
    const lines = R.filter((r) => r.level === 2 && !r.included && !/^(Customer supplied|Excluded|Included in another assembly|Stock issue)/.test(r.disp || ''));
    const bought = R.filter((r) => r.level === 1 && r.disp === 'Buy as assembly');
    const priced = lines.filter((r) => r.ext !== null), byDisc = {};
    priced.forEach((r) => { byDisc[r.discipline] = (byDisc[r.discipline] || 0) + r.ext; });
    let sub = priced.reduce((a, r) => a + r.ext, 0);
    bought.forEach((r) => { if (r.cost !== null) { sub += r.cost; byDisc[r.discipline] = (byDisc[r.discipline] || 0) + r.cost; } });
    const c = p.costing || {}, extra = ['engineering', 'nre', 'fabrication', 'assembly', 'software', 'trials', 'testing', 'installation', 'warranty'].reduce((a, k) => a + (numOrNull(c[k]) || 0), 0);
    const cont = numOrNull(c.contingency), margin = numOrNull(c.margin);
    const total = (sub + extra) * (1 + (cont || 0) / 100);
    const unpriced = lines.length - priced.length + bought.filter((r) => r.cost === null).length;
    return { lines: lines.length, priced: priced.length, unpriced, complete: unpriced === 0 && lines.length > 0, subtotal: sub, extra, total,
      price: margin !== null && margin < 95 ? total / (1 - margin / 100) : null, byDisc, contingency: cont, margin,
      byStation: p.stations.map((st) => ({ id: st.id, name: st.name, sum: priced.filter((r) => r.station === st.id).reduce((a, r) => a + r.ext, 0), open: lines.filter((r) => r.station === st.id && r.ext === null).length })) };
  }
  E.bom = { rows, aggregate, whereUsed, costing, DISC };
})(globalThis.EOS = globalThis.EOS || {});

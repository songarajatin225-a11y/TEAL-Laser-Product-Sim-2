/* TEAL Engineering OS — numerical and data-integrity tests (node, no browser).
 *   node os/tests/unit.mjs */
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const ROOT = new URL('../src/', import.meta.url);
const ORDER = ['core/model.js', 'library/components.js', 'geometry/parametric.js', 'library/stations.js', 'core/ops.js', 'manufacturing/bom.js', 'procurement/pr.js', 'validation/dfm.js', 'documents/package.js'];
const ctx = { console, Date, Math, JSON, TextEncoder }; ctx.globalThis = ctx; vm.createContext(ctx);
ORDER.forEach((f) => vm.runInContext(readFileSync(new URL(f, ROOT), 'utf8'), ctx, { filename: f }));
const E = ctx.EOS;
const res = []; let sec = '';
const S_ = (n) => { sec = n; console.log('\n' + n); };
const check = (name, ok, detail = '') => { res.push({ sec, name, ok: !!ok }); console.log((ok ? '  ✓ ' : '  ✗ ') + name + (ok ? '' : '  — ' + detail)); };
const mem = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }; };
const store = () => E.model.createStore(E.lib, mem());

S_('Library and schema');
check('57 library records, every one with all schema fields', E.lib.all().length === 57 && E.lib.all().every((c) => ['id', 'rev', 'cat', 'name', 'mfr', 'mpn', 'mass', 'material', 'drawing', 'cad', 'datasheet', 'cost', 'supplier', 'lead', 'coo', 'alternates', 'evidence', 'approval', 'spare', 'ports', 'parts'].every((k) => k in c)));
check('no invented part numbers, prices or masses in the library', E.lib.all().every((c) => c.mpn === null && c.cost === null && c.mass === null && c.approval === 'concept'));
check('every V8R5 module kind maps to a library record', ['frame', 'guard', 'laser', 'gantry', 'cuthead', 'solderhead', 'wirefeed', 'pyro', 'inspection', 'adapterplate'].every((k) => E.lib.fromLegacyKind(k)));

S_('Templates — the same engine for every machine');
const TEMPL = E.stations.templates();
for (const t of TEMPL) {
  const S = store(); E.ops.applyTemplate(S, t); const p = S.project;
  const R = E.bom.rows(p), err = E.model.validate(p), st = E.pr.state(p, R), d = E.dfm.run(p);
  check(`${t}: ${p.stations.length} stations, ${p.instances.length} components, valid, BOM ${R.length} lines, PR and DFM run`, !err.length && (t === 'blank' ? p.instances.length === 0 : p.stations.length > 0 && R.length > 0) && Array.isArray(st.rows) && Array.isArray(d.findings), err.join('; '));
}

S_('Identity and editing');
{
  const S = store(); E.ops.applyTemplate(S, 'solder'); const p = S.project;
  const ids = [...p.stations, ...p.instances].map((o) => o.id);
  check('every station and component has a unique, well-formed id', new Set(ids).size === ids.length && ids.every((i) => /^[A-Z]{3}-[A-Z0-9]{9}$/.test(i)));
  const sid = p.stations[2].id, before = p.instances.filter((i) => i.station === sid).length;
  const nid = E.ops.duplicateStation(S, sid);
  const copy = S.project.instances.filter((i) => i.station === nid);
  check('duplicating a station copies its components with new identities', copy.length === before && copy.every((c) => !ids.includes(c.id)));
  const one = copy[0], w0 = E.model.world(S.project, one);
  E.ops.moveStation(S, nid, E.model.station(S.project, nid).x + 1000, 250);
  const w1 = E.model.world(S.project, E.model.byId(S.project, one.id));
  check('moving a station moves its components with it (world position follows)', Math.abs(w1.x - w0.x - 1000) < 1e-6 && Math.abs(w1.z - w0.z - 250) < 1e-6 && one.x === E.model.byId(S.project, one.id).x);
  const n0 = E.bom.rows(S.project).length; E.ops.removeStation(S, nid);
  check('removing a station removes its BOM lines and retires its ids', E.bom.rows(S.project).length < n0 && S.project.retired.includes(nid));
  check('undo restores it; redo removes it again', S.doUndo() && !!E.model.station(S.project, nid) && S.doRedo() && !E.model.station(S.project, nid));
  const a = E.ops.addComponent(S, 'lib-servo', { station: p.stations[0].id, x: 0, y: 900, z: 0 }), b = E.ops.addComponent(S, 'par-plate', { parent: a, x: 0, y: 160, z: 0 });
  let threw = false; try { E.ops.setInstance(S, a, { parent: b }); } catch (e) { threw = true; }
  check('a parent cycle is refused', threw && !E.model.byId(S.project, a).parent);
  const wa = E.model.world(S.project, E.model.byId(S.project, b)); E.ops.setInstance(S, a, { x: 500 });
  check('a child follows its parent', Math.abs(E.model.world(S.project, E.model.byId(S.project, b)).x - wa.x - 500) < 1e-6);
}

S_('Parametric geometry and BOM quantities');
{
  const S = store(); E.ops.applyTemplate(S, 'blank');
  const sid = E.ops.addStation(S, 'blank');
  const f = E.ops.addComponent(S, 'par-extrusion-frame', { station: sid }, { w: 1200, d: 800, h: 1500, profile: 45, levels: 3, mid: 1 });
  const g = E.parametric.generate(E.lib.get('par-extrusion-frame'), E.model.byId(S.project, f).params);
  check('extrusion frame: 6 uprights, 6 long and 6 short rails, 24 bracket sets, from the parameters', g.qty.upright.q === 6 && g.qty.long.q === 6 && g.qty.short.q === 6 && g.qty.bracket.q === 24 && g.qty.upright.src === 'geometry' && g.qty.tnut.src === 'template');
  check('cut list lengths subtract the profile at each end', g.cut.find((c) => c.key === 'long').len === 1110 && g.cut.find((c) => c.key === 'short').len === 710);
  const pl = E.ops.addComponent(S, 'par-plate', { station: sid, y: 1500 }, { w: 400, d: 300, h: 15, material: 'Aluminium', holes: [{ kind: 'rect', nx: 2, nz: 2, px: 300, pz: 200, dia: 9, type: 'through' }, { kind: 'circle', count: 6, pcd: 120, dia: 6.6, type: 'tapped', thread: 'M6' }] });
  const R = E.bom.rows(S.project), holes = R.find((r) => r.bomId === pl + '/holes'), fast = R.find((r) => r.bomId === pl + '/fasteners');
  check('plate with a 2 × 2 and a 6-hole circle pattern gives 10 holes (geometry) and 10 fasteners (rule)', holes.qty === 10 && holes.qtySrc === 'geometry' && fast.qty === 10 && fast.qtySrc === 'template');
  const blank = R.find((r) => r.bomId === pl + '/blank');
  const vol = 400 * 300 * 15 - 4 * Math.PI * 4.5 ** 2 * 15 - 6 * Math.PI * 3.3 ** 2 * 15, want = (vol / 1000 * 2.7 / 1000).toFixed(3);   /* holes subtracted */
  check('plate mass = (volume − holes) × nominal density, only when a material is given', blank.qtyBasis.includes('≈ ' + want + ' kg'), blank.qtyBasis + ' want ' + want);
  const noMat = E.parametric.generate(E.lib.get('par-plate'), { w: 400, d: 300, h: 15, material: '', holes: [] });
  check('with no material there is no mass', noMat.mass === null && /needs a material/.test(noMat.qty.blank.basis));
  E.ops.setInstance(S, pl, { params: { holes: [{ kind: 'rect', nx: 3, nz: 1, px: 100, dia: 9 }] } });
  check('changing the hole pattern updates the BOM at once', E.bom.rows(S.project).find((r) => r.bomId === pl + '/holes').qty === 3);
  const d = E.dfm.run(S.project);
  E.ops.setInstance(S, pl, { params: { holes: [{ kind: 'rect', nx: 2, nz: 1, px: 392, dia: 9 }] } });
  check('a hole 4 mm from the edge of Ø9 is flagged by the edge-distance screen', E.dfm.run(S.project).findings.some((x) => x.rule === 'MECH-020' && x.target.startsWith(pl)));
}

S_('No silent defaults');
{
  const S = store(); E.ops.applyTemplate(S, 'mw'); const R = E.bom.rows(S.project);
  const lines = R.filter((r) => r.level === 2);
  check('a line with no entered or derivable quantity stays null, marked missing', lines.some((r) => r.qty === null && r.qtySrc === 'missing'));
  check('every template quantity states its basis; non-parametric modules give 1 only to their principal item', lines.filter((r) => r.qtySrc === 'template').every((r) => r.qtyBasis && r.qtyBasis.length > 8) && lines.filter((r) => r.qtySrc === 'template' && !E.lib.get(r.comp).param).every((r) => /principal item/.test(r.qtyBasis) && E.lib.get(r.comp).parts[0].key === r.key));
  check('unknown costs stay null and are never summed as zero', lines.every((r) => r.cost === null && r.ext === null));
  const c = E.bom.costing(S.project, R);
  check('costing with no prices is reported incomplete, with the unpriced line count', !c.complete && c.unpriced === c.lines && c.subtotal === 0);
  const inst = S.project.instances.find((i) => i.comp === 'lib-gantry');
  E.ops.setInstance(S, inst.id, { bom: { disp: 'Buy as assembly', cost: 1000 } });
  const R2 = E.bom.rows(S.project), kids = R2.filter((r) => r.inst === inst.id && r.level === 2);
  check('lines inside an assembly bought whole are marked included and left off the PR', kids.every((r) => r.included) && !E.pr.state(S.project, R2).rows.some((r) => r.inst === inst.id && r.level === 2));
}

S_('SCM purchase requisition');
{
  const S = store(); E.ops.applyTemplate(S, 'cut'); const p = S.project;
  const cab = p.instances.find((i) => i.comp === 'lib-cabinet');
  E.ops.setLine(S, cab.id, 'cabinet', { disp: 'Buy', qty: 1, uom: 'pcs', mpn: '', supplier: 'Candidate A', cost: null });
  let st = E.pr.state(S.project);
  const row = st.rows.find((r) => r.bomId === cab.id + '/cabinet');
  check('an incomplete line lists exactly what is missing', ['Manufacturer part number', 'Technical specification', 'Unit price', 'Lead time', 'Quotation reference', 'Technical evidence'].every((x) => row.reasons.includes(x)) && !row.reasons.includes('Quantity'), row.reasons.join('|'));
  check('without header, review and complete lines the PR is not complete', !st.complete && st.blockers.some((b) => /Header/.test(b)) && st.blockers.some((b) => /review/.test(b)));
  const csv = E.pr.exportCSV(S.project, st);
  check('CSV is labelled DRAFT and neutralises formula injection', /DRAFT — PENDING/.test(csv) && E.pr.csvCell('=HYPERLINK("x")') === '"\'=HYPERLINK(""x"")"');
  const js = JSON.parse(E.pr.exportJSON(S.project, st));
  check('ERP JSON carries status DRAFT, stable BOM ids and open items', js.status === 'DRAFT' && js.lines.every((l) => typeof l.bomId === 'string') && js.lines.some((l) => l.reasons.length));
  check('printable PR escapes HTML', !/<script>/.test(E.pr.exportHTML(Object.assign({}, S.project, { meta: Object.assign({}, S.project.meta, { name: '<script>x</script>' }) }), st)));
  S.commit('scope', (q) => { q.pr.scope = p.stations[1].id; });
  check('a station-scoped PR holds only that station\'s lines', E.pr.state(S.project).rows.every((r) => r.station === p.stations[1].id));
}

S_('Review invalidation');
{
  const S = store(); E.ops.applyTemplate(S, 'fiber');
  E.release.mark(S, 'bom', 'Design lead', 'EXT-APPROVAL-REF');
  check('a BOM review holds while the BOM is unchanged', E.release.status(S.project, 'bom') === 'reviewed');
  const i = S.project.instances.find((x) => x.comp === 'lib-laser'); E.ops.setLine(S, i.id, 'laser-source', { qty: 2 });
  check('changing a BOM quantity invalidates the BOM review', /invalidated/.test(E.release.status(S.project, 'bom')));
}

S_('Import, migration and rejection');
{
  const legacy = { name: 'V8R5 legacy concept', customer: 'X', application: 'Mark', material: 'Steel', target: '600', revision: 'B', envelope: [1800, 1100, 2200], seq: 4,
    stations: [{ id: 'S001', type: 'mark', name: 'Mark', x: 0, z: 0 }],
    modules: [{ id: 'M001', kind: 'laser', name: 'Laser source module', w: 480, d: 400, h: 160, x: 0, y: 800, z: 0, r: 90, stationId: 'S001', parts: [{ qty: '1', cost: '12', part: 'TBD', vendor: 'V', notes: '' }] },
      { id: 'M002', kind: 'adapterplate', name: 'Adapter plate', w: 200, d: 150, h: 12, x: 0, y: 960, z: 0, r: 0 }, { id: 'M003', kind: 'mysteryKind', name: 'Unknown', w: 100, d: 100, h: 100, x: 0, y: 0, z: 0, r: 0 }] };
  const { project, report } = E.model.fromLegacy(legacy, E.lib);
  check('a V8R5 project imports: stations, modules and entered BOM data kept, stations re-linked', project.stations.length === 1 && project.instances.length === 3 && project.instances[0].station === project.stations[0].id && project.instances[0].lines['laser-source'].qty === 1 && project.instances[0].lines['laser-source'].cost === 12);
  check('rotation converts from degrees; unknown kinds are kept as custom envelopes and reported', Math.abs(project.instances[0].ry - Math.PI / 2) < 1e-9 && project.instances[2].comp === 'lib-custom' && report.unmapped.includes('mysteryKind'));
  check('the imported project validates', E.model.validate(project).length === 0, E.model.validate(project).join(';'));
  const S = store(); let msg = '';
  try { S.replace(Object.assign(JSON.parse(JSON.stringify(project)), { instances: [{ id: 'bad id', comp: 'x' }] })); } catch (e) { msg = e.message; }
  check('a malformed project is rejected with reasons, and the current one is kept', /rejected/.test(msg) && S.project.instances.length === 0);
}

S_('Engineering package');
{
  check('CRC-32 of "123456789" is cbf43926 (ZIP writer)', E.pkg.crc32(new TextEncoder().encode('123456789')).toString(16) === 'cbf43926');
  const S = store(); E.ops.applyTemplate(S, 'cut'); const k = E.pkg.build(S.project);
  const st = k.manifest.items.map((x) => x.status);
  check('the manifest lists all 37 package documents, each generated, generated with open items, or not available with a reason', k.manifest.items.length === 37 && st.every((s) => ['generated', 'generated-with-open-items', 'not available'].includes(s)) && k.manifest.items.filter((x) => x.status === 'not available').every((x) => x.note.length > 5));
  check('every generated item has its file in the package; nothing unavailable has one', k.manifest.items.every((x) => (x.status === 'not available') === !x.file) && k.manifest.items.filter((x) => x.file).every((x) => k.files.some((f) => f.name === x.file)));
}

const fail = res.filter((r) => !r.ok).length;
console.log(`\n${res.length - fail} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);

/* TEAL Engineering OS — documents/build-package
 *
 * GENERATE COMPLETE MACHINE / STATION ENGINEERING PACKAGE: a ZIP of the documents this
 * release can genuinely produce from the project, and a manifest of all 37 package
 * items marking each as generated, generated-with-open-items, or not available (with the
 * reason). Nothing is padded: an unavailable document is listed, not faked.
 */
(function (E) {
  'use strict';
  /* minimal ZIP writer (stored, no compression) with CRC-32 */
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(b) { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
  function zip(files) {
    const enc = new TextEncoder(), parts = [], central = []; let off = 0;
    const u16 = (v) => [v & 255, (v >>> 8) & 255], u32 = (v) => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255];
    files.forEach((f) => {
      const name = enc.encode(f.name), data = typeof f.data === 'string' ? enc.encode(f.data) : f.data, crc = crc32(data);
      const head = [0x50, 0x4b, 3, 4, ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(name.length), ...u16(0)];
      parts.push(new Uint8Array(head), name, data);
      central.push(new Uint8Array([0x50, 0x4b, 1, 2, ...u16(20), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(name.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(off)]), name);
      off += head.length + name.length + data.length;
    });
    const csize = central.reduce((a, b) => a + b.length, 0);
    const end = new Uint8Array([0x50, 0x4b, 5, 6, 0, 0, 0, 0, ...u16(files.length), ...u16(files.length), ...u32(csize), ...u32(off), 0, 0]);
    return new Blob([...parts, ...central, end], { type: 'application/zip' });
  }
  const csv = (cols, rows) => [cols.map(E.pr.csvCell).join(','), ...rows.map((r) => r.map(E.pr.csvCell).join(','))].join('\r\n');
  const ITEMS = ['Customer URS', 'Technical specification', 'Equipment configuration', 'General assembly drawing', '3D model and project file', 'Equipment screenshots', 'Station interface drawing', 'Exploded assembly drawing',
    'Mechanical component drawings', 'Structural cut list', 'Mounting plate details', 'Fixture details', 'Detailed engineering BOM', 'Manufacturing BOM draft', 'Procurement BOM', 'SCM purchase requisition draft', 'Fabrication requirements',
    'Electrical architecture', 'Electrical load register', 'PLC I/O list', 'Pneumatic architecture', 'Cable and hose schedule', 'Optical configuration', 'Motion-axis register', 'Process sequence', 'Cycle-time and capacity estimates',
    'DFM and DFA report', 'DFMEA and PFMEA register', 'Assembly work instructions', 'Material readiness report', 'Machine costing', 'Application validation report', 'FAT and SAT test matrix', 'Safety validation requirements',
    'Engineering approval register', 'Open engineering issues', 'Revision history'];
  function build(p, opts) {
    opts = opts || {};
    const R = E.bom.rows(p), st = E.pr.state(p, R), d = E.dfm.run(p), c = E.bom.costing(p, R), files = [], man = {};
    const put = (item, name, data, status, note) => { if (name) files.push({ name, data }); man[item] = { status, file: name || null, note: note || '' }; };
    const missReq = E.model.REQ_FIELDS.filter(([k]) => !String(p.requirements[k] || '').trim());
    put('Customer URS', '01_URS_draft.csv', csv(['Requirement', 'Value'], E.model.REQ_FIELDS.map(([k, n]) => [n, p.requirements[k] || 'OPEN'])), missReq.length ? 'generated-with-open-items' : 'generated', missReq.length + ' requirements open');
    put('Equipment configuration', '03_configuration.csv', csv(['Station', 'Order', 'Type', 'X mm', 'Z mm', 'Components'], p.stations.map((s) => [s.name, s.order + 1, s.type, s.x, s.z, p.instances.filter((i) => i.station === s.id).length])), 'generated');
    put('3D model and project file', '05_project.teal-eos.json', JSON.stringify(p, null, 1), 'generated', 'Concept geometry (boxes and cylinders); not a CAD solid model');
    if (opts.png) put('Equipment screenshots', '06_view.png', opts.png, 'generated'); else put('Equipment screenshots', null, null, 'not available', 'No viewport capture supplied');
    const cut = []; p.instances.forEach((i) => { const g = E.parametric.generate(E.lib.get(i.comp), i.params); if (g) g.cut.forEach((r) => cut.push([i.id, i.name, r.name, r.section, r.len, r.qty])); });
    put('Structural cut list', cut.length ? '10_cut_list.csv' : null, cut.length ? csv(['Component', 'Name', 'Member', 'Section', 'Length mm', 'Qty'], cut) : null, cut.length ? 'generated' : 'not available', cut.length ? 'Before kerf and offcut allowance' : 'No parametric frames or bases');
    const holes = []; p.instances.filter((i) => i.comp === 'par-plate').forEach((i) => (i.params.holes || []).forEach((pt, k) => E.parametric.patternHoles(pt, +i.params.w, +i.params.d).forEach((h, j) => holes.push([i.id, k + 1, j + 1, h.x.toFixed(2), h.z.toFixed(2), h.dia == null ? 'MISSING' : h.dia, h.type, h.thread || '']))));
    put('Mounting plate details', holes.length ? '11_plate_hole_table.csv' : null, holes.length ? csv(['Plate', 'Pattern', 'Hole', 'X mm (from centre)', 'Z mm (from centre)', 'Ø mm', 'Type', 'Thread'], holes) : null, holes.length ? 'generated-with-open-items' : 'not available', holes.length ? 'Coordinates only; tolerances and thread specifications need verified inputs' : 'No plates with hole patterns');
    const bomCols = ['bomId', 'stationName', 'level', 'name', 'discipline', 'qty', 'qtySrc', 'qtyBasis', 'uom', 'makeBuy', 'disp', 'mpn', 'mfr', 'supplier', 'spec', 'material', 'drawing', 'rev', 'cost', 'ext', 'lead', 'coo', 'qual', 'included'];
    const missingQ = R.filter((r) => r.level === 2 && r.qty === null && !r.included).length;
    put('Detailed engineering BOM', '13_engineering_BOM.csv', csv(bomCols, R.map((r) => bomCols.map((k) => r[k]))), missingQ ? 'generated-with-open-items' : 'generated', missingQ + ' quantities missing');
    put('Procurement BOM', '15_procurement_BOM.csv', csv(['Item', 'MPN', 'Qty', 'Missing qty lines', 'UOM', 'Where used'], E.bom.aggregate(R).map((a) => [a.name, a.mpn, a.qty, a.missing, a.uom, a.where.join(' ')])), 'generated-with-open-items', 'Aggregated by part number, else by library line');
    put('SCM purchase requisition draft', '16_SCM_PR_DRAFT.csv', E.pr.exportCSV(p, st), st.complete ? 'generated' : 'generated-with-open-items', E.pr.LABEL);
    files.push({ name: '16_SCM_PR_DRAFT.json', data: E.pr.exportJSON(p, st) }, { name: '16_SCM_PR_DRAFT.html', data: E.pr.exportHTML(p, st) });
    const axes = p.instances.filter((i) => i.comp === 'par-servo-axis');
    put('Motion-axis register', axes.length ? '24_motion_axes.csv' : null, axes.length ? csv(['Axis', 'Station', 'Stroke mm', 'Speed mm/s', 'Acceleration mm/s²', 'Payload kg'], axes.map((i) => [i.id, (E.model.station(p, i.station) || {}).name || '', i.params.stroke, i.params.speed ?? 'OPEN', i.params.accel ?? 'OPEN', i.params.payload ?? 'OPEN'])) : null, axes.length ? 'generated-with-open-items' : 'not available', axes.length ? '' : 'No parametric servo axes modelled');
    put('Cable and hose schedule', p.connections.length ? '22_cable_hose_schedule.csv' : null, p.connections.length ? csv(['Route', 'Kind', 'From', 'Port', 'To', 'Port', 'Length m', 'Basis'], R.filter((r) => r.comp === 'route').map((r) => { const cn = p.connections.find((x) => x.id === r.bomId); return [r.bomId, cn.kind, cn.from.inst, cn.from.port, cn.to.inst, cn.to.port, r.qty, r.qtyBasis]; })) : null, p.connections.length ? 'generated-with-open-items' : 'not available', p.connections.length ? 'Straight-line lengths; no route path, bend radius or separation check' : 'No connections modelled');
    put('Process sequence', '25_station_sequence.csv', csv(['Order', 'Station', 'Type'], p.stations.slice().sort((a, b) => a.order - b.order).map((s, k) => [k + 1, s.name, s.type])), 'generated-with-open-items', 'Station order only; operation timing not modelled in this release');
    put('DFM and DFA report', '27_DFM_report.csv', csv(['Rule', 'Severity', 'Finding', 'Target', 'Evidence', 'Owner', 'Status', 'Revision'], d.findings.map((f) => [f.rule, f.severity, f.title, f.target, f.evidence, f.owner, f.status, f.rev])) + '\r\n\r\nNot checked:,' + d.unchecked.join('; '), 'generated', 'Screening; not proof of manufacturability or safety');
    put('Machine costing', '31_costing.json', JSON.stringify(Object.assign({ notice: c.complete ? 'All counted lines priced' : 'INCOMPLETE — partial total, not the equipment cost' }, c), null, 1), c.complete ? 'generated' : 'generated-with-open-items', c.unpriced + ' lines without a price');
    put('Engineering approval register', '35_approvals.csv', csv(['Review', 'Status', 'By', 'Reference', 'At'], Object.keys(p.reviews).map((k) => [k, E.release.status(p, k), p.reviews[k].by, p.reviews[k].ref, p.reviews[k].at])), 'generated', 'References to external approvals; not electronic signatures');
    put('Open engineering issues', '36_open_issues.csv', csv(['Source', 'Item', 'Issue'], [...d.findings.filter((f) => f.status !== 'closed').map((f) => ['DFM ' + f.rule, f.target, f.title]), ...st.open.map((r) => ['PR', r.bomId, r.reasons.join('; ')]), ...missReq.map(([, n]) => ['Requirement', n, 'open'])]), 'generated');
    put('Revision history', '37_revisions.csv', csv(['Revision', 'At', 'Note', 'Signature'], p.revisions.map((r) => [r.rev, r.at, r.note, r.sig])), 'generated');
    const NA = { 'Technical specification': 'Needs the reviewed requirements matrix (backlog)', 'General assembly drawing': 'Drawing generator not in this release (backlog P4)', 'Station interface drawing': 'Drawing generator not in this release', 'Exploded assembly drawing': 'Drawing generator not in this release; use the exploded view screenshot',
      'Mechanical component drawings': 'Drawing generator not in this release', 'Fixture details': 'Fixture designer workspace not in this release', 'Manufacturing BOM draft': 'MBOM restructuring not in this release', 'Fabrication requirements': 'Needs verified tolerances and finishes', 'Electrical architecture': 'Electrical studio not in this release (backlog P5)',
      'Electrical load register': 'Component power ratings are not recorded (no verified data)', 'PLC I/O list': 'Electrical studio not in this release', 'Pneumatic architecture': 'Pneumatic studio not in this release', 'Optical configuration': 'Optical studio not in this release (V8 legacy optics tab available)', 'Cycle-time and capacity estimates': 'Process simulation engine not in this release',
      'DFMEA and PFMEA register': 'Not in this release', 'Assembly work instructions': 'Assembly studio not in this release', 'Material readiness report': 'Material readiness tracking not in this release', 'Application validation report': 'Application engineering database not in this release', 'FAT and SAT test matrix': 'Not in this release', 'Safety validation requirements': 'Requires qualified safety engineering; not generated' };
    ITEMS.forEach((it) => { if (!man[it]) man[it] = { status: 'not available', file: null, note: NA[it] || 'Not in this release' }; });
    const manifest = { format: 'teal-eos-package/1', project: { id: p.id, name: p.meta.name, revision: p.meta.revision }, generated: new Date().toISOString(), notice: 'CONCEPT — not released for fabrication. Generated documents reflect the project as modelled; open items are listed in each.',
      counts: ITEMS.reduce((a, it) => { a[man[it].status] = (a[man[it].status] || 0) + 1; return a; }, {}), items: ITEMS.map((it, k) => Object.assign({ n: k + 1, item: it }, man[it])) };
    files.unshift({ name: '00_MANIFEST.json', data: JSON.stringify(manifest, null, 1) }, { name: '00_MANIFEST.csv', data: csv(['#', 'Document', 'Status', 'File', 'Note'], manifest.items.map((x) => [x.n, x.item, x.status, x.file || '', x.note])) });
    return { manifest, files, blob: typeof Blob !== 'undefined' ? zip(files) : null };
  }
  E.pkg = { build, zip, crc32, ITEMS };
})(globalThis.EOS = globalThis.EOS || {});

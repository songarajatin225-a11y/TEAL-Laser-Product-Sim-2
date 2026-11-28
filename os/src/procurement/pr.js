/* TEAL Engineering OS — procurement/pr
 *
 * Draft purchase requisitions for SCM from the BOM. Nothing is submitted anywhere:
 * every output is labelled DRAFT — PENDING ORGANISATIONAL AUTHORISATION.
 * Scopes: whole machine, one station, one discipline, selected lines, long-lead lines.
 */
(function (E) {
  'use strict';
  const DISPOSITIONS = ['Buy', 'Buy as assembly', 'External fabrication', 'Internal fabrication', 'Stock issue', 'Customer supplied', 'Included in another assembly', 'Excluded with justification'];
  const EXTERNAL = new Set(['Buy', 'Buy as assembly', 'External fabrication']);
  const HEADER = [['requester', 'Requester'], ['department', 'Department'], ['costCentre', 'Cost centre'], ['wbs', 'WBS'], ['location', 'Delivery location'], ['needDate', 'Required delivery date'],
    ['budgetRef', 'Budget reference'], ['priority', 'Priority'], ['justification', 'Justification'], ['reviewer', 'Reviewer'], ['approvalRef', 'Approval reference']];
  const LABEL = 'DRAFT — PENDING ORGANISATIONAL AUTHORISATION. Not a purchase order; not submitted to any ERP.';

  function scoped(p, R, scope) {
    scope = scope || 'all';
    const sel = new Set((p.pr && p.pr.selected) || []), longLead = Number((p.pr && p.pr.longLead) || 0) || null;
    return R.filter((r) => {
      if (r.level === 1 && r.disp !== 'Buy as assembly') return false;           /* assemblies go on a PR only when bought whole */
      if (r.included) return false;
      if (scope === 'all') return true;
      if (scope.startsWith('STN-')) return r.station === scope;
      if (scope.startsWith('disc:')) return r.discipline === scope.slice(5);
      if (scope === 'selected') return sel.has(r.bomId);
      if (scope === 'longlead') return longLead !== null && r.lead !== null && r.lead >= longLead;
      return true;
    });
  }
  function check(r, dupMpn) {
    const why = [], ext = EXTERNAL.has(r.disp);
    if (!r.disp) why.push('Disposition');
    if (ext) {
      if (r.qty === null || !(r.qty > 0)) why.push('Quantity');
      if (!r.uom) why.push('UOM');
      if (/^(ea|pcs|each)$/i.test(r.uom || '') && r.qty !== null && !Number.isInteger(r.qty)) why.push('Whole-unit quantity');
      if (!r.mpn) why.push('Manufacturer part number');
      if (r.disp === 'External fabrication' && !r.drawing) why.push('Drawing number');
      if (r.disp === 'External fabrication' && !r.rev) why.push('Drawing revision');
      if (!r.spec) why.push('Technical specification');
      if (!r.supplier) why.push('Supplier');
      if (r.cost === null) why.push('Unit price');
      if (r.lead === null) why.push('Lead time');
      if (!r.quote) why.push('Quotation reference');
      if (!r.evidence) why.push('Technical evidence');
      if (r.qtySrc === 'template') why.push('Quantity is a template estimate — confirm');
    } else if (r.disp && !r.why && r.disp !== 'Stock issue') why.push('Disposition justification');
    if (r.mpn && dupMpn.has(r.mpn)) why.push('Same part number on another line — aggregate or justify');
    return why;
  }
  function state(p, R) {
    R = R || E.bom.rows(p);
    const scope = (p.pr && p.pr.scope) || 'all', lines = scoped(p, R, scope);
    const seen = new Map(); lines.forEach((r) => { if (r.mpn) seen.set(r.mpn, (seen.get(r.mpn) || 0) + 1); });
    const dup = new Set([...seen].filter(([, k]) => k > 1).map(([m]) => m));
    const rows = lines.map((r) => Object.assign({}, r, { reasons: check(r, dup), external: EXTERNAL.has(r.disp) }));
    const h = (p.pr && p.pr.header) || {}, headerMissing = HEADER.filter(([k]) => !String(h[k] || '').trim()).map(([, n]) => n);
    const ext = rows.filter((r) => r.external), priced = ext.filter((r) => r.ext !== null);
    const review = E.release ? E.release.status(p, 'bom') : 'not reviewed';
    const blockers = [...headerMissing.map((x) => 'Header: ' + x), ...(review !== 'reviewed' ? ['Engineering review of the BOM: ' + review] : [])];
    return { scope, rows, open: rows.filter((r) => r.reasons.length), headerMissing, blockers, ext: ext.length, priced: priced.length,
      value: priced.reduce((a, r) => a + r.ext, 0), complete: !rows.some((r) => r.reasons.length) && !blockers.length && rows.length > 0, label: LABEL };
  }
  const csvCell = (v) => { let t = v == null ? '' : String(v); if (/^[=+\-@\t\r]/.test(t)) t = "'" + t; return /[",\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; };
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const COLS = [['bomId', 'Stable BOM id'], ['stationName', 'Station'], ['name', 'Description'], ['mpn', 'Part number'], ['mfr', 'Manufacturer'], ['spec', 'Technical specification'], ['drawing', 'Drawing'], ['rev', 'Revision'],
    ['qty', 'Quantity'], ['qtySrc', 'Quantity source'], ['uom', 'UOM'], ['supplier', 'Supplier'], ['quote', 'Quotation'], ['cost', 'Unit price'], ['ext', 'Extended price'], ['lead', 'Lead time (days)'], ['disp', 'Disposition'], ['evidence', 'Evidence'], ['reasons', 'Open items']];
  function exportCSV(p, st) {
    const h = p.pr.header, meta = [['TEAL SCM purchase requisition'], [LABEL], ['Project', p.meta.name], ['Project id', p.id], ['Revision', p.meta.revision], ['Scope', st.scope], ...HEADER.map(([k, n]) => [n, h[k] || '']), []];
    return [...meta.map((r) => r.map(csvCell).join(',')), COLS.map(([, n]) => csvCell(n)).join(','),
      ...st.rows.map((r) => COLS.map(([k]) => csvCell(k === 'reasons' ? r.reasons.join('; ') : r[k])).join(','))].join('\r\n');
  }
  function exportJSON(p, st, map) {
    map = map || Object.fromEntries(COLS.map(([k]) => [k, k]));      /* configurable field mapping for an ERP adapter */
    return JSON.stringify({ format: 'teal-eos-pr/1', status: 'DRAFT', notice: LABEL, project: { id: p.id, name: p.meta.name, revision: p.meta.revision }, header: p.pr.header, scope: st.scope,
      complete: st.complete, blockers: st.blockers, lines: st.rows.map((r) => Object.fromEntries(Object.entries(map).map(([k, to]) => [to, k === 'reasons' ? r.reasons : r[k] === undefined ? null : r[k]]))) }, null, 2);
  }
  function exportHTML(p, st) {
    const h = p.pr.header;
    return '<!doctype html><html><head><meta charset="utf-8"><title>TEAL SCM draft requisition</title><style>body{font:12px Inter,system-ui,sans-serif;margin:24px;color:#1d2226}h1{font-size:18px}.d{padding:8px 12px;background:#fff4d6;border:1px solid #e6c56b;border-radius:6px;font-weight:600}table{border-collapse:collapse;width:100%;margin-top:12px}th,td{border:1px solid #d7dee2;padding:4px 6px;text-align:left;vertical-align:top}th{background:#f0f4f5}.o{color:#b42318}</style></head><body>' +
      '<h1>TEAL SCM purchase requisition — ' + esc(p.meta.name) + '</h1><p class="d">' + esc(LABEL) + '</p><p>Project ' + esc(p.id) + ' · revision ' + esc(p.meta.revision) + ' · scope ' + esc(st.scope) + ' · generated ' + esc(new Date().toISOString()) + '</p>' +
      '<table>' + HEADER.map(([k, n]) => '<tr><th>' + esc(n) + '</th><td>' + esc(h[k] || '—') + '</td></tr>').join('') + '</table>' +
      '<table><tr>' + COLS.map(([, n]) => '<th>' + esc(n) + '</th>').join('') + '</tr>' + st.rows.map((r) => '<tr>' + COLS.map(([k]) => '<td' + (k === 'reasons' && r.reasons.length ? ' class="o"' : '') + '>' + esc(k === 'reasons' ? r.reasons.join('; ') : r[k] == null ? '—' : r[k]) + '</td>').join('') + '</tr>').join('') + '</table>' +
      (st.blockers.length ? '<p class="o">Blockers: ' + esc(st.blockers.join('; ')) + '</p>' : '') + '</body></html>';
  }
  const safeName = (s) => String(s || 'project').replace(/[^A-Za-z0-9._-]+/g, '_').slice(0, 60);
  E.pr = { DISPOSITIONS, EXTERNAL, HEADER, LABEL, scoped, state, exportCSV, exportJSON, exportHTML, csvCell, esc, safeName };
})(globalThis.EOS = globalThis.EOS || {});

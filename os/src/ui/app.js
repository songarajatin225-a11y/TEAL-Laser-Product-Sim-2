/* TEAL Engineering OS — ui/app: the common engineering layout.
 * Left: project / station / assembly tree and the component library.
 * Centre: the shared 3D viewport. Right: properties of the selection.
 * Bottom: requirements, BOM, cut list, DFM, costing, SCM requisition, release.
 * Every panel reads the one project in the store and re-renders on each change. */
(function (E) {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (v, d) => (v === null || v === undefined || v === '' ? '—' : Number.isFinite(+v) ? (+v).toLocaleString('en-IN', { maximumFractionDigits: d == null ? 2 : d }) : esc(v));
  const money = (v) => (v === null || v === undefined ? '—' : '₹' + (+v).toLocaleString('en-IN', { maximumFractionDigits: 0 }));
  let S, V, sel = null, selStation = null, tab = 'bom', libCat = '', libQ = '', bomFilter = { station: '', src: '' };

  function boot() {
    let storage = null; try { localStorage.setItem('eos-probe', '1'); localStorage.removeItem('eos-probe'); storage = localStorage; } catch (e) {}
    S = E.model.createStore(E.lib, storage);
    const had = S.load();
    E.app = { S, get V() { return V; }, select, render };
    layout();
    V = E.viewport.create($('#vp'), S, { onSelect: (id) => select(id, true), onMeasure: (m) => toast('Distance ' + (m.d).toFixed(1) + ' mm (between picked surface points; concept geometry)') });
    S.on(() => render());
    if (!had) openStart(); else render();
    keys();
  }
  function layout() {
    document.body.innerHTML = `
<header class="bar"><div class="brand"><b>TEAL</b><span>Engineering OS</span><em>V8R5 · Universal Design Platform</em></div>
  <div class="proj" id="proj"></div>
  <div class="acts"><button class="b" id="aStart" title="New project (Mode A / B / C)">New</button><button class="b" id="aUndo" title="Undo (Ctrl+Z)">Undo</button><button class="b" id="aRedo" title="Redo (Ctrl+Shift+Z)">Redo</button>
  <button class="b p" id="aPkg" title="GENERATE COMPLETE MACHINE / STATION ENGINEERING PACKAGE">Engineering package</button><button class="b" id="aExport">Export project</button><label class="b file">Import<input type="file" id="aImport" accept=".json,application/json" hidden></label>
  <a class="b ghost" id="aLegacy" href="legacy/TEAL_Laser_Engineering_OS_V8R5_2.html" target="_blank" rel="noopener" title="The original V8R5_2 application, unchanged: the four dedicated simulations, cutting, soldering, stations, routing and SCM (compatibility mode)">V8R5 legacy</a><button class="b ghost" id="aTheme" title="Light / dark">◐</button></div></header>
<div class="shell">
  <aside class="left"><div class="tabs2"><button data-l="tree" aria-pressed="true">Project</button><button data-l="lib" aria-pressed="false">Library</button></div><div id="leftBody"></div></aside>
  <main class="centre"><div class="tool" id="tool"></div><div id="vp" class="vp"></div><div class="status" id="status"></div></main>
  <aside class="right" id="props"></aside>
  <section class="bottom"><nav class="tabs" id="btabs"></nav><div class="bbody" id="bbody"></div></section>
</div><div id="modal" hidden></div><div id="toasts"></div>`;
    $('#aStart').onclick = openStart; $('#aUndo').onclick = () => S.doUndo(); $('#aRedo').onclick = () => S.doRedo();
    $('#aExport').onclick = () => download(E.pr.safeName(S.project.meta.name) + '.teal-eos.json', JSON.stringify(S.project, null, 2), 'application/json');
    $('#aImport').onchange = importFile;
    $('#aPkg').onclick = () => { let png = null; try { const u = V.png(1.5), b = atob(u.split(',')[1]); png = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) png[i] = b.charCodeAt(i); } catch (e) {}
      const k = E.pkg.build(S.project, { png }); const a = document.createElement('a'), u = URL.createObjectURL(k.blob); a.href = u; a.download = E.pr.safeName(S.project.meta.name) + '-engineering-package.zip'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 3000);
      const c = k.manifest.counts; toast('Package: ' + (c.generated || 0) + ' generated, ' + (c['generated-with-open-items'] || 0) + ' with open items, ' + (c['not available'] || 0) + ' not available (listed in the manifest).'); };
    $('#aTheme').onclick = () => { const r = document.documentElement, d = r.getAttribute('data-theme') === 'dark'; r.setAttribute('data-theme', d ? 'light' : 'dark'); };
    $$('.tabs2 button').forEach((b) => (b.onclick = () => { $$('.tabs2 button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); renderLeft(); }));
    toolbar();
  }
  function toolbar() {
    const views = ['iso', 'dimetric', 'front', 'rear', 'left', 'right', 'top'];
    $('#tool').innerHTML = `<div class="grp">${views.map((v) => `<button class="tb" data-view="${v}">${v[0].toUpperCase() + v.slice(1)}</button>`).join('')}<button class="tb" data-ortho aria-pressed="false">Ortho</button></div>
      <div class="grp"><select id="vMode" aria-label="Visual mode"><option value="photo">Photorealistic</option><option value="cad">Technical CAD</option><option value="xray">Internal anatomy (X-ray)</option><option value="wire">Wireframe</option></select>
      <label class="rng">Explode<input type="range" id="vExp" min="0" max="100" value="0"></label>
      <select id="vSec" aria-label="Section plane"><option value="">No section</option><option value="x">Section X</option><option value="y">Section Y</option><option value="z">Section Z</option></select><input type="range" id="vSecV" min="0" max="100" value="50" aria-label="Section position" hidden>
      <button class="tb" id="vMeasure">Measure</button><button class="tb" id="vFit">Fit</button><button class="tb" id="vPng">PNG</button></div>`;
    $$('[data-view]').forEach((b) => (b.onclick = () => V.go(b.dataset.view)));
    $('[data-ortho]').onclick = (e) => { const on = e.currentTarget.getAttribute('aria-pressed') !== 'true'; e.currentTarget.setAttribute('aria-pressed', String(on)); V.setOrtho(on); };
    $('#vMode').onchange = (e) => V.setMode(e.target.value);
    $('#vExp').oninput = (e) => V.setExplode(e.target.value);
    $('#vSec').onchange = (e) => { $('#vSecV').hidden = !e.target.value; V.setSection(e.target.value, $('#vSecV').value / 100); };
    $('#vSecV').oninput = (e) => V.setSection($('#vSec').value, e.target.value / 100);
    $('#vMeasure').onclick = () => { V.startMeasure(); toast('Measure: click two points on the model'); };
    $('#vFit').onclick = () => V.fit();
    $('#vPng').onclick = () => { const u = V.png(2); const a = document.createElement('a'); a.href = u; a.download = E.pr.safeName(S.project.meta.name) + '-view.png'; a.click(); };
  }

  /* ---- start: three entry modes ---------------------------------------------------- */
  function openStart() {
    const T = E.stations.EQ;
    modal(`<h2>New engineering project</h2><p class="m">All three entry points use the same library, geometry, BOM, DFM and procurement engines.</p>
      <div class="modes"><section><h3>A · Configure existing equipment</h3><div class="cards">${Object.entries(T).filter(([k]) => k !== 'blank').map(([k, t]) => `<button class="card" data-tpl="${k}"><b>${esc(t.n)}</b><span>${esc(t.platform)} · ${t.stations.length} stations</span></button>`).join('')}</div></section>
      <section><h3>B · Build from standard stations</h3><p class="m">Start empty, then add stations from the Project panel (load, align, process, inspect, unload …).</p><button class="b p" data-tpl="blank" data-mode="B">Start a station line</button></section>
      <section><h3>C · Build from scratch</h3><p class="m">A blank canvas: one blank station, then components, frames, plates and fixtures from the library.</p><button class="b p" data-scratch>Blank engineering canvas</button></section>
      <section><h3>Import</h3><p class="m">A TEAL EOS project (.json), or a V8R5 Custom Machine Builder project (teal-custom-concept-v1). The browser's saved V8R5 concept can be imported directly.</p><button class="b" data-legacy-local>Import saved V8R5 concept from this browser</button></section></div>`);
    $$('[data-tpl]').forEach((b) => (b.onclick = () => { E.ops.applyTemplate(S, b.dataset.tpl); if (b.dataset.mode) S.commit('mode', (p) => { p.meta.mode = 'B'; }); closeModal(); V.fit(); }));
    $('[data-scratch]').onclick = () => { E.ops.applyTemplate(S, 'blank'); E.ops.addStation(S, 'blank'); closeModal(); V.fit(); };
    $('[data-legacy-local]').onclick = () => { let x = null; try { x = JSON.parse(localStorage.getItem('teal-custom-concept-v1') || 'null'); } catch (e) {} if (!x) return toast('No saved V8R5 concept in this browser.'); importLegacy(x); };
  }
  function importLegacy(x) { try { const { project, report } = E.model.fromLegacy(x, E.lib); S.replace(project, 'import V8R5'); closeModal(); V.fit(); toast(`Imported ${report.instances} modules, ${report.stations} stations, ${report.lines} BOM lines${report.unmapped.length ? '; kept as custom: ' + report.unmapped.join(', ') : ''}`); } catch (e) { toast('Import failed: ' + e.message); } }
  function importFile(e) {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return; if (f.size > 25e6) return toast('File larger than 25 MB rejected.');
    f.text().then((t) => { let x; try { x = JSON.parse(t); } catch (err) { return toast('Not valid JSON.'); } if (x && x.schema === E.model.SCHEMA) { try { S.replace(x, 'import project'); closeModal(); V.fit(); toast('Project imported.'); } catch (err) { toast(err.message); } } else importLegacy(x); });
  }

  /* ---- render everything ----------------------------------------------------------- */
  function render() {
    const p = S.project;
    $('#proj').innerHTML = `<input id="pName" value="${esc(p.meta.name)}" aria-label="Project name"><span class="chip">${esc(p.meta.template)}</span><span class="chip">Mode ${esc(p.meta.mode)}</span><span class="chip">Rev ${esc(p.meta.revision)}</span>`;
    $('#pName').onchange = (e) => S.commit('rename', (q) => { q.meta.name = e.target.value.slice(0, 120); q.machine.name = q.meta.name; });
    $('#aUndo').disabled = !S.undo.length; $('#aRedo').disabled = !S.redo.length;
    renderLeft(); renderProps(); renderBottom(); renderStatus();
  }
  function renderStatus() {
    const p = S.project, R = E.bom.rows(p), c = E.bom.costing(p, R), d = E.dfm.run(p);
    const miss = R.filter((r) => r.level === 2 && r.qty === null && !r.included).length;
    $('#status').innerHTML = `<span>${p.stations.length} stations · ${p.instances.length} components · ${R.length} BOM lines</span><span class="${miss ? 'warn' : ''}">${miss} quantities missing</span><span class="${c.complete ? '' : 'warn'}">Cost ${c.complete ? 'complete' : 'incomplete: ' + c.priced + ' of ' + c.lines + ' lines priced'}</span><span>${d.findings.length} DFM findings</span><span>BOM review: ${esc(E.release.status(p, 'bom'))}</span><span class="concept">CONCEPT — not released for fabrication</span>`;
  }

  /* ---- left: tree and library ------------------------------------------------------ */
  function renderLeft() {
    const lib = $('.tabs2 [data-l="lib"]').getAttribute('aria-pressed') === 'true';
    const B = $('#leftBody'), p = S.project;
    if (lib) {
      const list = E.lib.search(libQ, libCat);
      B.innerHTML = `<input class="srch" id="libQ" placeholder="Search ${E.lib.all().length} components" value="${esc(libQ)}"><select id="libCat"><option value="">All categories</option>${E.lib.cats.map((c) => `<option ${c === libCat ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>
        <p class="m">Adds to ${selStation ? esc((E.model.station(p, selStation) || {}).name) : 'the machine level'}. Select a station in the Project tab to add there.</p>
        <div class="libl">${list.map((c) => `<button class="li" data-add="${c.id}" title="${esc(c.cat)} · ${esc(c.makeBuy)}"><span class="sw" style="background:#${c.color.toString(16).padStart(6, '0')}"></span><b>${esc(c.name)}</b><i>${c.param ? 'parametric' : esc(c.cat)}</i></button>`).join('')}</div>`;
      $('#libQ').oninput = (e) => { libQ = e.target.value; const pos = e.target.selectionStart; renderLeft(); const q = $('#libQ'); q.focus(); q.setSelectionRange(pos, pos); };
      $('#libCat').onchange = (e) => { libCat = e.target.value; renderLeft(); };
      $$('[data-add]').forEach((b) => (b.onclick = () => { const st = selStation && E.model.station(p, selStation); const id = E.ops.addComponent(S, b.dataset.add, { station: st ? st.id : null, x: 0, y: st ? 820 : 0, z: 0 }); select(id); }));
      return;
    }
    const types = E.stations.types();
    const items = (sid) => p.instances.filter((i) => (i.station || null) === sid && !i.parent);
    const node = (i, depth) => `<button class="tr${i.id === sel ? ' on' : ''}" data-sel="${i.id}" style="padding-left:${10 + depth * 14}px"><span>${esc(i.name)}</span><i>${esc(i.id.slice(4))}</i></button>` + p.instances.filter((c) => c.parent === i.id).map((c) => node(c, depth + 1)).join('');
    const stations = p.stations.slice().sort((a, b) => a.order - b.order);
    B.innerHTML = `<div class="addst"><select id="stType" aria-label="Station type">${types.map((t) => `<option value="${t}">${esc(E.stations.ST[t].n)}</option>`).join('')}</select><button class="b p" id="stAdd">Add station</button></div>
      <div class="tree">${stations.map((s, k) => `<div class="st${s.id === selStation ? ' on' : ''}"><button class="sth" data-st="${s.id}"><b>${k + 1}. ${esc(s.name)}</b><i>${items(s.id).length}</i></button>${s.id === selStation ? items(s.id).map((i) => node(i, 1)).join('') : ''}</div>`).join('')}
      <div class="st${selStation === null ? ' on' : ''}"><button class="sth" data-st=""><b>Machine level</b><i>${items(null).length}</i></button>${selStation === null ? items(null).map((i) => node(i, 1)).join('') : ''}</div></div>`;
    $('#stAdd').onclick = () => { const id = E.ops.addStation(S, $('#stType').value); selStation = id; V.fit(); };
    $$('[data-st]').forEach((b) => (b.onclick = () => { selStation = b.dataset.st || null; sel = null; V.select(null); render(); }));
    $$('[data-sel]').forEach((b) => (b.onclick = () => select(b.dataset.sel)));
  }
  function select(id, fromViewport) {
    sel = id || null; const i = sel && E.model.byId(S.project, sel);
    if (i) { let n = i; while (n.parent) n = E.model.byId(S.project, n.parent) || {}; selStation = n.station || null; }
    if (!fromViewport && V) V.select(sel);
    render();
  }

  /* ---- right: properties ------------------------------------------------------------ */
  function renderProps() {
    const P = $('#props'), p = S.project, i = sel && E.model.byId(p, sel);
    if (!i) {
      const st = selStation && E.model.station(p, selStation);
      if (st) { P.innerHTML = `<h3>Station</h3><p class="id">${esc(st.id)} · ${esc(st.type)}</p>
        <label>Name<input data-st-f="name" value="${esc(st.name)}"></label><div class="row3"><label>X mm<input type="number" data-st-f="x" value="${st.x}"></label><label>Z mm<input type="number" data-st-f="z" value="${st.z}"></label><label>Rot °<input type="number" data-st-f="ry" value="${+(st.ry * 180 / Math.PI).toFixed(2)}"></label></div>
        <div class="row3"><label>Footprint W<input type="number" data-st-f="fw" value="${st.footprint[0]}"></label><label>Footprint D<input type="number" data-st-f="fd" value="${st.footprint[1]}"></label><label>Owner<input data-st-f="owner" value="${esc(st.owner)}"></label></div>
        <div class="btns"><button class="b" id="stDup">Duplicate station</button><button class="b" id="stIso">Isolate</button><button class="b" id="stUp">Move earlier</button><button class="b danger" id="stDel">Remove</button></div>
        <p class="m">Moving the station moves every component in it; their local positions are unchanged.</p>`;
        $$('[data-st-f]').forEach((f) => (f.onchange = () => { const k = f.dataset.stF, v = f.value; S.commit('edit station', (q) => { const s = E.model.station(q, st.id); if (k === 'name' || k === 'owner') s[k] = v.slice(0, 120); else if (k === 'ry') s.ry = (+v || 0) * Math.PI / 180; else if (k === 'fw' || k === 'fd') s.footprint[k === 'fw' ? 0 : 1] = Math.max(100, +v || 100); else if (Number.isFinite(+v)) s[k] = +v; }); }));
        $('#stDup').onclick = () => { selStation = E.ops.duplicateStation(S, st.id); V.fit(); };
        $('#stIso').onclick = (e) => { const on = V.isolate !== st.id; V.setIsolate(on ? st.id : null); e.target.textContent = on ? 'Show all' : 'Isolate'; };
        $('#stUp').onclick = () => { const ord = p.stations.slice().sort((a, b) => a.order - b.order).map((s) => s.id), k = ord.indexOf(st.id); if (k > 0) { [ord[k - 1], ord[k]] = [ord[k], ord[k - 1]]; E.ops.setStationOrder(S, ord); } };
        $('#stDel').onclick = () => { if (confirm('Remove ' + st.name + ' and its components?')) { E.ops.removeStation(S, st.id); selStation = null; } };
        return; }
      P.innerHTML = `<h3>Properties</h3><p class="m">Select a component in the viewport or the tree. Shift-drag a component in the viewport to move it on the floor plane (10 mm snap).</p><h3>Machine</h3><p class="id">${esc(p.machine.id)}</p><p class="m">${esc(p.hierarchy.enterprise)} → ${esc(p.hierarchy.family || '—')} → ${esc(p.hierarchy.platform || '—')} → ${esc(p.meta.name)}</p>`;
      return;
    }
    const c = E.lib.get(i.comp), w = E.model.world(p, i), geo = E.parametric.generate(c, i.params);
    const prm = (c.params || []).filter((q) => !q.pattern).map((q) => q.opts ? `<label>${esc(q.n)}<select data-prm="${q.k}">${q.opts.map((o) => `<option ${String(i.params[q.k]) === String(o) ? 'selected' : ''}>${o}</option>`).join('')}</select></label>` : `<label>${esc(q.n)}${q.u ? ' (' + esc(q.u) + ')' : ''}<input ${q.text ? '' : 'type="number" step="any"'} data-prm="${q.k}" value="${esc(i.params[q.k] == null ? '' : i.params[q.k])}"></label>`).join('');
    const holes = c.param === 'plate' ? holeEditor(i) : '';
    const R = E.bom.rows(p).filter((r) => r.inst === i.id && r.level === 2);
    P.innerHTML = `<h3>${esc(i.name)}</h3><p class="id">${esc(i.id)} · ${esc(c.id)} rev ${esc(c.rev)} · ${esc(c.cat)} · ${esc(c.makeBuy)}</p>
      <label>Name<input data-f="name" value="${esc(i.name)}"></label>
      <div class="row3"><label>X<input type="number" data-f="x" value="${i.x}"></label><label>Y<input type="number" data-f="y" value="${i.y}"></label><label>Z<input type="number" data-f="z" value="${i.z}"></label></div>
      <div class="row3"><label>Rot Y °<input type="number" data-f="ry" value="${+(i.ry * 180 / Math.PI).toFixed(2)}"></label><label>Station<select data-f="station"><option value="">Machine level</option>${p.stations.map((s) => `<option value="${s.id}" ${s.id === i.station ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></label><label>Parent<select data-f="parent"><option value="">—</option>${p.instances.filter((q) => q.id !== i.id && q.station === i.station).map((q) => `<option value="${q.id}" ${q.id === i.parent ? 'selected' : ''}>${esc(q.name)}</option>`).join('')}</select></label></div>
      <p class="m">Local coordinates (mm). World: ${w.x.toFixed(0)}, ${w.y.toFixed(0)}, ${w.z.toFixed(0)}.</p>
      <h4>Geometry parameters</h4><div class="grid2">${prm}</div>${holes}
      ${geo && geo.cut.length ? `<h4>Cut list</h4><table class="t">${geo.cut.map((r) => `<tr><td>${esc(r.name)}</td><td>${r.qty} ×</td><td>${fmt(r.len, 0)} mm</td><td>${esc(r.section)}</td></tr>`).join('')}</table>` : ''}
      <h4>Assembly procurement</h4><div class="grid2"><label>Disposition<select data-bom="disp"><option value="">— per line —</option><option ${i.bom.disp === 'Buy as assembly' ? 'selected' : ''}>Buy as assembly</option></select></label><label>Assembly unit cost ₹<input type="number" data-bom="cost" value="${i.bom.cost == null ? '' : i.bom.cost}"></label></div>
      <h4>BOM lines (${R.length})</h4><div class="lines">${R.map((r) => `<button class="ln" data-line="${esc(r.key)}"><span>${esc(r.name)}</span><b class="q ${r.qtySrc}">${r.qty === null ? 'qty ?' : fmt(r.qty, 3) + ' ' + esc(r.uom)}</b><i>${r.qtySrc}${r.included ? ' · included' : ''}</i></button>`).join('')}</div>
      <h4>Library record</h4><table class="t">${[['Manufacturer', c.mfr], ['MPN', c.mpn], ['Mass', c.mass], ['Material', i.params.material || c.material], ['Drawing', c.drawing], ['Datasheet', c.datasheet], ['Approval', c.approval], ['Source', c.source]].map(([k, v]) => `<tr><td>${k}</td><td>${v == null || v === '' ? '<span class="unk">not recorded</span>' : esc(v)}</td></tr>`).join('')}</table>
      <div class="btns"><button class="b" id="cFocus">Focus</button><button class="b" id="cDup">Duplicate</button><button class="b danger" id="cDel">Delete</button></div>`;
    $$('[data-f]').forEach((f) => (f.onchange = () => { const k = f.dataset.f, v = f.value; try { E.ops.setInstance(S, i.id, { [k]: k === 'ry' ? (+v || 0) * Math.PI / 180 : v }); } catch (e) { toast(e.message); render(); } }));
    $$('[data-prm]').forEach((f) => (f.onchange = () => { const q = (c.params || []).find((x) => x.k === f.dataset.prm); const v = q && q.text ? f.value : f.value === '' ? null : +f.value; if (!q.text && v !== null && !Number.isFinite(v)) return toast('Not a number'); if (['w', 'd', 'h'].includes(q.k) && !(v > 0)) return toast('Dimensions must be greater than zero'); E.ops.setInstance(S, i.id, { params: { [q.k]: v } }, 'edit parameter'); }));
    $$('[data-bom]').forEach((f) => (f.onchange = () => E.ops.setInstance(S, i.id, { bom: { [f.dataset.bom]: f.dataset.bom === 'cost' ? (f.value === '' ? null : +f.value) : f.value } }, 'edit assembly procurement')));
    $$('[data-line]').forEach((b) => (b.onclick = () => lineEditor(i.id, b.dataset.line)));
    $('#cFocus').onclick = () => V.focus(i.id); $('#cDup').onclick = () => select(E.ops.duplicateComponent(S, i.id)); $('#cDel').onclick = () => { E.ops.removeComponent(S, i.id); select(null); };
    $$('[data-hole]').forEach((f) => (f.onchange = () => { const [k, key] = f.dataset.hole.split('.'); const hs = JSON.parse(JSON.stringify(i.params.holes || [])); hs[k][key] = ['kind', 'type', 'thread'].includes(key) ? f.value : (f.value === '' ? null : +f.value); E.ops.setInstance(S, i.id, { params: { holes: hs } }, 'edit hole pattern'); }));
    const hAdd = $('#hAdd'); if (hAdd) hAdd.onclick = () => { const hs = JSON.parse(JSON.stringify(i.params.holes || [])); hs.push({ kind: 'rect', nx: 2, nz: 2, px: Math.round(i.params.w * 0.7), pz: Math.round(i.params.d * 0.7), dia: null, type: 'through', thread: '' }); E.ops.setInstance(S, i.id, { params: { holes: hs } }, 'add hole pattern'); };
    $$('[data-hdel]').forEach((b) => (b.onclick = () => { const hs = (i.params.holes || []).filter((_, k) => k !== +b.dataset.hdel); E.ops.setInstance(S, i.id, { params: { holes: hs } }, 'remove hole pattern'); }));
  }
  function holeEditor(i) {
    const hs = i.params.holes || [];
    return `<h4>Hole patterns</h4>${hs.map((h, k) => `<div class="hole"><div class="row3"><label>Kind<select data-hole="${k}.kind"><option ${h.kind === 'rect' ? 'selected' : ''}>rect</option><option ${h.kind === 'circle' ? 'selected' : ''}>circle</option></select></label><label>Ø mm<input type="number" step="any" data-hole="${k}.dia" value="${h.dia == null ? '' : h.dia}"></label><label>Type<select data-hole="${k}.type">${['through', 'tapped', 'counterbore', 'countersink', 'locating'].map((t) => `<option ${h.type === t ? 'selected' : ''}>${t}</option>`).join('')}</select></label></div>
      ${h.kind === 'circle' ? `<div class="row3"><label>Count<input type="number" data-hole="${k}.count" value="${h.count || 4}"></label><label>PCD mm<input type="number" data-hole="${k}.pcd" value="${h.pcd || 100}"></label><label>Start °<input type="number" data-hole="${k}.start" value="${h.start || 0}"></label></div>` : `<div class="row3"><label>NX<input type="number" data-hole="${k}.nx" value="${h.nx || 1}"></label><label>NZ<input type="number" data-hole="${k}.nz" value="${h.nz || 1}"></label><label>Thread<input data-hole="${k}.thread" value="${esc(h.thread || '')}" placeholder="e.g. M6 (verify)"></label></div><div class="row3"><label>Pitch X<input type="number" data-hole="${k}.px" value="${h.px || 0}"></label><label>Pitch Z<input type="number" data-hole="${k}.pz" value="${h.pz || 0}"></label><label>Offset X<input type="number" data-hole="${k}.x0" value="${h.x0 || 0}"></label></div>`}<button class="b sm danger" data-hdel="${k}">Remove pattern</button></div>`).join('')}<button class="b sm" id="hAdd">Add hole pattern</button>`;
  }
  function lineEditor(id, key) {
    const p = S.project, i = E.model.byId(p, id), r = E.bom.rows(p).find((x) => x.bomId === id + '/' + key), d = i.lines[key] || {};
    const F = [['qty', 'Quantity (blank = use derived)', 'number'], ['uom', 'UOM'], ['mpn', 'Manufacturer part number'], ['mfr', 'Manufacturer'], ['spec', 'Technical specification'], ['material', 'Material'], ['drawing', 'Drawing number'], ['rev', 'Drawing revision'],
      ['supplier', 'Supplier'], ['quote', 'Quotation reference'], ['cost', 'Unit cost ₹', 'number'], ['lead', 'Lead time (days)', 'number'], ['coo', 'Country of origin'], ['evidence', 'Evidence / datasheet reference'], ['why', 'Disposition justification'], ['notes', 'Remarks']];
    modal(`<h2>${esc(r.name)}</h2><p class="id">${esc(r.bomId)} · ${esc(i.name)}</p><p class="m">Derived: ${r.qtySrc === 'manual' ? 'overridden by an entered value' : esc(r.qtySrc) + ' — ' + esc(r.qtyBasis)}</p>
      <div class="grid2"><label>Disposition<select data-ln="disp"><option value="">—</option>${E.pr.DISPOSITIONS.map((x) => `<option ${d.disp === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
      ${F.map(([k, n, t]) => `<label>${n}<input ${t ? 'type="number" step="any"' : ''} data-ln="${k}" value="${esc(d[k] == null ? '' : d[k])}"></label>`).join('')}</div>
      <p class="m">Part numbers, prices and lead times must come from a supplier quotation or datasheet. Nothing here is filled in automatically.</p><div class="btns"><button class="b p" id="lnSave">Save</button><button class="b" id="lnClose">Cancel</button></div>`);
    $('#lnClose').onclick = closeModal;
    $('#lnSave').onclick = () => { const patch = {}; $$('[data-ln]').forEach((f) => { const k = f.dataset.ln; patch[k] = f.type === 'number' ? (f.value === '' ? null : +f.value) : f.value.slice(0, 400); }); if (patch.qty !== null && !(patch.qty >= 0)) return toast('Quantity must be zero or more'); E.ops.setLine(S, id, key, patch); closeModal(); };
  }

  /* ---- bottom workspaces ------------------------------------------------------------ */
  const TABS = [['req', 'Requirements'], ['bom', 'Detailed BOM'], ['cut', 'Cut lists'], ['dfm', 'DFM / DFA'], ['cost', 'Costing'], ['pr', 'SCM requisition'], ['rel', 'Release & revisions'], ['matrix', 'Common features']];
  function renderBottom() {
    $('#btabs').innerHTML = TABS.map(([k, n]) => `<button data-tab="${k}" aria-selected="${k === tab}">${n}</button>`).join('');
    $$('#btabs button').forEach((b) => (b.onclick = () => { tab = b.dataset.tab; renderBottom(); }));
    const B = $('#bbody'), p = S.project; ({ req, bom, cut, dfm, cost, pr, rel, matrix })[tab](B, p);
  }
  function req(B, p) {
    const missing = E.model.REQ_FIELDS.filter(([k]) => !String(p.requirements[k] || '').trim());
    B.innerHTML = `<div class="split"><div class="grid3">${E.model.REQ_FIELDS.map(([k, n]) => `<label>${esc(n)}<input data-req="${k}" value="${esc(p.requirements[k])}"></label>`).join('')}</div>
      <div class="side"><h4>Preliminary URS</h4><p class="m">${E.model.REQ_FIELDS.length - missing.length} of ${E.model.REQ_FIELDS.length} requirements captured. Nothing is assumed for the rest.</p><ul class="miss">${missing.map(([, n]) => `<li>${esc(n)}</li>`).join('')}</ul><button class="b" id="ursDl">Download URS draft</button></div></div>`;
    $$('[data-req]').forEach((f) => (f.onchange = () => S.commit('requirement', (q) => { q.requirements[f.dataset.req] = f.value.slice(0, 400); })));
    $('#ursDl').onclick = () => download(E.pr.safeName(p.meta.name) + '-URS-draft.html', '<!doctype html><meta charset="utf-8"><title>URS draft</title><style>body{font:13px system-ui;margin:24px}td,th{border:1px solid #ccd;padding:4px 8px;text-align:left}table{border-collapse:collapse}</style><h1>Preliminary URS — ' + esc(p.meta.name) + '</h1><p><b>DRAFT</b> from captured inputs; blanks are open requirements, not assumptions.</p><table>' + E.model.REQ_FIELDS.map(([k, n]) => '<tr><th>' + esc(n) + '</th><td>' + (esc(p.requirements[k]) || '<i>OPEN</i>') + '</td></tr>').join('') + '</table>', 'text/html');
  }
  function bom(B, p) {
    let R = E.bom.rows(p);
    if (bomFilter.station) R = R.filter((r) => (r.station || '') === (bomFilter.station === 'M' ? '' : bomFilter.station) || (bomFilter.station === 'M' && !r.station));
    if (bomFilter.src) R = R.filter((r) => r.level === 1 || r.qtySrc === bomFilter.src);
    const agg = E.bom.aggregate(E.bom.rows(p));
    B.innerHTML = `<div class="fbar"><select id="bfS"><option value="">All stations</option>${p.stations.map((s) => `<option value="${s.id}" ${bomFilter.station === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}<option value="M" ${bomFilter.station === 'M' ? 'selected' : ''}>Machine level</option></select>
      <select id="bfQ"><option value="">All quantity sources</option>${['geometry', 'template', 'manual', 'missing'].map((s) => `<option ${bomFilter.src === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
      <button class="b" id="bomCsv">Export BOM CSV</button><span class="m">${R.length} lines shown · ${agg.length} aggregated standard items · click a line to highlight it in 3D</span></div>
      <div class="scroll"><table class="t big"><thead><tr><th>BOM id</th><th>Station</th><th>Description</th><th>Discipline</th><th>Qty</th><th>Source</th><th>UOM</th><th>Make/buy</th><th>Disposition</th><th>MPN</th><th>Supplier</th><th>Unit ₹</th><th>Ext ₹</th><th>Lead d</th><th>Qualification</th></tr></thead>
      <tbody>${R.slice(0, 1500).map((r) => `<tr class="${r.level === 1 ? 'asm' : ''}${r.included ? ' inc' : ''}" data-row="${esc(r.inst)}" data-key="${esc(r.key)}"><td class="id">${esc(r.bomId)}</td><td>${esc(r.stationName)}</td><td>${r.level === 2 ? '↳ ' : ''}${esc(r.name)}</td><td>${esc(r.discipline)}</td><td class="num">${r.qty === null ? '<span class="unk">?</span>' : fmt(r.qty, 3)}</td><td><span class="q ${r.qtySrc}" title="${esc(r.qtyBasis)}">${r.qtySrc}</span></td><td>${esc(r.uom)}</td><td>${esc(r.makeBuy)}</td><td>${esc(r.disp) || '—'}${r.included ? ' (included)' : ''}</td><td>${esc(r.mpn) || '<span class="unk">—</span>'}</td><td>${esc(r.supplier) || '—'}</td><td class="num">${money(r.cost)}</td><td class="num">${money(r.ext)}</td><td class="num">${fmt(r.lead, 0)}</td><td>${esc(r.qual || '')}</td></tr>`).join('')}</tbody></table></div>`;
    $('#bfS').onchange = (e) => { bomFilter.station = e.target.value; renderBottom(); };
    $('#bfQ').onchange = (e) => { bomFilter.src = e.target.value; renderBottom(); };
    $$('[data-row]').forEach((tr) => (tr.onclick = () => { select(tr.dataset.row); V.focus(tr.dataset.row); if (tr.dataset.key && tr.dataset.row && !tr.classList.contains('asm') && E.model.byId(S.project, tr.dataset.row)) lineEditor(tr.dataset.row, tr.dataset.key); }));
    $('#bomCsv').onclick = () => { const cols = ['bomId', 'stationName', 'level', 'name', 'discipline', 'qty', 'qtySrc', 'qtyBasis', 'uom', 'makeBuy', 'disp', 'mpn', 'mfr', 'supplier', 'spec', 'material', 'drawing', 'rev', 'cost', 'ext', 'lead', 'coo', 'qual', 'included'];
      download(E.pr.safeName(p.meta.name) + '-BOM.csv', [cols.join(','), ...E.bom.rows(p).map((r) => cols.map((k) => E.pr.csvCell(r[k])).join(','))].join('\r\n'), 'text/csv'); };
  }
  function cut(B, p) {
    const rows = [];
    p.instances.forEach((i) => { const c = E.lib.get(i.comp), g = E.parametric.generate(c, i.params); if (g) g.cut.forEach((r) => rows.push(Object.assign({ inst: i, comp: c }, r))); });
    const tot = {}; rows.forEach((r) => { const k = r.comp.name + ' · ' + r.section; tot[k] = (tot[k] || 0) + r.len * r.qty; });
    B.innerHTML = `<div class="split"><div class="scroll"><table class="t big"><thead><tr><th>Component</th><th>Station</th><th>Member</th><th>Section</th><th>Length mm</th><th>Qty</th><th>Total m</th></tr></thead><tbody>${rows.map((r) => `<tr data-row="${r.inst.id}"><td>${esc(r.inst.name)}</td><td>${esc((E.model.station(p, r.inst.station) || {}).name || 'Machine level')}</td><td>${esc(r.name)}</td><td>${esc(r.section)}</td><td class="num">${fmt(r.len, 0)}</td><td class="num">${r.qty}</td><td class="num">${fmt(r.len * r.qty / 1000, 3)}</td></tr>`).join('') || '<tr><td colspan="7">No parametric frames, bases or plates yet. Add one from the library.</td></tr>'}</tbody></table></div>
      <div class="side"><h4>Material totals (before kerf and offcut allowance)</h4><table class="t">${Object.entries(tot).map(([k, v]) => `<tr><td>${esc(k)}</td><td class="num">${fmt(v / 1000, 3)} m</td></tr>`).join('')}</table><p class="m">Candidate quantities from the generated geometry. Kerf, offcut and stock lengths are inputs still to be agreed with fabrication.</p></div></div>`;
    $$('[data-row]').forEach((tr) => (tr.onclick = () => { select(tr.dataset.row); V.focus(tr.dataset.row); }));
  }
  function dfm(B, p) {
    const d = E.dfm.run(p), by = { high: 0, medium: 0, low: 0 }; d.findings.forEach((f) => by[f.severity]++);
    B.innerHTML = `<div class="fbar"><span class="sev high">${by.high} high</span><span class="sev medium">${by.medium} medium</span><span class="sev low">${by.low} low</span><label class="m">Edge-distance screening factor <input type="number" step="0.1" id="edgeF" value="${d.settings.edgeFactor}" style="width:60px"> × Ø (confirm against your design standard)</label></div>
      <p class="m warnline">Screening only. No finding is not proof of manufacturability or safety. Not checked: ${esc(d.unchecked.join(' · '))}.</p>
      <div class="scroll"><table class="t big"><thead><tr><th>Rule</th><th>Severity</th><th>Finding</th><th>Target</th><th>Evidence</th><th>Owner</th><th>Status</th></tr></thead><tbody>${d.findings.slice(0, 800).map((f) => `<tr data-find="${esc(f.target.split(/[#.×/]/)[0])}"><td class="id">${f.rule}</td><td><span class="sev ${f.severity}">${f.severity}</span></td><td title="${esc(f.desc)}">${esc(f.title)}</td><td class="id">${esc(f.target)}</td><td>${esc(f.evidence)}</td>
        <td><input data-fo="${esc(f.id)}" value="${esc(f.owner)}" size="8"></td><td><select data-fs="${esc(f.id)}">${['open', 'in work', 'accepted risk', 'closed'].map((s) => `<option ${f.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select></td></tr>`).join('')}</tbody></table></div>`;
    $('#edgeF').onchange = (e) => S.commit('DFM setting', (q) => { q.dfmSettings = Object.assign({}, q.dfmSettings, { edgeFactor: Math.max(0, +e.target.value || 0) }); });
    $$('[data-find]').forEach((tr) => (tr.onclick = (ev) => { if (ev.target.closest('input,select')) return; const id = tr.dataset.find; if (E.model.byId(S.project, id)) { select(id); V.focus(id); } else if (E.model.station(S.project, id)) { selStation = id; sel = null; render(); } }));
    const setF = (id, k, v) => S.commit('finding', (q) => { q.findingState = q.findingState || {}; q.findingState[id] = Object.assign({}, q.findingState[id], { [k]: v.slice(0, 200) }); });
    $$('[data-fo]').forEach((f) => (f.onchange = () => setF(f.dataset.fo, 'owner', f.value))); $$('[data-fs]').forEach((f) => (f.onchange = () => setF(f.dataset.fs, 'status', f.value)));
  }
  function cost(B, p) {
    const c = E.bom.costing(p), q = p.costing || {};
    const F = [['engineering', 'Engineering hours ₹'], ['nre', 'NRE ₹'], ['fabrication', 'Fabrication ₹'], ['assembly', 'Assembly ₹'], ['software', 'Software integration ₹'], ['trials', 'Application trials ₹'], ['testing', 'Testing ₹'], ['installation', 'Installation ₹'], ['warranty', 'Warranty ₹'], ['contingency', 'Contingency %'], ['margin', 'Target gross margin %']];
    B.innerHTML = `<div class="split"><div><div class="kpis"><div><b>${money(c.subtotal)}</b><span>Priced material (${c.priced} of ${c.lines} lines)</span></div><div><b>${money(c.total)}</b><span>Total with entered costs</span></div><div><b>${c.price === null ? '—' : money(c.price)}</b><span>Indicative price (needs margin)</span></div><div class="${c.complete ? 'ok' : 'bad'}"><b>${c.complete ? 'Complete' : 'Incomplete'}</b><span>${c.unpriced} lines without a price</span></div></div>
      <p class="m warnline">${c.complete ? '' : 'Partial total: lines without a quantity or a price are not included and are not counted as zero. This is not the equipment cost.'}</p>
      <h4>By discipline (priced lines)</h4><table class="t">${Object.entries(c.byDisc).map(([k, v]) => `<tr><td>${esc(k)}</td><td class="num">${money(v)}</td></tr>`).join('') || '<tr><td>No priced lines yet</td></tr>'}</table>
      <h4>By station</h4><table class="t">${c.byStation.map((s) => `<tr><td>${esc(s.name)}</td><td class="num">${money(s.sum)}</td><td>${s.open} unpriced</td></tr>`).join('')}</table></div>
      <div class="side grid2">${F.map(([k, n]) => `<label>${n}<input type="number" step="any" data-cost="${k}" value="${q[k] == null ? '' : q[k]}"></label>`).join('')}</div></div>`;
    $$('[data-cost]').forEach((f) => (f.onchange = () => S.commit('costing input', (x) => { x.costing = Object.assign({}, x.costing, { [f.dataset.cost]: f.value === '' ? null : +f.value }); })));
  }
  function pr(B, p) {
    const st = E.pr.state(p), h = p.pr.header;
    B.innerHTML = `<div class="prtop"><div class="draft">${esc(E.pr.LABEL)}</div>
      <div class="fbar"><label>Scope <select id="prScope"><option value="all">Complete machine</option>${p.stations.map((s) => `<option value="${s.id}" ${st.scope === s.id ? 'selected' : ''}>Station: ${esc(s.name)}</option>`).join('')}${[...new Set(Object.values(E.bom.DISC))].map((d) => `<option value="disc:${esc(d)}" ${st.scope === 'disc:' + d ? 'selected' : ''}>Discipline: ${esc(d)}</option>`).join('')}<option value="longlead" ${st.scope === 'longlead' ? 'selected' : ''}>Long-lead items</option></select></label>
      <label>Long-lead ≥ <input type="number" id="prLL" value="${p.pr.longLead || ''}" style="width:70px"> days</label>
      <button class="b p" id="prGen">GENERATE PURCHASE REQUISITION TO SCM</button><button class="b" id="prCsv">CSV</button><button class="b" id="prJson">ERP JSON</button><button class="b" id="prHtml">Printable</button><button class="b" id="prMiss">Missing-input report</button></div>
      <div class="grid4">${E.pr.HEADER.map(([k, n]) => `<label>${n}<input data-prh="${k}" value="${esc(h[k] || '')}"></label>`).join('')}</div>
      <p class="m">${st.rows.length} lines in scope · ${st.ext} external · ${st.open.length} with open items · priced value ${money(st.value)} · ${st.complete ? '<b class="okc">ready for organisational review</b>' : '<b class="badc">not ready</b>: ' + esc(st.blockers.concat(st.open.length ? [st.open.length + ' lines incomplete'] : []).join('; '))}</p></div>
      <div class="scroll"><table class="t big"><thead><tr><th>BOM id</th><th>Description</th><th>Qty</th><th>UOM</th><th>Disposition</th><th>MPN</th><th>Supplier</th><th>Unit ₹</th><th>Lead</th><th>Open items</th></tr></thead><tbody>${st.rows.slice(0, 1500).map((r) => `<tr data-row="${esc(r.inst)}" data-key="${esc(r.key)}"><td class="id">${esc(r.bomId)}</td><td>${esc(r.name)}</td><td class="num">${r.qty === null ? '?' : fmt(r.qty, 3)}</td><td>${esc(r.uom)}</td><td>${esc(r.disp) || '<span class="unk">—</span>'}</td><td>${esc(r.mpn) || '—'}</td><td>${esc(r.supplier) || '—'}</td><td class="num">${money(r.cost)}</td><td class="num">${fmt(r.lead, 0)}</td><td class="open">${esc(r.reasons.join(' · '))}</td></tr>`).join('')}</tbody></table></div>`;
    $('#prScope').onchange = (e) => S.commit('PR scope', (q) => { q.pr.scope = e.target.value; });
    $('#prLL').onchange = (e) => S.commit('PR long-lead', (q) => { q.pr.longLead = e.target.value === '' ? null : +e.target.value; });
    $$('[data-prh]').forEach((f) => (f.onchange = () => S.commit('PR header', (q) => { q.pr.header[f.dataset.prh] = f.value.slice(0, 300); })));
    const nm = E.pr.safeName(p.meta.name) + '-PR-DRAFT';
    $('#prCsv').onclick = () => download(nm + '.csv', E.pr.exportCSV(p, st), 'text/csv');
    $('#prJson').onclick = () => download(nm + '.json', E.pr.exportJSON(p, st), 'application/json');
    $('#prHtml').onclick = () => download(nm + '.html', E.pr.exportHTML(p, st), 'text/html');
    $('#prGen').onclick = () => { download(nm + '.csv', E.pr.exportCSV(p, st), 'text/csv'); toast(st.complete ? 'Draft requisition generated for organisational review. Nothing was submitted.' : 'Draft generated with open items listed. It is not ready for SCM.'); };
    $('#prMiss').onclick = () => download(nm + '-missing.csv', ['BOM id,Description,Open items', ...st.open.map((r) => [r.bomId, r.name, r.reasons.join('; ')].map(E.pr.csvCell).join(','))].join('\r\n'), 'text/csv');
    $$('#bbody [data-row]').forEach((tr) => (tr.onclick = () => { if (E.model.byId(S.project, tr.dataset.row) && tr.dataset.key) lineEditor(tr.dataset.row, tr.dataset.key); }));
  }
  function rel(B, p) {
    const keys = ['bom', 'geometry', ...p.stations.map((s) => 'station:' + s.id)];
    B.innerHTML = `<div class="split"><div><h4>Reviews</h4><p class="m">A review records an external approval reference against what was reviewed. Any later change to that data invalidates it. These are references, not electronic signatures, and nothing here certifies safety, compliance or readiness for fabrication.</p>
      <table class="t">${keys.map((k) => { const r = p.reviews[k], s = E.release.status(p, k); return `<tr><td>${esc(k.startsWith('station:') ? 'Station ' + ((E.model.station(p, k.slice(8)) || {}).name || '') : k === 'bom' ? 'Engineering BOM' : 'Geometry')}</td><td class="${s === 'reviewed' ? 'okc' : 'badc'}">${esc(s)}</td><td>${r ? esc(r.by + ' · ' + r.ref + ' · ' + r.at.slice(0, 16)) : ''}</td><td><button class="b sm" data-rev="${esc(k)}">Record review</button></td></tr>`; }).join('')}</table></div>
      <div class="side"><h4>Revisions</h4><label>Revision<input id="revLbl" value="${esc(p.meta.revision)}"></label><label>Note<input id="revNote"></label><button class="b p" id="revSnap">Save revision snapshot</button>
      <table class="t">${p.revisions.slice().reverse().map((r, k) => `<tr><td>${esc(r.rev)}</td><td>${esc(r.at.slice(0, 16))}</td><td>${esc(r.note)}</td><td class="id">${esc(r.sig)}</td><td>${r.data ? `<button class="b sm" data-cmp="${p.revisions.length - 1 - k}">Compare</button>` : ''}</td></tr>`).join('')}</table><div id="cmpOut"></div></div></div>`;
    $$('[data-rev]').forEach((b) => (b.onclick = () => { const by = prompt('Reviewer name'); if (!by) return; const ref = prompt('External approval reference (e.g. document or ticket number)'); if (!ref) return; E.release.mark(S, b.dataset.rev, by, ref); }));
    $('#revLbl').onchange = (e) => S.commit('revision label', (q) => { q.meta.revision = e.target.value.slice(0, 12); });
    $('#revSnap').onclick = () => E.release.snapshot(S, $('#revNote').value);
    $$('[data-cmp]').forEach((b) => (b.onclick = () => { const old = JSON.parse(p.revisions[+b.dataset.cmp].data), d = E.release.compare(old, p); $('#cmpOut').innerHTML = `<p class="m">Since that snapshot: ${d.added.length} components added, ${d.removed.length} removed, ${d.changed.length} changed.</p><p class="id">${esc([...d.added.map((x) => '+' + x), ...d.removed.map((x) => '−' + x), ...d.changed.map((x) => '~' + x)].slice(0, 60).join('  '))}</p>`; }));
  }
  function matrix(B, p) {
    const caps = [['Component library', 'Same records for every machine'], ['Parametric frames / plates / hole patterns', 'Library parametric families'], ['Station builder', 'Add / duplicate / move / reorder / isolate'], ['3D viewport', 'Views, ortho, modes, explode, section, measure, PNG'],
      ['Geometry-linked BOM', 'Provenance, aggregation, no silent defaults'], ['Costing', 'Complete vs incomplete'], ['DFM / DFA screening', 'Rule ids, owners, status'], ['SCM requisition draft', 'Scopes, validation, CSV / JSON / printable'], ['Revision and review control', 'Snapshots, invalidation, compare'], ['Requirements → URS draft', '27 fields, open list']];
    const tpl = Object.keys(E.stations.EQ);
    B.innerHTML = `<p class="m">Every capability below is one shared implementation; templates only change which library components and stations a project starts with. Automated tests apply each template and run the BOM, PR and DFM engines on it (see TEST-RESULTS.md).</p>
      <div class="scroll"><table class="t big"><thead><tr><th>Capability</th><th>Scope</th>${tpl.map((t) => `<th>${esc(E.stations.EQ[t].n)}</th>`).join('')}</tr></thead><tbody>${caps.map(([c, s]) => `<tr><td>${esc(c)}</td><td>${esc(s)}</td>${tpl.map(() => '<td class="okc">✓</td>').join('')}</tr>`).join('')}</tbody></table></div>`;
  }

  /* ---- utilities ---------------------------------------------------------------------- */
  function download(name, text, type) { const u = URL.createObjectURL(new Blob([text], { type: type || 'text/plain' })), a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 2000); }
  function modal(html) { const m = $('#modal'); m.innerHTML = `<div class="mw" role="dialog" aria-modal="true"><button class="x" aria-label="Close">×</button>${html}</div>`; m.hidden = false; $('.x', m).onclick = closeModal; m.onclick = (e) => { if (e.target === m) closeModal(); }; }
  function closeModal() { const m = $('#modal'); m.hidden = true; m.innerHTML = ''; }
  function toast(t) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; $('#toasts').appendChild(d); setTimeout(() => { d.classList.add('go'); setTimeout(() => d.remove(), 220); }, 4200); }
  function keys() {
    document.addEventListener('keydown', (e) => {
      if (e.target.closest('input,textarea,select')) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? S.doRedo() : S.doUndo(); return; }
      if (e.key === 'Escape') { closeModal(); select(null); }
      if ((e.key === 'Delete' || e.key === 'Backspace') && sel) { E.ops.removeComponent(S, sel); select(null); }
      const v = { '1': 'iso', '2': 'front', '3': 'top', '4': 'right', '5': 'left', '6': 'rear' }[e.key]; if (v) V.go(v);
      if (e.key === 'f') V.fit(); if (e.key === 'd' && sel) select(E.ops.duplicateComponent(S, sel));
    });
  }
  E.ui = { boot };
  if (typeof document !== 'undefined') document.addEventListener('DOMContentLoaded', () => { if (!globalThis.EOS_NO_BOOT) boot(); });
})(globalThis.EOS = globalThis.EOS || {});

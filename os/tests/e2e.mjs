/* TEAL Engineering OS — browser tests (Playwright + Chromium) and application screenshots.
 *   node os/tests/e2e.mjs [--shots <dir>]     (PW_CHROMIUM=<path> to choose the browser) */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { mkdirSync } from 'node:fs';
import { join, normalize, extname } from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = normalize(join(new URL('.', import.meta.url).pathname, '..', '..'));
const SHOTS = (() => { const i = process.argv.indexOf('--shots'); return i > 0 ? process.argv[i + 1] : null; })();
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
const server = createServer(async (req, res) => { const p = normalize(join(ROOT, decodeURIComponent(req.url.split('?')[0]))); if (!p.startsWith(ROOT)) return res.writeHead(403).end();
  let body; try { body = await readFile(p); } catch { return res.writeHead(404).end(); } res.writeHead(200, { 'content-type': MIME[extname(p)] || 'application/octet-stream' }).end(body); });
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}/os/index.html`;
const browser = await chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});
const res = []; let sec = '';
const S_ = (n) => { sec = n; console.log('\n' + n); };
const check = (name, ok, detail = '') => { res.push({ sec, name, ok: !!ok, detail: ok ? '' : String(detail).slice(0, 300) }); console.log((ok ? '  ✓ ' : '  ✗ ') + name + (ok ? '' : '  — ' + String(detail).slice(0, 300))); };
async function page(opts = {}) {
  const p = await browser.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: SHOTS ? 2 : 1, acceptDownloads: true });
  p.errors = []; p.on('pageerror', (e) => p.errors.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') p.errors.push(m.text()); });
  if (opts.init) await p.addInitScript(opts.init);
  await p.goto(BASE); await p.waitForFunction(() => window.EOS && EOS.app && EOS.app.S);
  return p;
}
const shot = async (p, name) => { if (SHOTS) { await p.waitForTimeout(700); await p.screenshot({ path: join(SHOTS, name + '.png') }); } };

S_('Every equipment template in the UI');
for (const t of ['semi', 'pcb', 'fiber', 'mw', 'cut', 'solder', 'clean', 'line']) {
  const p = await page(); await p.click(`[data-tpl="${t}"]`); await p.waitForTimeout(400);
  const r = await p.evaluate(() => { const S = EOS.app.S, V = EOS.app.V; return { st: S.project.stations.length, gl: V.gl, meshes: V.stats().meshes, bomRows: document.querySelectorAll('#bbody tbody tr').length, status: document.getElementById('status').textContent }; });
  check(`${t}: stations built, rendered in WebGL, BOM table filled, no errors`, r.st > 0 && r.gl && r.meshes > 50 && r.bomRows > 20 && !p.errors.length, JSON.stringify(r) + p.errors.join('|'));
  if (t === 'solder' || t === 'cut' || t === 'line' || t === 'semi') await shot(p, 'template-' + t);
  await p.close();
}

S_('Blank station: the common engineering workflow');
{
  const p = await page(); await p.click('[data-scratch]'); await p.waitForTimeout(300);
  const r = await p.evaluate(() => {
    const S = EOS.app.S, E = EOS, sid = S.project.stations[0].id;
    const frame = E.ops.addComponent(S, 'par-extrusion-frame', { station: sid }, { w: 1200, d: 900, h: 900, profile: 45, levels: 2, mid: 1 });
    const plate = E.ops.addComponent(S, 'par-plate', { station: sid, y: 900 }, { w: 1100, d: 800, h: 20, material: 'Aluminium', holes: [{ kind: 'rect', nx: 4, nz: 3, px: 300, pz: 300, dia: 9, type: 'through' }] });
    const axis = E.ops.addComponent(S, 'par-servo-axis', { station: sid, parent: plate, y: 20 }, { w: 900, stroke: 600 });
    const fix = E.ops.addComponent(S, 'par-pneu-fixture', { station: sid, parent: axis, y: 80 });
    const src = E.ops.addComponent(S, 'lib-laser', { station: sid, x: -350, y: 920, z: 280 }), head = E.ops.addComponent(S, 'lib-head', { station: sid, y: 1300, z: -150 });
    const cab = E.ops.addComponent(S, 'lib-cabinet', { x: -1300 });
    const c1 = E.ops.connect(S, { inst: src, port: 'fiber' }, { inst: head, port: 'fiber' }, 'optical'), c2 = E.ops.connect(S, { inst: cab, port: 'mains' }, { inst: src, port: 'power' }, 'electrical');
    const R = E.bom.rows(S.project), holes = R.find((x) => x.bomId === plate + '/holes'), route = R.find((x) => x.bomId === c1);
    return { holes: holes.qty, route: route && route.qty, routeSrc: route && route.qtySrc, n: S.project.instances.length, frame, plate, axis, fix, sid };
  });
  check('frame, plate with a 4 × 3 hole pattern, servo axis, fixture, laser, head, cabinet and two routes', r.n === 7 && r.holes === 12 && r.route > 0 && r.routeSrc === 'geometry', JSON.stringify(r));
  const r2 = await p.evaluate((r) => { const S = EOS.app.S, E = EOS, w0 = E.model.world(S.project, E.model.byId(S.project, r.fix)); E.ops.setInstance(S, r.plate, { y: 1000 }); const w1 = E.model.world(S.project, E.model.byId(S.project, r.fix)); return { dy: w1.y - w0.y }; }, r);
  check('raising the plate raises the axis and the fixture mounted on it', Math.abs(r2.dy - 100) < 1e-6, JSON.stringify(r2));
  const r3 = await p.evaluate((r) => { const S = EOS.app.S, E = EOS, n0 = E.bom.rows(S.project).length; const nid = E.ops.duplicateStation(S, r.sid); const n1 = E.bom.rows(S.project).length; E.ops.moveStation(S, nid, 4000, 0); return { n0, n1, copy: S.project.instances.filter((i) => i.station === nid).length }; }, r);
  check('duplicating the station duplicates its BOM lines (routes stay with the original)', r3.copy === 6 && r3.n1 > r3.n0, JSON.stringify(r3));
  await p.evaluate((r) => { EOS.app.select(r.plate); }, r); await shot(p, 'blank-station-workflow');
  const r4 = await p.evaluate(() => { const S = EOS.app.S, E = EOS; E.release.mark(S, 'bom', 'Reviewer', 'REF-1'); const a = E.release.status(S.project, 'bom'); const pl = S.project.instances.find((i) => i.comp === 'par-plate'); E.ops.setInstance(S, pl.id, { params: { holes: [{ kind: 'rect', nx: 2, nz: 2, px: 300, pz: 300, dia: 9 }] } }); return { a, b: E.release.status(S.project, 'bom') }; });
  check('a recorded BOM review is invalidated when a hole pattern changes the BOM', r4.a === 'reviewed' && /invalidated/.test(r4.b), JSON.stringify(r4));
  check('no script errors in the workflow', !p.errors.length, p.errors.join(' | '));
  await p.close();
}

S_('Workspaces');
{
  const p = await page(); await p.click('[data-tpl="mw"]'); await p.waitForTimeout(300);
  for (const t of ['req', 'cut', 'dfm', 'cost', 'pr', 'rel', 'matrix']) { await p.click(`#btabs [data-tab="${t}"]`); await p.waitForTimeout(150); }
  check('all bottom workspaces render without errors', !p.errors.length, p.errors.join('|'));
  await p.click('#btabs [data-tab="pr"]'); await p.waitForTimeout(150); await shot(p, 'scm-requisition');
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#prCsv')]);
  const txt = await (await import('node:fs/promises')).readFile(await dl.path(), 'utf8');
  check('the SCM requisition CSV downloads, labelled DRAFT, with stable BOM ids and open items', /DRAFT — PENDING ORGANISATIONAL AUTHORISATION/.test(txt) && /CMP-[A-Z0-9]{9}\//.test(txt) && /Disposition/.test(txt));
  const [zp] = await Promise.all([p.waitForEvent('download'), p.click('#aPkg')]);
  const zpath = await zp.path(), { execFileSync } = await import('node:child_process');
  let listing = ''; try { listing = execFileSync('python3', ['-I', '-c', 'import sys,zipfile;z=zipfile.ZipFile(sys.argv[1]);assert z.testzip() is None;print("\\n".join(z.namelist()))', zpath]).toString(); } catch (e) { listing = 'ERR ' + e.message; }
  check('the engineering package downloads as a valid ZIP with its manifest, BOM, PR draft, DFM report and a viewport image', /00_MANIFEST\.json/.test(listing) && /13_engineering_BOM\.csv/.test(listing) && /16_SCM_PR_DRAFT\.csv/.test(listing) && /27_DFM_report\.csv/.test(listing) && /06_view\.png/.test(listing), listing.slice(0, 300));
  await p.click('#btabs [data-tab="dfm"]'); await p.waitForTimeout(150); await shot(p, 'dfm');
  await p.click('#btabs [data-tab="cost"]'); await p.waitForTimeout(150);
  check('costing says incomplete and does not show a total as the equipment cost', await p.evaluate(() => /Incomplete/.test(document.getElementById('bbody').textContent) && /not the equipment cost/.test(document.getElementById('bbody').textContent)));
  const sel = await p.evaluate(() => { document.querySelector('#btabs [data-tab="bom"]').click(); return true; });
  await p.waitForTimeout(150); await p.click('#bbody tbody tr.asm'); await p.waitForTimeout(150);
  check('clicking a BOM assembly row selects that component in 3D', await p.evaluate(() => !!EOS.app.V.sel && document.querySelector('#props h3').textContent.length > 0));
  for (const m of ['cad', 'xray', 'wire', 'photo']) await p.evaluate((m) => EOS.app.V.setMode(m), m);
  await p.evaluate(() => { EOS.app.V.setExplode(60); }); await shot(p, 'exploded');
  await p.evaluate(() => { EOS.app.V.setExplode(0); EOS.app.V.setSection('x', 0.5); }); await shot(p, 'section-x');
  await p.evaluate(() => { EOS.app.V.setSection(null); EOS.app.V.setMode('xray'); }); await shot(p, 'xray');
  await p.evaluate(() => { EOS.app.V.setMode('photo'); EOS.app.V.setOrtho(true); EOS.app.V.go('front'); }); await shot(p, 'ortho-front');
  check('visual modes, explode, section and orthographic views run on the same geometry without errors', !p.errors.length, p.errors.join('|'));
  await p.close();
}

S_('Import, persistence, fallback and cleanup');
{
  const legacy = { name: 'Saved V8R5 concept', envelope: [1800, 1100, 2200], seq: 3, stations: [{ id: 'S001', type: 'cut', name: 'Cutting', x: 0, z: 0 }],
    modules: [{ id: 'M001', kind: 'cutbed', name: 'Bed', w: 850, d: 650, h: 160, x: 0, y: 800, z: 0, r: 0, stationId: 'S001', parts: [{ qty: '1', cost: '', part: '', vendor: '' }] }, { id: 'M002', kind: 'cuthead', name: 'Head', w: 160, d: 180, h: 340, x: 0, y: 980, z: 0, r: 0, stationId: 'S001' }] };
  const p = await page({ init: (x) => { try { localStorage.setItem('teal-custom-concept-v1', JSON.stringify(x)); } catch (e) {} } });
  await p.evaluate((x) => { localStorage.setItem('teal-custom-concept-v1', JSON.stringify(x)); }, legacy);
  await p.click('[data-legacy-local]'); await p.waitForTimeout(300);
  const r = await p.evaluate(() => ({ n: EOS.app.S.project.instances.length, st: EOS.app.S.project.stations.length, tpl: EOS.app.S.project.meta.template, legacyKept: !!localStorage.getItem('teal-custom-concept-v1') }));
  check('the browser\'s saved V8R5 concept imports into the common model, and the original record is left untouched', r.n === 2 && r.st === 1 && r.tpl === 'legacy-v8r5' && r.legacyKept, JSON.stringify(r));
  await p.reload(); await p.waitForFunction(() => window.EOS && EOS.app && EOS.app.S); await p.waitForTimeout(300);
  check('the project persists across a reload (teal-eos-project-v1)', await p.evaluate(() => EOS.app.S.project.instances.length === 2 && !document.querySelector('#modal:not([hidden])')));
  const d = await p.evaluate(() => { try { EOS.app.V.dispose(); return 'ok'; } catch (e) { return e.message; } });
  check('the viewport disposes of its renderer, geometry and materials without error', d === 'ok', d);
  await p.close();
  const f = await page({ init: () => { delete window.WebGLRenderingContext; delete window.WebGL2RenderingContext; const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, o) { return /webgl/.test(k) ? null : g.call(this, k, o); }; } });
  await f.click('[data-tpl="fiber"]'); await f.waitForTimeout(400);
  const fr = await f.evaluate(() => ({ gl: EOS.app.V.gl, canvas: !!document.querySelector('.eos-fallback'), note: (document.querySelector('.eos-fbnote') || {}).textContent || '' }));
  check('without WebGL the software fallback draws the project\'s own geometry (plan and elevation)', !fr.gl && fr.canvas && /project geometry/.test(fr.note) && !f.errors.length, JSON.stringify(fr) + f.errors.join('|'));
  await shot(f, 'software-fallback'); await f.close();
}

S_('Large project');
{
  const p = await page(); await p.click('[data-tpl="line"]'); await p.waitForTimeout(300);
  const t = await p.evaluate(() => { const S = EOS.app.S, E = EOS, t0 = performance.now(); const ids = S.project.stations.map((s) => s.id); for (let k = 0; k < 3; k++) ids.forEach((id) => E.ops.duplicateStation(S, id)); const t1 = performance.now(); const R = E.bom.rows(S.project), d = E.dfm.run(S.project), t2 = performance.now(); return { st: S.project.stations.length, inst: S.project.instances.length, rows: R.length, edit: Math.round(t1 - t0), derive: Math.round(t2 - t1), meshes: EOS.app.V.stats().meshes }; });
  check(`28 stations, ${t.inst} components, ${t.rows} BOM lines: duplicate ${t.edit} ms, BOM + DFM ${t.derive} ms, ${t.meshes} meshes`, t.st === 28 && t.derive < 8000 && !p.errors.length, JSON.stringify(t));
  await shot(p, 'large-line'); await p.close();
}

await browser.close(); server.close();
const fail = res.filter((r) => !r.ok).length;
console.log(`\n${res.length - fail} passed, ${fail} failed`);
(await import('node:fs')).writeFileSync(join(ROOT, 'os/tests/last-e2e.json'), JSON.stringify({ at: new Date().toISOString(), results: res }, null, 1));
process.exit(fail ? 1 : 0);

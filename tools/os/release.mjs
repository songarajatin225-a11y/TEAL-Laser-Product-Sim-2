#!/usr/bin/env node
/* TEAL Engineering OS — release: build, examples, tests, screenshots, docs, ZIP.
 *   node tools/os/release.mjs --legacy <TEAL_Laser_Engineering_OS_V8R5_2.html>
 * Examples are produced by the engine itself (no hand-written outputs). Test results
 * are the captured output of the actual runs. */
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, existsSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { join, normalize } from 'node:path';
import vm from 'node:vm';
const ROOT = normalize(join(new URL('.', import.meta.url).pathname, '..', '..'));
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const LEG = arg('--legacy'); if (!LEG || !existsSync(LEG)) { console.error('usage: node tools/os/release.mjs --legacy <V8R5_2.html>'); process.exit(2); }
const REL = join(ROOT, 'dist/release'); rmSync(REL, { recursive: true, force: true }); mkdirSync(REL, { recursive: true });
/* 1. offline build */
execFileSync('node', [join(ROOT, 'tools/os/build.mjs'), '--legacy', LEG, '--out', 'dist/release'], { stdio: 'inherit' });
/* 2. examples from the engine */
const ctx = { console, Date, Math, JSON, TextEncoder, Blob }; ctx.globalThis = ctx; vm.createContext(ctx);
['core/model.js', 'library/components.js', 'geometry/parametric.js', 'library/stations.js', 'core/ops.js', 'manufacturing/bom.js', 'procurement/pr.js', 'validation/dfm.js', 'documents/package.js']
  .forEach((f) => vm.runInContext(readFileSync(join(ROOT, 'os/src', f), 'utf8'), ctx, { filename: f }));
const E = ctx.EOS, store = () => { const m = new Map(); return E.model.createStore(E.lib, { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }); };
const EX = join(REL, 'examples'); mkdirSync(EX, { recursive: true });
for (const t of E.stations.templates()) { const S = store(); E.ops.applyTemplate(S, t); writeFileSync(join(EX, `equipment-${t}.teal-eos.json`), JSON.stringify(S.project, null, 1)); }
/* blank custom machine, custom workstation, multi-station project */
{ const S = store(); E.ops.applyTemplate(S, 'blank'); E.ops.addStation(S, 'blank'); S.commit('name', (p) => { p.meta.name = 'Example blank custom machine'; }); writeFileSync(join(EX, 'example-blank-custom-machine.teal-eos.json'), JSON.stringify(S.project, null, 1)); }
let WS;
{ const S = store(); E.ops.applyTemplate(S, 'blank'); const sid = E.ops.addStation(S, 'blank', { name: 'Custom marking workstation' });
  S.commit('name', (p) => { p.meta.name = 'Example custom workstation'; p.meta.mode = 'C'; });
  E.ops.addComponent(S, 'par-welded-base', { station: sid }, { w: 1200, d: 900, h: 800, cross: 2 });
  const plate = E.ops.addComponent(S, 'par-plate', { station: sid, y: 800 }, { w: 1100, d: 800, h: 20, material: 'Aluminium', holes: [{ kind: 'rect', nx: 4, nz: 3, px: 300, pz: 300, dia: 9, type: 'through' }, { kind: 'circle', count: 6, pcd: 160, dia: 6.8, type: 'tapped', thread: 'M8 (verify)' }] });
  E.ops.addComponent(S, 'par-extrusion-frame', { station: sid, y: 820, z: -300 }, { w: 700, d: 260, h: 650, profile: 40, levels: 2, mid: 0 });
  const axis = E.ops.addComponent(S, 'par-servo-axis', { station: sid, parent: plate, y: 20, z: 120 }, { w: 900, stroke: 600 });
  E.ops.addComponent(S, 'par-pneu-fixture', { station: sid, parent: axis, y: 80 });
  const src = E.ops.addComponent(S, 'lib-laser', { station: sid, x: -380, y: 820, z: 280 }), head = E.ops.addComponent(S, 'lib-head', { station: sid, y: 1180, z: -200 });
  const cab = E.ops.addComponent(S, 'lib-cabinet', { x: -1300 });
  E.ops.connect(S, { inst: src, port: 'fiber' }, { inst: head, port: 'fiber' }, 'optical'); E.ops.connect(S, { inst: cab, port: 'mains' }, { inst: src, port: 'power' }, 'electrical');
  WS = S; writeFileSync(join(EX, 'example-custom-workstation.teal-eos.json'), JSON.stringify(S.project, null, 1)); }
{ const S = store(); E.ops.applyTemplate(S, 'line'); S.commit('name', (p) => { p.meta.name = 'Example multi-station line'; }); writeFileSync(join(EX, 'example-multi-station.teal-eos.json'), JSON.stringify(S.project, null, 1)); }
{ const p = WS.project, R = E.bom.rows(p), cols = ['bomId', 'stationName', 'level', 'name', 'discipline', 'qty', 'qtySrc', 'qtyBasis', 'uom', 'makeBuy', 'disp', 'mpn', 'supplier', 'cost', 'ext', 'lead', 'qual', 'included'];
  writeFileSync(join(EX, 'example-engineering-BOM.csv'), [cols.join(','), ...R.map((r) => cols.map((k) => E.pr.csvCell(r[k])).join(','))].join('\r\n'));
  const st = E.pr.state(p, R); writeFileSync(join(EX, 'example-SCM-PR-DRAFT.csv'), E.pr.exportCSV(p, st)); writeFileSync(join(EX, 'example-SCM-PR-DRAFT.json'), E.pr.exportJSON(p, st)); writeFileSync(join(EX, 'example-SCM-PR-DRAFT.html'), E.pr.exportHTML(p, st));
  const k = E.pkg.build(p); writeFileSync(join(EX, 'example-engineering-package.zip'), Buffer.from(await k.blob.arrayBuffer())); }
/* 3. tests, captured */
const run = (args, env) => { const r = spawnSync('node', args, { cwd: ROOT, env: Object.assign({}, process.env, env || {}), encoding: 'utf8', maxBuffer: 1 << 26 }); return { code: r.status, out: (r.stdout || '') + (r.stderr || '') }; };
const SH = join(REL, 'screenshots');
const u = run([join(ROOT, 'os/tests/unit.mjs')]), b = run([join(ROOT, 'os/tests/e2e.mjs'), '--shots', SH], { PW_CHROMIUM: process.env.PW_CHROMIUM || '/opt/pw-browsers/chromium' });
const sum = (o) => (o.match(/(\d+) passed, (\d+) failed/) || [, '?', '?']).slice(1);
const [up, uf] = sum(u.out), [bp, bf] = sum(b.out);
const md = `# Test results\n\nRun ${new Date().toISOString()} by \`tools/os/release.mjs\`. Node ${process.version}, Chromium (Playwright, SwiftShader WebGL).\n\n| Suite | Passed | Failed |\n|---|---|---|\n| Unit and data integrity (\`os/tests/unit.mjs\`) | ${up} | ${uf} |\n| Browser (\`os/tests/e2e.mjs\`) | ${bp} | ${bf} |\n\n` +
  `Not tested in this run: hardware GPU rendering (CI uses software WebGL), touch devices, Safari and Firefox, very large OEM meshes (no CAD import yet).\n\n## Unit output\n\n\`\`\`\n${u.out.trim()}\n\`\`\`\n\n## Browser output\n\n\`\`\`\n${b.out.trim()}\n\`\`\`\n`;
writeFileSync(join(ROOT, 'os/docs/TEST-RESULTS.md'), md);
/* 4. source, docs, ZIP */
cpSync(join(ROOT, 'os'), join(REL, 'source/os'), { recursive: true, filter: (s) => !/last-e2e\.json$/.test(s) });
cpSync(join(ROOT, 'tools/os'), join(REL, 'source/tools/os'), { recursive: true });
cpSync(join(ROOT, 'twin/lib'), join(REL, 'source/twin/lib'), { recursive: true });
cpSync(join(ROOT, 'os/docs'), join(REL, 'docs'), { recursive: true });
cpSync(join(ROOT, 'os/README.md'), join(REL, 'README.md'));
const ZIP = join(ROOT, 'dist/TEAL_Engineering_OS_V8R5_release.zip');
execFileSync('python3', ['-I', '-c', 'import sys,os,zipfile\nsrc,out=sys.argv[1],sys.argv[2]\nwith zipfile.ZipFile(out,"w",zipfile.ZIP_DEFLATED) as z:\n  for d,_,fs in os.walk(src):\n    for f in sorted(fs):\n      p=os.path.join(d,f); z.write(p,os.path.join("TEAL_Engineering_OS_V8R5",os.path.relpath(p,src)))', REL, ZIP]);
console.log(`unit ${up}/${+up + +uf}, browser ${bp}/${+bp + +bf} → ${ZIP}`);
process.exit(+uf || +bf ? 1 : 0);

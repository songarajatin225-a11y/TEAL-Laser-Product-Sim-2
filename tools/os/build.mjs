#!/usr/bin/env node
/* TEAL Engineering OS — reproducible offline build.
 *
 *   node tools/os/build.mjs [--legacy <TEAL_Laser_Engineering_OS_V8R5_2.html>] [--out dist/eos]
 *
 * Writes <out>/TEAL_Engineering_OS_V8R5_Universal_Design_Platform.html: one file with
 * the stylesheet, three.js r147 and every module inlined, and a Content-Security-Policy
 * that allows exactly those inline scripts by their SHA-256 hashes. With --legacy, the
 * original V8R5_2 file is copied unchanged to <out>/legacy/ (the compatibility mode the
 * header links to). No network access, no dependencies beyond Node.
 */
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, normalize } from 'node:path';
const ROOT = normalize(join(new URL('.', import.meta.url).pathname, '..', '..'));
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const OUT = join(ROOT, arg('--out') || 'dist/eos');
const NAME = 'TEAL_Engineering_OS_V8R5_Universal_Design_Platform.html';
const LIBS = ['twin/lib/three.js', 'twin/lib/orbit.js', 'twin/lib/room.js', 'twin/lib/extra.js'];
export const ORDER = ['core/model.js', 'library/components.js', 'geometry/parametric.js', 'library/stations.js', 'core/ops.js', 'manufacturing/bom.js', 'procurement/pr.js', 'validation/dfm.js', 'documents/package.js', 'rendering/viewport.js', 'ui/app.js'];
const dev = readFileSync(join(ROOT, 'os/index.html'), 'utf8');
const want = [...dev.matchAll(/<script src="src\/([^"]+)"/g)].map((m) => m[1]);
if (JSON.stringify(want) !== JSON.stringify(ORDER)) throw new Error('os/index.html script order differs from the build order: ' + want.join(', '));
const scripts = [...LIBS.map((f) => readFileSync(join(ROOT, f), 'utf8')), readFileSync(join(ROOT, 'detail3d.js'), 'utf8'), ...ORDER.map((f) => readFileSync(join(ROOT, 'os/src', f), 'utf8'))]
  .map((s) => s.replace(/<\/script/gi, '<\\/script'));
const hashes = scripts.map((s) => "'sha256-" + createHash('sha256').update(s, 'utf8').digest('base64') + "'");
const css = readFileSync(join(ROOT, 'os/app.css'), 'utf8');
const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src ${hashes.join(' ')}; style-src 'unsafe-inline'; img-src data: blob:; connect-src 'none'; frame-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'">
<meta name="generator" content="tools/os/build.mjs">
<link rel="icon" href="data:,">
<title>TEAL Engineering OS — V8R5 Universal Design Platform</title>
<style>${css}</style>
${scripts.map((s) => '<script>' + s + '</script>').join('\n')}
</head>
<body><noscript>The TEAL Engineering OS needs JavaScript.</noscript></body>
</html>
`;
mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, NAME), html);
const leg = arg('--legacy');
if (leg) { mkdirSync(join(OUT, 'legacy'), { recursive: true }); copyFileSync(leg, join(OUT, 'legacy', 'TEAL_Laser_Engineering_OS_V8R5_2.html')); }
console.log(`${NAME}: ${(html.length / 1024).toFixed(0)} KB, ${scripts.length} inline scripts pinned by hash${leg ? ', legacy V8R5_2 copied unchanged' : ''}`);

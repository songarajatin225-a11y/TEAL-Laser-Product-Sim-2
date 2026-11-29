/* TEAL — detail3d.js: real-part builders for the 3D CAD views.
 *
 * Every library component is built the way the real part is built: sheet-metal cabinets
 * with door seams, hinges, a handle, louvres, glands and a nameplate; scan heads with
 * their mirror-motor housings, connector and threaded objective; rails with carriages
 * and cap plugs; servo motors with flange, fins and connectors; energy chains link by
 * link; clamps, feet, castors, stack lights, cameras with focus rings, HMIs on arms.
 * Proportions use standard part sizes (ISO 4762 socket screws, 120 mm fan guards,
 * M20 glands, Ø70 stack-light modules); envelopes come from the component's w × h × d.
 *
 * THREE-agnostic: build(T, M, geom, w, h, d) with any three.js build (r147 global in the
 * Engineering OS, r170 module in cad3d.js). Units mm, y up, base at y = 0, centred in x
 * and z, front face toward +z. Returns a THREE.Group. Concept geometry, not supplier CAD.
 */
(function (root) {
  'use strict';
  const CACHE = new WeakMap();
  function kit(T, M) {
    let k = CACHE.get(T); if (k && k.M === M) return k;
    const std = (c, r, m, o) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: r, metalness: m }, o || {}));
    const tex = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); if ('colorSpace' in t && T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; else if (T.sRGBEncoding) t.encoding = T.sRGBEncoding; return t; };
    const X = {
      chrome: std(0xe8eaec, 0.12, 1), zinc: std(0xb9bec3, 0.35, 0.85), brass: std(0xc9a646, 0.3, 0.9), gloss: std(0x15171a, 0.2, 0.3), rubber: std(0x1d1f22, 0.9, 0),
      orange: std(0xe0701c, 0.55, 0), blue: std(0x2a5fa8, 0.45, 0.1), grey: std(0x5b6268, 0.5, 0.3), lens: new T.MeshPhysicalMaterial({ color: 0x8fb6d8, roughness: 0.04, metalness: 0.1, clearcoat: 1, transparent: true, opacity: 0.8 }),
      ledG: std(0x2fd36b, 0.3, 0, { emissive: 0x2fd36b, emissiveIntensity: 0.9 }), ledA: std(0xf5a623, 0.3, 0, { emissive: 0xf5a623, emissiveIntensity: 0.25 }), ledR: std(0xe5484d, 0.3, 0, { emissive: 0xe5484d, emissiveIntensity: 0.15 }),
      plate: std(0xffffff, 0.45, 0.2, { map: tex(256, 96, (x, w, h) => { x.fillStyle = '#d9dee2'; x.fillRect(0, 0, w, h); x.fillStyle = '#0e8a86'; x.fillRect(0, 0, w, 22); x.fillStyle = '#fff'; x.font = 'bold 15px sans-serif'; x.fillText('TEAL', 8, 16); x.fillStyle = '#2a2f34'; x.font = '11px monospace';
        ['TYPE  ——', 'S/N   ——', 'V / Hz  —— / ——', 'MADE IN INDIA'].forEach((s, i) => x.fillText(s, 8, 38 + i * 15)); x.strokeStyle = '#8e969d'; x.strokeRect(1, 1, w - 2, h - 2); }) }),
      warn: std(0xffffff, 0.5, 0, { map: tex(128, 112, (x, w, h) => { x.fillStyle = '#f2c200'; x.beginPath(); x.moveTo(w / 2, 4); x.lineTo(w - 4, h - 4); x.lineTo(4, h - 4); x.closePath(); x.fill(); x.strokeStyle = '#111'; x.lineWidth = 7; x.stroke(); x.fillStyle = '#111'; x.beginPath(); x.arc(w / 2, h * 0.62, 9, 0, 7); x.fill(); x.lineWidth = 4; for (let a = 0; a < 8; a++) { const t = a * Math.PI / 4; x.beginPath(); x.moveTo(w / 2 + Math.cos(t) * 14, h * 0.62 + Math.sin(t) * 14); x.lineTo(w / 2 + Math.cos(t) * 22, h * 0.62 + Math.sin(t) * 22); x.stroke(); } x.beginPath(); x.moveTo(w / 2, h * 0.62); x.lineTo(w - 18, h * 0.62); x.stroke(); }), transparent: true, alphaTest: 0.1 }),
      hmi: new T.MeshBasicMaterial({ map: tex(320, 200, (x, w, h) => { x.fillStyle = '#0f1d1d'; x.fillRect(0, 0, w, h); x.fillStyle = '#0e8a86'; x.fillRect(0, 0, w, 22); x.fillStyle = '#e8f4f3'; x.font = 'bold 12px sans-serif'; x.fillText('TEAL  ·  AUTO  ·  READY', 8, 15);
        x.fillStyle = '#16302f'; for (let i = 0; i < 3; i++) x.fillRect(8 + i * 104, 32, 96, 52); x.fillStyle = '#7fe3e5'; x.font = 'bold 20px monospace'; ['0.00', '000', 'OK'].forEach((s, i) => x.fillText(s, 16 + i * 104, 68));
        x.strokeStyle = '#2fd36b'; x.lineWidth = 2; x.beginPath(); for (let i = 0; i < 60; i++) x.lineTo(8 + i * 5, 150 - Math.sin(i / 5) * 18 - i * 0.4); x.stroke(); x.fillStyle = '#244'; x.fillRect(8, 172, w - 16, 18); }), toneMapped: false }),
      fanGrille: std(0x2a2d31, 0.6, 0.3, { map: tex(128, 128, (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.strokeStyle = '#9aa1a7'; x.lineWidth = 4; for (let r = 12; r < 62; r += 12) { x.beginPath(); x.arc(64, 64, r, 0, 7); x.stroke(); } for (let a = 0; a < 4; a++) { const t = a * Math.PI / 2 + 0.6; x.beginPath(); x.moveTo(64, 64); x.lineTo(64 + Math.cos(t) * 62, 64 + Math.sin(t) * 62); x.stroke(); } }), transparent: true, alphaTest: 0.5 })
    };
    [X.gloss, X.rubber, X.grey, X.fanGrille].forEach((m) => { m.envMapIntensity = 0.45; });
    k = { T, M, X, std, geos: new Map() }; CACHE.set(T, k); return k;
  }
  function make(k) {
    const { T, M, X } = k, g = new T.Group();
    const mat = (m) => (typeof m === 'string' ? (M[m] || X[m] || M.paint) : m);
    const geo = (key, f) => { if (!k.geos.has(key)) k.geos.set(key, f()); return k.geos.get(key); };
    const mesh = (gm, m, x, y, z, parent) => { const o = new T.Mesh(gm, mat(m)); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; (parent || g).add(o); return o; };
    const B = (w, h, d, m, x, y, z, r, parent) => mesh(geo('B' + [w, h, d, r || 0].map((v) => Math.round(v * 10)).join('x'), () => r && T.RoundedBoxGeometry && Math.min(w, h, d) > 2 * r ? new T.RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d)), m, x, y, z, parent);
    const C = (r, h, m, x, y, z, ax, seg, r2, parent) => { const o = mesh(geo('C' + [r, h, r2 == null ? r : r2, seg || 32].map((v) => Math.round(v * 10)).join('x'), () => new T.CylinderGeometry(r2 == null ? r : r2, r, h, seg || 32)), m, x, y, z, parent); if (ax === 'x') o.rotation.z = Math.PI / 2; if (ax === 'z') o.rotation.x = Math.PI / 2; return o; };
    const P = (w, h, m, x, y, z, ry, parent) => { const o = mesh(geo('P' + Math.round(w) + 'x' + Math.round(h), () => new T.PlaneGeometry(w, h)), m, x, y, z, parent); o.rotation.y = ry || 0; o.castShadow = false; return o; };
    /* ISO 4762 socket-head cap screw head, seen on a face: head Ø ≈ 1.7 d, height = d */
    const screw = (dia, x, y, z, ax, parent) => { const hd = dia * 1.7, h = dia * 0.9; const o = C(hd / 2, h, 'zinc', x, y, z, ax, 14, null, parent); return o; };
    const screwsRect = (w, h, inset, dia, z, y0, parent) => { for (const sx of [-1, 1]) for (const sy of [-1, 1]) screw(dia, sx * (w / 2 - inset), y0 + sy * (h / 2 - inset), z, 'z', parent); };
    const louvres = (w, n, x, y, z, parent) => { for (let i = 0; i < n; i++) { const o = B(w, 4, 6, 'black', x, y + i * 11, z, 0, parent); o.rotation.x = -0.5; } };
    const gland = (x, y, z, parent) => { C(11, 12, 'gloss', x, y, z, 'y', 6, null, parent); C(9, 10, 'gloss', x, y - 10, z, 'y', 18, null, parent); C(5, 30, 'rubber', x, y - 26, z, 'y', 12, null, parent); };
    const connector = (x, y, z, ax, parent) => { C(8, 16, 'zinc', x, y, z, ax, 18, null, parent); const k2 = C(7, 6, 'chrome', x, y, z, ax, 18, null, parent); if (ax === 'z') k2.position.z += 10; else if (ax === 'x') k2.position.x += 10; else k2.position.y += 10; };
    const knurl = (r, h, m, x, y, z, ax, parent) => { C(r, h, m, x, y, z, ax, 48, null, parent); for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, b = B(1.2, h * 0.9, 1.6, 'black', 0, 0, 0, 0, parent); if (ax === 'y' || !ax) b.position.set(x + Math.cos(a) * r, y, z + Math.sin(a) * r), b.rotation.y = -a; else if (ax === 'z') b.position.set(x + Math.cos(a) * r, y + Math.sin(a) * r, z), b.rotation.set(Math.PI / 2, 0, a); else b.position.set(x, y + Math.cos(a) * r, z + Math.sin(a) * r), b.rotation.set(a, 0, Math.PI / 2); } };
    const hinge = (x, y, z, h, parent) => { C(5, h, 'zinc', x, y, z, 'y', 14, null, parent); B(14, h * 0.9, 2, 'zinc', x - 7, y, z - 2, 0, parent); };
    const handle = (x, y, z, len, parent) => { B(14, len, 10, 'gloss', x, y, z + 14, 3, parent); B(12, 10, 16, 'gloss', x, y + len / 2 - 6, z + 6, 0, parent); B(12, 10, 16, 'gloss', x, y - len / 2 + 6, z + 6, 0, parent); };
    const foot = (x, z, parent) => { C(30, 8, 'rubber', x, 4, z, 'y', 24, null, parent); C(8, 40, 'zinc', x, 28, z, 'y', 12, null, parent); C(12, 10, 'zinc', x, 44, z, 'y', 6, null, parent); };
    const castor = (x, z, parent) => { B(60, 6, 60, 'zinc', x, 96, z, 0, parent); B(40, 30, 6, 'zinc', x, 78, z - 15, 0, parent); B(40, 30, 6, 'zinc', x, 78, z + 15, 0, parent); C(38, 26, 'rubber', x, 40, z, 'z', 28, null, parent); C(14, 30, 'zinc', x, 40, z, 'z', 16, null, parent); };
    const label = (w, h, m, x, y, z, parent) => P(w, h, m, x, y, z + 0.6, 0, parent);
    const fan = (s, x, y, z, parent) => { B(s, s, 6, 'black', x, y, z, 2, parent); P(s * 0.95, s * 0.95, 'fanGrille', x, y, z + 3.4, 0, parent); for (const a of [-1, 1]) for (const b of [-1, 1]) screw(4, x + a * s * 0.41, y + b * s * 0.41, z + 3.5, 'z', parent); };
    return { g, B, C, P, screw, screwsRect, louvres, gland, connector, knurl, hinge, handle, foot, castor, label, fan, mat, X };
  }

  /* ---- the parts ------------------------------------------------------------------- */
  const PARTS = {
    cabinet(K, w, h, d) {   /* floor-standing electrical / utility cabinet */
      const base = 100, H = h - base, z = d / 2;
      K.B(w, H, d, 'paint', 0, base + H / 2, 0, 3);
      K.B(w - 8, 90, d - 8, 'black', 0, base / 2 + 5, 0, 0);                       /* plinth */
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.foot(sx * (w / 2 - 50), sz * (d / 2 - 50));
      const dw = w - 30, dh = H - 40; K.B(dw, dh, 4, 'panel', 0, base + H / 2, z + 2, 2);   /* door, proud, with a seam all round */
      for (const y of [base + 120, base + H - 120]) K.hinge(-dw / 2 - 4, y, z + 4, 90);
      K.handle(dw / 2 - 40, base + H * 0.55, z + 4, 130);
      K.louvres(dw * 0.55, 6, 0, base + 60, z + 6); K.louvres(dw * 0.55, 6, 0, base + H - 130, z + 6);
      K.label(110, 42, 'plate', dw * 0.22, base + H * 0.78, z + 4); K.label(48, 42, 'warn', -dw * 0.25, base + H * 0.78, z + 4);
      for (let i = 0; i < 4; i++) K.gland(-w / 2 + 70 + i * 50, base + 4, d / 4);         /* cable glands in the bottom gland plate */
      K.fan(Math.min(120, dw * 0.3), -dw * 0.22, base + H * 0.22, z + 4);
    },
    galvo(K, w, h, d) {   /* galvanometer scan head with f-theta objective */
      const lh = h * 0.42, bh = h - lh;
      K.B(w, bh, d, 'black', 0, lh + bh / 2, 0, 4);
      K.C(Math.min(w, d) * 0.16, w * 0.24, 'grey', w * 0.18, lh + bh * 0.62, d / 2 + w * 0.05, 'z', 32);   /* X mirror motor housing */
      K.C(Math.min(w, d) * 0.16, d * 0.26, 'grey', -w / 2 - d * 0.06, lh + bh * 0.35, 0, 'x', 32);        /* Y mirror motor housing */
      K.connector(-w * 0.25, lh + bh * 0.75, d / 2 + 2, 'z'); K.connector(w * 0.05, lh + bh * 0.75, d / 2 + 2, 'z');
      K.label(w * 0.42, bh * 0.22, 'plate', -w * 0.2, lh + bh * 0.35, d / 2);
      K.screwsRect(w, bh, 9, 4, d / 2 + 1, lh + bh / 2);
      const r = Math.min(w, d) * 0.3;                      /* objective: thread, barrel, knurled focus ring, window */
      K.C(r * 0.8, 10, 'zinc', 0, lh - 5, 0, 'y', 40); K.C(r, lh * 0.55, 'black', 0, lh * 0.62, 0, 'y', 48);
      K.knurl(r * 1.05, lh * 0.16, 'grey', 0, lh * 0.32, 0, 'y'); K.C(r * 0.92, lh * 0.18, 'black', 0, lh * 0.12, 0, 'y', 48); K.C(r * 0.72, 3, 'lens', 0, 1.5, 0, 'y', 40);
    },
    head(K, w, h, d) {   /* processing head (welding / cutting / soldering): collimator, body, nozzle */
      const r = Math.min(w, d) * 0.34;
      K.C(r * 0.55, h * 0.18, 'zinc', 0, h * 0.91, 0, 'y', 24); K.knurl(r * 0.62, h * 0.05, 'chrome', 0, h * 0.86, 0, 'y');   /* fibre receptacle */
      K.C(r, h * 0.36, 'grey', 0, h * 0.64, 0, 'y', 40); K.B(w * 0.9, h * 0.14, d * 0.7, 'black', 0, h * 0.42, 0, 3);       /* collimator + focus block */
      K.connector(w * 0.45, h * 0.42, 0, 'x'); K.C(4, h * 0.2, 'blue', -w * 0.42, h * 0.5, 0, 'y', 12);                       /* signal + coolant */
      K.C(r * 0.8, h * 0.18, 'zinc', 0, h * 0.26, 0, 'y', 36); K.C(r * 0.5, h * 0.1, 'brass', 0, h * 0.12, 0, 'y', 32, r * 0.18);  /* window holder + nozzle */
      K.screwsRect(w * 0.9, h * 0.14, 8, 3, d * 0.35 + 1, h * 0.42);
    },
    box(K, w, h, d) {   /* rack-style module (laser source, drive, PLC, valve bank): chassis, handles, grille, LEDs */
      K.B(w, h, d, 'paint', 0, h / 2, 0, 3); K.B(w + 10, h, 3, 'panel', 0, h / 2, d / 2 + 1.5, 1);
      for (const sx of [-1, 1]) K.handle(sx * (w / 2 - 14), h / 2, d / 2 + 1, Math.min(120, h * 0.7));
      if (w > 120) K.louvres(Math.min(w * 0.4, 220), Math.max(2, Math.floor(h / 30)), w * 0.12, h * 0.25, d / 2 + 3);
      [['ledG', 0], ['ledA', 14], ['ledR', 28]].forEach(([m, dx]) => K.C(3, 3, m, -w * 0.25 + dx, h * 0.72, d / 2 + 4, 'z', 12));
      K.label(Math.min(90, w * 0.3), Math.min(34, h * 0.3), 'plate', -w * 0.18, h * 0.42, d / 2 + 3);
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) K.screw(5, sx * (w / 2 - 4), h / 2 + sy * (h / 2 - 8), d / 2 + 3.5, 'z');
      if (d > 150) K.fan(Math.min(80, h * 0.8, d * 0.5), w / 2 + 3, h / 2, 0);
    },
    gantry(K, w, h, d) {   /* XY(Z) gantry: rails with ticks, carriages, beam, energy chain, servos */
      const rz = d / 2 - 30;
      for (const sz of [-1, 1]) {
        K.B(w, 40, 60, 'alu', 0, 20, sz * rz, 2); K.B(w - 40, 14, 20, 'steel', 0, 47, sz * rz, 0);
        for (let x = -w / 2 + 40; x < w / 2 - 40; x += 60) K.C(3, 2, 'black', x, 54.5, sz * rz, 'y', 10);                   /* rail cap plugs */
        for (let x = -w / 2 + 30; x < w / 2 - 30; x += 10) K.B(0.8, 0.4, (x % 50 === 0 ? 8 : 4), 'black', x, 40.4, sz * (rz + 26), 0);   /* ruler ticks */
        K.B(90, 26, 46, 'zinc', w * 0.1, 64, sz * rz, 2); K.B(90, 14, 60, 'alu', w * 0.1, 84, sz * rz, 2);                     /* carriage + plate */
      }
      for (const sz of [-1, 1]) K.B(80, h - 181, 60, 'alu', w * 0.1, 91 + (h - 181) / 2, sz * rz, 2);                            /* a post on each carriage */
      K.B(110, 90, d + 20, 'alu', w * 0.1, h - 45, 0, 3);                                                                       /* beam across both posts */
      K.B(150, 150, 70, 'black', w * 0.1, h - 45, 30, 3); K.B(100, 6, 74, 'zinc', w * 0.1, h + 3, 30, 1);                        /* Y carriage on the beam */
      /* energy chain along the back rail: a lower run on the floor, a 180° bend, an upper run to the carriage */
      const L0 = -w / 2 + 40, mid = (L0 + w * 0.1) / 2, cz = -rz - 60, R2 = 30, pitch = 24;
      for (let x = L0; x < mid; x += pitch) K.B(pitch - 2, 18, 32, 'black', x, 12, cz, 1);
      for (let x = mid; x < w * 0.1 - 20; x += pitch) K.B(pitch - 2, 18, 32, 'black', x, 12 + 2 * R2 + 18, cz, 1);
      for (let a = 0; a <= 6; a++) { const t = Math.PI / 2 - a / 6 * Math.PI, o = K.B(pitch - 4, 18, 32, 'black', mid + Math.cos(t) * R2 - 6, 12 + R2 + 9 + Math.sin(t) * (R2 + 9), cz, 1); o.rotation.z = t + Math.PI / 2; }
      const sv = (x, y, z) => { K.B(70, 70, 70, 'black', x, y, z, 3); K.C(26, 120, 'gloss', x + 95, y, z, 'x', 32); for (let i = 0; i < 6; i++) K.B(6, 56, 56, 'gloss', x + 50 + i * 15, y, z, 1); K.connector(x + 140, y + 20, z, 'y'); };
      sv(w / 2 + 10, 40, rz);
    },
    servo(K, w, h, d) { const r = Math.min(h, d) * 0.36; K.B(w * 0.22, h * 0.8, d * 0.8, 'black', -w * 0.35, h * 0.45, 0, 3); K.C(r, w * 0.6, 'gloss', w * 0.05, h * 0.45, 0, 'x', 40);
      for (let i = 0; i < 7; i++) K.C(r * 1.08, 3, 'gloss', -w * 0.18 + i * w * 0.08, h * 0.45, 0, 'x', 40); K.C(r * 0.25, w * 0.18, 'steel', -w * 0.55, h * 0.45, 0, 'x', 20); K.connector(w * 0.15, h * 0.45 + r, 0, 'y'); K.connector(w * 0.3, h * 0.45 + r, 0, 'y'); K.label(w * 0.25, h * 0.18, 'plate', w * 0.02, h * 0.3, r); },
    rail(K, w, h, d) { for (const sz of [-1, 1]) { K.B(w, h * 0.4, d * 0.28, 'steel', 0, h * 0.2, sz * d * 0.26, 1); for (let x = -w / 2 + 30; x < w / 2; x += 60) K.C(2.5, 1, 'black', x, h * 0.41, sz * d * 0.26, 'y', 10); K.B(w * 0.18, h * 0.5, d * 0.36, 'zinc', w * 0.1, h * 0.55, sz * d * 0.26, 2); K.B(w * 0.18 + 6, h * 0.5, 4, 'orange', w * 0.1, h * 0.55, sz * d * 0.26 + d * 0.18, 0); } },
    screw(K, w, h, d) { K.C(Math.min(h, d) * 0.12, w, 'steel', 0, h * 0.5, 0, 'x', 24); for (const sx of [-1, 1]) { K.B(60, h, d, 'black', sx * (w / 2 - 30), h / 2, 0, 3); K.screwsRect(60, h, 10, 5, d / 2 + 1, h / 2); }
      K.B(120, h * 0.7, d * 0.9, 'alu', 0, h * 0.5, 0, 3); K.C(Math.min(h, d) * 0.2, 30, 'black', -w / 2 - 15, h * 0.5, 0, 'x', 24); },
    camera(K, w, h, d) { const bh = h * 0.5, r = Math.min(w, d) * 0.3; K.B(w * 0.8, bh, d * 0.8, 'black', 0, h - bh / 2, 0, 3); K.connector(0, h + 2, 0, 'y'); K.label(w * 0.5, bh * 0.25, 'plate', 0, h - bh * 0.6, d * 0.4);
      K.C(r * 0.8, 8, 'zinc', 0, h - bh - 4, 0, 'y', 32); K.C(r, h * 0.36, 'black', 0, h * 0.28, 0, 'y', 40); K.knurl(r * 1.04, 8, 'grey', 0, h * 0.36, 0, 'y'); K.knurl(r * 1.04, 8, 'grey', 0, h * 0.2, 0, 'y'); K.C(r * 0.8, 2, 'lens', 0, h * 0.09, 0, 'y', 32);
      K.C(r * 1.9, 10, 'black', 0, 4, 0, 'y', 48, r * 1.9); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; K.C(2.5, 2, 'ledA', Math.cos(a) * r * 1.5, -1.5, Math.sin(a) * r * 1.5, 'y', 8); } },
    hmi(K, w, h, d) { const sh = h * 0.72; K.B(w, sh, 40, 'black', 0, h - sh / 2, 0, 6); K.P(w - 30, sh - 30, 'hmi', 0, h - sh / 2, 20.6, 0); K.screwsRect(w, sh, 8, 3, 21, h - sh / 2);
      K.C(14, h - sh, 'alu', 0, (h - sh) / 2, -d * 0.2, 'y', 20); K.C(24, 22, 'alu', 0, h - sh - 5, -d * 0.2, 'z', 24); K.B(100, 100, 12, 'alu', 0, h - sh / 2, -26, 2); [['red', -w * 0.3], ['green', -w * 0.22]].forEach(([m, x]) => K.C(9, 10, m, x, h - sh - 25, 10, 'z', 20)); },
    light(K, w, h, d) { const r = Math.min(w, d) / 2, seg = h * 0.14; K.C(r * 0.4, h * 0.42, 'alu', 0, h * 0.21, 0, 'y', 16); K.C(r * 1.1, 6, 'black', 0, 3, 0, 'y', 24);
      [['ledG', 0], ['ledA', 1], ['ledR', 2]].forEach(([m, i]) => { K.C(r, seg, m, 0, h * 0.42 + seg * (i + 0.5) + i * 3, 0, 'y', 32); K.C(r * 1.02, 3, 'black', 0, h * 0.42 + seg * (i + 1) + i * 3 + 1.5, 0, 'y', 32); }); K.C(r * 0.9, seg * 0.35, 'black', 0, h * 0.42 + seg * 3 + 12, 0, 'y', 32); },
    conveyor(K, w, h, d) { const top = h * 0.86;
      for (const sz of [-1, 1]) { K.B(w, 60, 14, 'alu', 0, top - 20, sz * (d / 2 - 7), 2); for (let x = -w / 2 + 40; x < w / 2; x += 120) K.screw(5, x, top - 20, sz * (d / 2 + 0.5), 'z'); }
      K.B(w - 30, 5, d - 40, 'rubber', 0, top + 2, 0, 0); for (const sx of [-1, 1]) K.C(24, d - 30, 'zinc', sx * (w / 2 - 25), top - 22, 0, 'z', 24);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { K.B(40, top - 50, 40, 'alu', sx * (w / 2 - 60), (top - 50) / 2, sz * (d / 2 - 30), 2); K.foot(sx * (w / 2 - 60), sz * (d / 2 - 30)); }
      K.B(120, 90, 90, 'black', -w / 2 + 70, top - 90, d / 2 + 55, 3); K.C(30, 60, 'gloss', -w / 2 + 70, top - 90, d / 2 + 130, 'z', 24);   /* gearmotor */
      K.B(30, 40, 20, 'yellow', w * 0.2, top + 20, -d / 2 + 30, 2); K.connector(w * 0.2, top + 44, -d / 2 + 30, 'y');                           /* stopper */ },
    tower(K, w, h, d) { K.B(w, 40, d, 'paint', 0, 20, 0, 3); for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.B(30, h - 40, 30, 'alu', sx * (w / 2 - 15), 40 + (h - 40) / 2, sz * (d / 2 - 15), 2);
      for (let i = 1; i < 7; i++) { K.B(w - 40, 5, d - 40, 'black', 0, 40 + i * (h - 60) / 7, 0, 0); K.B(w - 46, 2, 6, 'zinc', 0, 40 + i * (h - 60) / 7 + 3, d / 2 - 26, 0); }
      K.B(50, h * 0.8, 40, 'black', w / 2 + 25, h * 0.45, 0, 3); K.C(26, 70, 'gloss', w / 2 + 25, h * 0.88, 0, 'y', 24); K.connector(w / 2 + 25, h * 0.88 + 40, 0, 'y'); },
    disc(K, w, h, d) { const R = Math.min(w, d) / 2 * 0.95; K.C(R, h * 0.25, 'alu', 0, h * 0.82, 0, 'y', 72); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; K.B(R * 0.5, 14, R * 0.4, 'zinc', Math.cos(a) * R * 0.6, h * 0.82 + h * 0.125 + 7, Math.sin(a) * R * 0.6, 2).rotation.y = -a; }
      for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; K.screw(5, Math.cos(a) * R * 0.88, h * 0.95 + 2, Math.sin(a) * R * 0.88, 'y'); } K.C(R * 0.35, h * 0.7, 'black', 0, h * 0.35, 0, 'y', 40); K.C(R * 0.36, h * 0.06, 'zinc', 0, h * 0.68, 0, 'y', 40); },
    robot(K, w, h, d) { const s = w; K.C(s * 0.3, h * 0.08, 'paint', 0, h * 0.04, 0, 'y', 48); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; K.screw(10, Math.cos(a) * s * 0.26, h * 0.085, Math.sin(a) * s * 0.26, 'y'); }
      K.C(s * 0.2, h * 0.22, 'paint', 0, h * 0.19, 0, 'y', 40); K.C(s * 0.16, s * 0.42, 'paint', 0, h * 0.34, 0, 'z', 40); K.C(s * 0.17, s * 0.06, 'black', 0, h * 0.34, s * 0.21, 'z', 40);
      K.B(s * 0.22, h * 0.4, s * 0.2, 'paint', s * 0.04, h * 0.55, 0, 12); K.C(s * 0.13, s * 0.34, 'paint', s * 0.06, h * 0.76, 0, 'z', 36); K.C(s * 0.14, s * 0.05, 'black', s * 0.06, h * 0.76, s * 0.17, 'z', 36);
      K.B(s * 0.5, s * 0.15, s * 0.15, 'paint', s * 0.3, h * 0.8, 0, 10); K.C(s * 0.07, s * 0.16, 'paint', s * 0.57, h * 0.8, 0, 'z', 28); K.C(s * 0.05, h * 0.1, 'black', s * 0.57, h * 0.73, 0, 'y', 24);
      K.label(s * 0.12, h * 0.05, 'plate', s * 0.04, h * 0.5, s * 0.1 + 0.5); for (let i = 0; i < 10; i++) K.C(s * 0.03, s * 0.05, 'black', -s * 0.06, h * 0.3 + i * h * 0.05, -s * 0.11, 'y', 12);   /* dress pack */ },
    fixture(K, w, h, d) { K.B(w, h * 0.35, d, 'alu', 0, h * 0.175, 0, 2); for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.screw(5, sx * (w / 2 - 12), h * 0.35 + 2, sz * (d / 2 - 12), 'y');
      for (const sx of [-1, 1]) { const x = sx * (w / 2 - 30); K.B(30, h * 0.3, 40, 'black', x, h * 0.5, 0, 2); K.B(10, 10, d * 0.35, 'black', x, h * 0.7, d * 0.12, 2); K.C(6, 18, 'red', x, h * 0.78, d * 0.3, 'y', 16); K.C(5, h * 0.25, 'rubber', x - sx * 18, h * 0.5, d * 0.3, 'y', 12); }
      K.C(4, 14, 'steel', -w * 0.25, h * 0.42, -d * 0.3, 'y', 16); K.C(4, 14, 'steel', w * 0.25, h * 0.42, -d * 0.3, 'y', 16); K.connector(0, h * 0.4, d / 2 + 6, 'z'); },
    frameBase(K, w, h, d) { const t = 60, top = h * 0.12; K.B(w, top, d, 'paint', 0, h - top / 2, 0, 3); K.B(w - 20, 6, d - 20, 'steel', 0, h + 3, 0, 1); for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.screw(6, sx * (w / 2 - 30), h + 8, sz * (d / 2 - 30), 'y');
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { K.B(t, h - top - 50, t, 'paint', sx * (w / 2 - t / 2), 50 + (h - top - 50) / 2, sz * (d / 2 - t / 2), 2); K.foot(sx * (w / 2 - t / 2), sz * (d / 2 - t / 2)); }
      for (const sz of [-1, 1]) K.B(w - 2 * t, 50, 50, 'paint', 0, 140, sz * (d / 2 - 25), 2); K.label(110, 42, 'plate', w * 0.28, h - top / 2, d / 2); },
    panel(K, w, h, d) { const t = Math.max(2, d * 0.15); K.B(w, h, t, 'panel', 0, h / 2, 0, 1); K.B(w * 0.74, h * 0.5, t + 3, 'black', 0, h * 0.6, 0, 1); K.B(w * 0.7, h * 0.46, t + 4, 'glass', 0, h * 0.6, 0, 0); K.screwsRect(w, h, 14, 5, t / 2 + 1, h / 2); },
    door(K, w, h, d) { const t = Math.max(4, d * 0.4); K.B(w, h, t, 'panel', 0, h / 2, 0, 2); K.B(w * 0.72, h * 0.46, t + 3, 'black', 0, h * 0.62, 0, 1); K.B(w * 0.68, h * 0.42, t + 4, 'glass', 0, h * 0.62, 0, 0); K.handle(w / 2 - 40, h * 0.45, t / 2, 150);
      for (const y of [h * 0.15, h * 0.85]) K.hinge(-w / 2 - 3, y, t / 2, 70); K.B(40, 70, 30, 'yellow', w / 2 - 30, h * 0.6, -t, 3); K.label(40, 36, 'warn', 0, h * 0.25, t / 2); },
    plate(K, w, h, d) { K.B(w, h, d, 'steel', 0, h / 2, 0, 1); for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.screw(6, sx * (w / 2 - 15), h + 3, sz * (d / 2 - 15), 'y'); },
    cylX(K, w, h, d) { const r = Math.min(h, d) * 0.42; K.C(r, w * 0.8, 'alu', -w * 0.05, h / 2, 0, 'x', 32); K.B(w * 0.14, r * 2.2, r * 2.2, 'aluDark', -w * 0.45, h / 2, 0, 2); K.B(w * 0.14, r * 2.2, r * 2.2, 'aluDark', w * 0.35, h / 2, 0, 2); K.C(r * 0.3, w * 0.2, 'chrome', w * 0.5, h / 2, 0, 'x', 20); K.connector(-w * 0.3, h / 2 + r, 0, 'y'); K.connector(w * 0.2, h / 2 + r, 0, 'y'); },
    mount(K, w, h, d) { K.B(w, h * 0.2, d, 'black', 0, h * 0.1, 0, 2); K.B(w * 0.9, h * 0.7, d * 0.2, 'zinc', 0, h * 0.55, 0, 2); K.C(w * 0.3, 4, 'lens', 0, h * 0.6, d * 0.12, 'z', 32); for (const sx of [-1, 1]) K.knurl(6, 10, 'grey', sx * w * 0.35, h * 0.8, d * 0.15, 'z'); },
    sensor(K, w, h, d) { const r = Math.min(w, d) * 0.3; K.C(r, h * 0.7, 'zinc', 0, h * 0.4, 0, 'y', 24); for (let i = 0; i < 10; i++) K.C(r * 1.05, 1.2, 'steel', 0, h * 0.12 + i * h * 0.05, 0, 'y', 24); K.C(r * 1.5, 5, 'zinc', 0, h * 0.62, 0, 'y', 6); K.C(r * 0.9, 3, 'ledG', 0, h * 0.76, 0, 'y', 16); K.C(r * 0.6, h * 0.2, 'rubber', 0, h * 0.88, 0, 'y', 16); },
    bar(K, w, h, d) { K.B(w, h * 0.5, d, 'aluDark', 0, h * 0.5, 0, 2); for (let x = -w / 2 + 25; x < w / 2; x += 25) K.C(2, 3, 'chrome', x, h * 0.25 - 1, 0, 'y', 10); K.connector(w / 2 + 8, h * 0.5, 0, 'x'); },
    bed(K, w, h, d) { K.B(w, h * 0.35, d, 'black', 0, h * 0.175, 0, 2); for (let x = -w / 2 + 30; x < w / 2 - 10; x += 60) { K.B(4, h * 0.6, d - 20, 'steel', x, h * 0.65, 0, 0); } K.B(w - 20, h * 0.2, 30, 'grey', 0, h * 0.1, d / 2 + 15, 2); },
    slab(K, w, h, d) { K.B(w, Math.max(1, h), d, h > 10 ? 'work' : 'sheet', 0, Math.max(1, h) / 2, 0, 0); if (h > 10) for (let i = 0; i < 6; i++) K.B(w * 0.12, 6, d * 0.14, 'black', -w * 0.35 + (i % 3) * w * 0.35, h + 3, (i < 3 ? -1 : 1) * d * 0.2, 1); },
    bridge(K, w, h, d) { for (const sx of [-1, 1]) { K.B(40, h, 40, 'alu', sx * (w / 2 - 20), h / 2, 0, 2); K.B(60, 8, 60, 'steel', sx * (w / 2 - 20), 4, 0, 1); } K.B(w, 50, 60, 'alu', 0, h - 25, 0, 2); const n0 = K.g.children.length; PARTS.camera(K, 100, 160, 100); K.g.children.slice(n0).forEach((c) => { c.position.y += h - 210; }); },
    envelope(K, w, h, d) { K.B(w, h, d, 'glass', 0, h / 2, 0, 0); }
  };
  function build(T, M, geom, w, h, d) {
    const k = kit(T, M), K = make(k); K.g.userData.detail = true;
    try { (PARTS[geom] || PARTS.box)(K, w, h, d); } catch (e) { K.B(w, h, d, 'paint', 0, h / 2, 0, 0); }
    return K.g;
  }
  root.TEALDetail = { build, parts: Object.keys(PARTS), kit };
})(typeof globalThis !== 'undefined' ? globalThis : this);

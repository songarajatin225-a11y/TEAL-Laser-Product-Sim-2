/* TEAL Engineering OS — rendering/viewport (+ rendering/software-fallback)
 *
 * One viewport for every machine, station and template. It draws the project's own
 * component instances (parametric members, or the library form for each module), so
 * every visual mode shows the same geometry the BOM and the checks use.
 * three.js r147 (global THREE, from twin/lib), V8 studio finish.
 * Without WebGL a 2D canvas draws the same instances' boxes in plan and elevation.
 */
(function (E) {
  'use strict';
  function makeMats(T) {
    const std = (c, r, m, o) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: r, metalness: m }, o || {}));
    return {
      paint: std(0xf3f4f5, 0.62, 0), panel: std(0xe6e9eb, 0.6, 0), alu: std(0xc9ced3, 0.32, 0.75), aluDark: std(0x8e969d, 0.38, 0.7), steel: std(0xb4bac0, 0.25, 0.9),
      black: std(0x24272b, 0.55, 0.2), rubber: std(0x2a2d31, 0.85, 0), teal: std(0x0e8a86, 0.4, 0.15), yellow: std(0xf2c200, 0.5, 0), red: std(0xd6332a, 0.45, 0), green: std(0x2f8a5b, 0.45, 0),
      glass: new T.MeshPhysicalMaterial({ color: 0xcfe9e7, roughness: 0.06, metalness: 0, transparent: true, opacity: 0.18, depthWrite: false, side: T.DoubleSide }),
      screen: new T.MeshBasicMaterial({ color: 0x0f1d1d }), hole: std(0x15181b, 0.7, 0.1), work: std(0x3a6b50, 0.6, 0), sheet: std(0xaab6bc, 0.35, 0.8)
    };
  }
  /* the library form of each module, from its envelope (w × h × d, base at y = 0) */
  function libShapes(geom, w, h, d) {
    const B = (sx, sy, sz, x, y, z, m) => ({ t: 'box', s: [sx, sy, sz], p: [x, y, z], mat: m }), C = (r, hh, x, y, z, ax, m) => ({ t: 'cyl', r, h: hh, p: [x, y, z], axis: ax || 'y', mat: m });
    const out = [];
    switch (geom) {
      case 'cabinet': out.push(B(w, h - 80, d, 0, 80 + (h - 80) / 2, 0, 'paint'), B(w - 30, h - 140, 6, 0, 80 + (h - 80) / 2, d / 2 + 2, 'panel'), B(14, 120, 22, w / 2 - 50, h * 0.55, d / 2 + 10, 'black'));
        for (let i = 0; i < 6; i++) out.push(B(w * 0.5, 5, 4, 0, 160 + i * 14, d / 2 + 6, 'black'));
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) out.push(C(18, 80, sx * (w / 2 - 40), 40, sz * (d / 2 - 40), 'y', 'steel')); break;
      case 'frameBase': out.push(B(w, h * 0.12, d, 0, h - h * 0.06, 0, 'paint'));
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) out.push(B(60, h * 0.88, 60, sx * (w / 2 - 30), h * 0.44, sz * (d / 2 - 30), 'paint'));
        out.push(B(w, 50, 50, 0, 120, d / 2 - 25, 'paint'), B(w, 50, 50, 0, 120, -d / 2 + 25, 'paint')); break;
      case 'panel': out.push(B(w, h, Math.max(2, d * 0.15), 0, h / 2, 0, 'panel'), B(w * 0.72, h * 0.5, Math.max(3, d * 0.2), 0, h * 0.6, 0, 'glass')); break;
      case 'door': out.push(B(w, h, Math.max(4, d * 0.4), 0, h / 2, 0, 'panel'), B(w * 0.7, h * 0.45, Math.max(5, d * 0.45), 0, h * 0.62, 0, 'glass'), B(18, 140, 30, w / 2 - 50, h / 2, d / 2, 'black')); break;
      case 'plate': out.push(B(w, h, d, 0, h / 2, 0, 'steel')); break;
      case 'galvo': out.push(B(w, h * 0.6, d, 0, h * 0.7, 0, 'black'), C(Math.min(w, d) * 0.28, h * 0.4, 0, h * 0.2, 0, 'y', 'aluDark'), C(Math.min(w, d) * 0.22, 6, 0, 3, 0, 'y', 'glass')); break;
      case 'head': out.push(C(Math.min(w, d) * 0.35, h * 0.7, 0, h * 0.55, 0, 'y', 'aluDark'), B(w, h * 0.22, d, 0, h * 0.89, 0, 'black'), C(Math.min(w, d) * 0.16, h * 0.2, 0, h * 0.1, 0, 'y', 'steel')); break;
      case 'gantry': for (const sz of [-1, 1]) out.push(B(w, 40, 60, 0, 20, sz * (d / 2 - 30), 'alu'), B(w - 30, 14, 20, 0, 47, sz * (d / 2 - 30), 'steel'));
        out.push(B(80, h - 60, 80, -w / 2 + 40, (h - 60) / 2 + 60, -d / 2 + 40, 'alu'), B(80, h - 60, 80, w / 2 - 40, (h - 60) / 2 + 60, -d / 2 + 40, 'alu'), B(w, 90, 90, 0, h - 45, -d / 2 + 45, 'alu'), B(160, 120, 120, 0, h - 60, -d / 2 + 120, 'black'), B(110, 90, 90, w / 2 + 55, 45, d / 2 - 30, 'black')); break;
      case 'camera': out.push(B(w * 0.8, h * 0.55, d * 0.8, 0, h * 0.72, 0, 'black'), C(Math.min(w, d) * 0.28, h * 0.45, 0, h * 0.22, 0, 'y', 'aluDark')); break;
      case 'fixture': out.push(B(w, h * 0.4, d, 0, h * 0.2, 0, 'alu'), B(30, h * 0.6, 30, -w / 2 + 25, h * 0.7, 0, 'black'), B(30, h * 0.6, 30, w / 2 - 25, h * 0.7, 0, 'black')); break;
      case 'conveyor': for (const sz of [-1, 1]) out.push(B(w, h * 0.45, 20, 0, h * 0.75, sz * (d / 2 - 10), 'alu'));
        out.push(B(w - 20, 6, d - 50, 0, h * 0.86, 0, 'rubber'), B(120, 90, 90, -w / 2 + 70, h * 0.25, d / 2 + 40, 'black')); for (const sx of [-1, 1]) out.push(B(40, h * 0.5, d, sx * (w / 2 - 30), h * 0.25, 0, 'alu')); break;
      case 'tower': out.push(B(w, 40, d, 0, 20, 0, 'paint'));
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) out.push(B(30, h - 40, 30, sx * (w / 2 - 15), 40 + (h - 40) / 2, sz * (d / 2 - 15), 'alu'));
        for (let i = 1; i < 6; i++) out.push(B(w - 40, 6, d - 40, 0, 40 + i * (h - 40) / 6, 0, 'black')); break;
      case 'disc': out.push(C(Math.min(w, d) / 2 * 0.95, h * 0.3, 0, h * 0.85, 0, 'y', 'alu'), C(Math.min(w, d) * 0.22, h * 0.7, 0, h * 0.35, 0, 'y', 'black')); break;
      case 'robot': out.push(C(w * 0.3, h * 0.1, 0, h * 0.05, 0, 'y', 'paint'), C(w * 0.18, h * 0.32, 0, h * 0.26, 0, 'y', 'paint'), B(w * 0.2, h * 0.38, w * 0.2, w * 0.05, h * 0.6, 0, 'paint'), B(w * 0.5, w * 0.16, w * 0.16, w * 0.25, h * 0.82, 0, 'paint'), C(w * 0.07, h * 0.12, w * 0.5, h * 0.74, 0, 'y', 'black')); break;
      case 'hmi': out.push(B(w, h * 0.75, d * 0.3, 0, h * 0.55, 0, 'black'), B(w * 0.9, h * 0.62, 2, 0, h * 0.56, d * 0.16, 'screen'), C(12, h * 0.25, 0, h * 0.1, -d * 0.1, 'y', 'alu')); break;
      case 'light': for (const [k, m] of [[0, 'green'], [1, 'yellow'], [2, 'red']]) out.push(C(Math.min(w, d) / 2, h * 0.16, 0, h * 0.55 + k * h * 0.16, 0, 'y', m)); out.push(C(10, h * 0.5, 0, h * 0.25, 0, 'y', 'alu')); break;
      case 'rail': out.push(B(w, h * 0.4, d * 0.3, 0, h * 0.2, -d * 0.25, 'steel'), B(w, h * 0.4, d * 0.3, 0, h * 0.2, d * 0.25, 'steel'), B(w * 0.2, h * 0.6, d, 0, h * 0.6, 0, 'alu')); break;
      case 'servo': out.push(B(w, h * 0.7, d * 0.7, 0, h * 0.45, 0, 'black'), C(Math.min(h, d) * 0.12, w * 0.3, w * 0.62, h * 0.45, 0, 'x', 'steel')); break;
      case 'screw': out.push(C(Math.min(h, d) * 0.12, w, 0, h * 0.5, 0, 'x', 'steel'), B(60, h, d, -w / 2 + 30, h / 2, 0, 'black'), B(60, h, d, w / 2 - 30, h / 2, 0, 'black'), B(120, h * 0.7, d * 0.9, 0, h * 0.5, 0, 'alu')); break;
      case 'cylX': out.push(C(Math.min(h, d) * 0.45, w, 0, h / 2, 0, 'x', 'aluDark')); break;
      case 'mount': out.push(B(w, h * 0.2, d, 0, h * 0.1, 0, 'black'), B(w * 0.9, h * 0.7, d * 0.2, 0, h * 0.55, 0, 'steel')); break;
      case 'sensor': out.push(C(Math.min(w, d) * 0.4, h * 0.7, 0, h * 0.35, 0, 'y', 'black'), B(w, h * 0.3, d, 0, h * 0.85, 0, 'alu')); break;
      case 'bar': out.push(B(w, h * 0.5, d, 0, h * 0.5, 0, 'aluDark')); break;
      case 'bed': out.push(B(w, h * 0.35, d, 0, h * 0.175, 0, 'black')); for (let i = 0; i < Math.floor(w / 60); i++) out.push(B(4, h * 0.6, d - 20, -w / 2 + 30 + i * 60, h * 0.65, 0, 'steel')); break;
      case 'slab': out.push(B(w, Math.max(1, h), d, 0, Math.max(1, h) / 2, 0, geom === 'slab' && h > 10 ? 'work' : 'sheet')); break;
      case 'bridge': out.push(B(40, h, 40, -w / 2 + 20, h / 2, 0, 'alu'), B(40, h, 40, w / 2 - 20, h / 2, 0, 'alu'), B(w, 50, 60, 0, h - 25, 0, 'alu'), B(90, 120, 90, 0, h - 110, 0, 'black'), C(60, 14, 0, h - 180, 0, 'y', 'glass')); break;
      case 'envelope': out.push(B(w, h, d, 0, h / 2, 0, 'glass')); break;
      default: out.push(B(w, h, d, 0, h / 2, 0, w * h * d > 4e7 ? 'paint' : 'black'));
    }
    return out;
  }
  function shapesFor(c, inst) {
    const g = E.parametric.generate(c, inst.params);
    if (g) return g.shapes;
    const w = +inst.params.w || c.dims[0], d = +inst.params.d || c.dims[1], h = +inst.params.h || c.dims[2];
    return libShapes(c.geom, w, h, d);
  }

  function create(host, S, opt) {
    opt = opt || {};
    const T = globalThis.THREE, V = { host, S, sel: null, mode: 'photo', explode: 0, section: null, isolate: null, measure: null, ortho: false, gl: false };
    if (!T || !(() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } })()) return fallback(host, S, V);
    let renderer;
    try { renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); } catch (e) { return fallback(host, S, V); }
    V.gl = true;
    renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.outputEncoding = T.sRGBEncoding; renderer.localClippingEnabled = true;
    renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.92;   /* filmic roll-off keeps detail on white sheet metal */
    host.appendChild(renderer.domElement);
    const scene = new T.Scene(), pm = new T.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(new T.RoomEnvironment(), 0.04).texture;
    const grad = (a, b) => { const c = document.createElement('canvas'); c.width = 4; c.height = 256; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, a); g.addColorStop(1, b); x.fillStyle = g; x.fillRect(0, 0, 4, 256); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t; };
    const BG = { light: grad('#fbfcfd', '#cfd8de'), dark: grad('#222a2f', '#0b0e10') };
    const M = makeMats(T), edgeMat = new T.LineBasicMaterial({ color: 0x2a2f34, transparent: true, opacity: 0.4 });
    scene.add(new T.HemisphereLight(0xffffff, 0xb8c0c6, 0.55));
    const sun = new T.DirectionalLight(0xffffff, 1.25); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0003; scene.add(sun, sun.target);
    const fill = new T.DirectionalLight(0xffffff, 0.35); fill.position.set(-3000, 2500, -2000); scene.add(fill);
    const floor = new T.Mesh(new T.PlaneGeometry(40000, 40000), new T.ShadowMaterial({ opacity: 0.16 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
    const grid = new T.GridHelper(20000, 200, 0x9aa4ab, 0xd3d9dd); grid.material.transparent = true; grid.material.opacity = 0.45; scene.add(grid);
    const persp = new T.PerspectiveCamera(32, 1, 10, 80000), orthoC = new T.OrthographicCamera(-1, 1, 1, -1, -80000, 80000);
    let camera = persp; persp.position.set(-4000, 3200, 5200);
    const controls = new T.OrbitControls(persp, renderer.domElement); controls.enableDamping = true; controls.target.set(0, 800, 0);
    const root = new T.Group(); scene.add(root);
    const helpers = new T.Group(); scene.add(helpers);
    const clip = [new T.Plane(new T.Vector3(-1, 0, 0), 1e6)];
    const geos = new Map();
    function geo(sh) {
      const k = sh.t === 'box' ? 'b' + sh.s.map((v) => Math.round(v * 10)).join('x') : 'c' + Math.round(sh.r * 10) + 'x' + Math.round(sh.h * 10);
      if (!geos.has(k)) geos.set(k, sh.t === 'box' ? (T.RoundedBoxGeometry && Math.min(...sh.s) > 8 ? new T.RoundedBoxGeometry(sh.s[0], sh.s[1], sh.s[2], 2, Math.min(3, Math.min(...sh.s) * 0.08)) : new T.BoxGeometry(...sh.s)) : new T.CylinderGeometry(sh.r, sh.r, Math.max(0.5, sh.h), 28));
      return geos.get(k);
    }
    const edgeCache = new Map();
    function edges(g) { if (!edgeCache.has(g.uuid)) edgeCache.set(g.uuid, new T.EdgesGeometry(g, 30)); return edgeCache.get(g.uuid); }
    let byInst = new Map(), bounds = new T.Box3();
    function disposeRoot() { root.traverse((o) => { if (o.material && o.material.userData && o.material.userData.own) o.material.dispose(); }); root.clear(); }
    /* per-build material variants (x-ray, wire, section), one clone per source material */
    let swaps = new Map();
    function swap(base, kind, edit, make) { const key = base.uuid + kind; if (!swaps.has(key)) { const m = make ? make() : base.clone(); if (edit) edit(m); m.userData.own = true; swaps.set(key, m); } return swaps.get(key); }
    function build() {
      disposeRoot(); byInst = new Map(); swaps = new Map();
      const p = S.project, mode = V.mode;
      const cen = new Map(p.stations.map((s) => [s.id, [s.x, s.z]]));
      p.instances.forEach((inst, k) => {
        const c = E.lib.get(inst.comp); if (!c) return;
        if (V.isolate && inst.station !== V.isolate) return;
        const w = E.model.world(p, inst), g = new T.Group(); g.position.set(w.x, w.y, w.z); g.rotation.y = w.ry; g.userData.inst = inst.id;
        if (V.explode > 0) { const sc = cen.get(inst.station) || [0, 0]; const dx = w.x - sc[0], dz = w.z - sc[1], L = Math.hypot(dx, dz) || 1; g.position.x += dx / L * V.explode * 6; g.position.z += dz / L * V.explode * 6; g.position.y += (k % 5) * V.explode * 2.2; }
        /* library modules: the detailed real-part builder (detail3d.js), shared with the configurator */
        if (!c.param && globalThis.TEALDetail) {
          const iw = +inst.params.w || c.dims[0], id = +inst.params.d || c.dims[1], ih = +inst.params.h || c.dims[2];
          const dg = globalThis.TEALDetail.build(T, M, c.geom, iw, ih, id);
          dg.traverse((o) => {
            if (!o.isMesh) return; o.userData.inst = inst.id;
            const base = o.material, glass = base.transparent && base.opacity < 0.5;
            if (mode === 'xray' && !glass) o.material = swap(base, 'x', (m) => { m.transparent = true; m.opacity = 0.25; m.depthWrite = false; });
            if (mode === 'wire') o.material = swap(base, 'w', null, () => new T.MeshBasicMaterial({ color: 0x33424a, wireframe: true }));
            if (V.section) o.material = swap(o.material, 's', (m) => { m.clippingPlanes = clip; m.clipShadows = true; m.side = T.DoubleSide; });
            if (mode === 'cad' && /Box/.test(o.geometry.type) && !glass) { const e = new T.LineSegments(edges(o.geometry), edgeMat); e.raycast = () => {}; o.add(e); }
          });
          g.add(dg); root.add(g); byInst.set(inst.id, g); return;
        }
        shapesFor(c, inst).forEach((sh) => {
          let mat = M[sh.mat] || M.paint;
          if (mode === 'xray' && sh.mat !== 'glass') { mat = mat.clone(); mat.transparent = true; mat.opacity = 0.25; mat.depthWrite = false; mat.userData.own = true; }
          if (mode === 'wire') { mat = new T.MeshBasicMaterial({ color: 0x33424a, wireframe: true }); mat.userData.own = true; }
          if (V.section) { mat = mat.clone(); mat.clippingPlanes = clip; mat.clipShadows = true; mat.side = T.DoubleSide; mat.userData.own = true; }
          const m = new T.Mesh(geo(sh), mat); m.position.set(...sh.p);
          if (sh.t === 'cyl' && sh.axis === 'x') m.rotation.z = Math.PI / 2; if (sh.t === 'cyl' && sh.axis === 'z') m.rotation.x = Math.PI / 2;
          m.castShadow = sh.mat !== 'glass' && sh.mat !== 'hole'; m.receiveShadow = true; m.userData.inst = inst.id;
          if ((mode === 'cad' || mode === 'photo') && sh.mat !== 'glass' && sh.mat !== 'hole') { const e = new T.LineSegments(edges(m.geometry), edgeMat); e.raycast = () => {}; m.add(e); }
          g.add(m);
        });
        root.add(g); byInst.set(inst.id, g);
      });
      /* station footprints and labels */
      helpers.clear();
      p.stations.forEach((s) => { if (V.isolate && s.id !== V.isolate) return; const [fw, fd] = s.footprint, pts = [[-fw / 2, -fd / 2], [fw / 2, -fd / 2], [fw / 2, fd / 2], [-fw / 2, fd / 2], [-fw / 2, -fd / 2]].map(([x, z]) => new T.Vector3(s.x + x, 1.5, s.z + z));
        helpers.add(new T.Line(new T.BufferGeometry().setFromPoints(pts), new T.LineBasicMaterial({ color: 0x0e8a86 }))); });
      bounds = new T.Box3().setFromObject(root); if (bounds.isEmpty()) bounds.set(new T.Vector3(-800, 0, -600), new T.Vector3(800, 1200, 600));
      const sz = bounds.getSize(new T.Vector3()), c0 = bounds.getCenter(new T.Vector3()), R = Math.max(sz.x, sz.z) * 0.8 + 1500;
      sun.position.set(c0.x - R, R * 1.6, c0.z + R * 0.8); sun.target.position.copy(c0); Object.assign(sun.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 10, far: R * 6 }); sun.shadow.camera.updateProjectionMatrix();
      highlight(); V.dirty = true;
    }
    let boxH = null;
    function highlight() { if (boxH) { helpers.remove(boxH); boxH = null; } const g = V.sel && byInst.get(V.sel); if (g) { boxH = new T.BoxHelper(g, 0x0e8a86); helpers.add(boxH); } V.dirty = true; }
    function theme() { const dark = document.documentElement.getAttribute('data-theme') === 'dark' || (!document.documentElement.getAttribute('data-theme') && matchMedia('(prefers-color-scheme: dark)').matches); scene.background = dark ? BG.dark : BG.light; grid.material.color && (grid.material.opacity = dark ? 0.18 : 0.45); V.dirty = true; }
    theme(); new MutationObserver(theme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    function resize() { const w = host.clientWidth || 800, h = host.clientHeight || 500; renderer.setSize(w, h); persp.aspect = w / h; persp.updateProjectionMatrix(); const k = (orthoC.top - orthoC.bottom) / 2 || 2000; orthoC.left = -k * w / h; orthoC.right = k * w / h; orthoC.updateProjectionMatrix(); V.dirty = true; }
    const ro = new ResizeObserver(resize); ro.observe(host);
    const DIRS = { iso: [-1, 0.75, 1.15], front: [0, 0.12, 1], rear: [0, 0.12, -1], left: [-1, 0.12, 0], right: [1, 0.12, 0], top: [0.0001, 1, 0.0001], dimetric: [-0.55, 0.45, 1] };
    function view(k) {
      const c0 = bounds.getCenter(new T.Vector3()), sz = bounds.getSize(new T.Vector3()), R = Math.max(sz.x, sz.y, sz.z) * 1.15 + 600, d = DIRS[k] || DIRS.iso;
      const dir = new T.Vector3(...d).normalize();
      persp.position.copy(c0).addScaledVector(dir, R * 1.35); controls.target.copy(c0); controls.update();
      orthoC.position.copy(c0).addScaledVector(dir, R * 3); orthoC.lookAt(c0); const w = host.clientWidth || 800, h = host.clientHeight || 500, k2 = R * 0.62; orthoC.top = k2; orthoC.bottom = -k2; orthoC.left = -k2 * w / h; orthoC.right = k2 * w / h; orthoC.updateProjectionMatrix();
      V.view = k; V.dirty = true;
    }
    V.setOrtho = (on) => { V.ortho = !!on; camera = V.ortho ? orthoC : persp; controls.enabled = !V.ortho; if (V.ortho) view(V.view || 'front'); V.dirty = true; };
    /* picking, dragging on the floor plane with grid snap, measuring */
    const ray = new T.Raycaster(), mouse = new T.Vector2(), plane = new T.Plane(new T.Vector3(0, 1, 0), 0);
    let drag = null;
    function pick(ev) { const r = renderer.domElement.getBoundingClientRect(); mouse.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(mouse, camera); return ray.intersectObjects(root.children, true)[0] || null; }
    renderer.domElement.addEventListener('pointerdown', (ev) => {
      if (ev.button !== 0) return; const hit = pick(ev);
      if (V.measure) { if (hit) { V.measure.pts.push(hit.point.clone()); if (V.measure.pts.length === 2) { const [a, b] = V.measure.pts; const done = { a, b, d: a.distanceTo(b) }; V.measure = null; V.showMeasure(done); opt.onMeasure && opt.onMeasure(done); } } return; }
      let o = hit && hit.object; while (o && !o.userData.inst) o = o.parent;
      const id = o ? o.userData.inst : null; V.select(id); opt.onSelect && opt.onSelect(id);
      if (id && ev.shiftKey) { const inst = E.model.byId(S.project, id); plane.constant = -E.model.world(S.project, inst).y; const pt = new T.Vector3(); ray.ray.intersectPlane(plane, pt); drag = { id, start: pt.clone(), x: inst.x, z: inst.z }; controls.enabled = false; renderer.domElement.setPointerCapture(ev.pointerId); }
    });
    renderer.domElement.addEventListener('pointermove', (ev) => { if (!drag) return; pick(ev); const pt = new T.Vector3(); if (!ray.ray.intersectPlane(plane, pt)) return; const snap = V.snap || 10, g = byInst.get(drag.id); if (!g) return;
      drag.nx = Math.round((drag.x + pt.x - drag.start.x) / snap) * snap; drag.nz = Math.round((drag.z + pt.z - drag.start.z) / snap) * snap; g.position.x += (drag.nx - drag.x) - (drag.dx || 0); g.position.z += (drag.nz - drag.z) - (drag.dz || 0); drag.dx = drag.nx - drag.x; drag.dz = drag.nz - drag.z; highlight(); });
    renderer.domElement.addEventListener('pointerup', () => { if (!drag) return; const d = drag; drag = null; controls.enabled = !V.ortho; if (d.nx != null) E.ops.setInstance(S, d.id, { x: d.nx, z: d.nz }, 'move component'); });
    let mGroup = null;
    V.startMeasure = () => { V.measure = { pts: [] }; };
    V.showMeasure = (m) => { if (mGroup) helpers.remove(mGroup); if (!m) { mGroup = null; V.dirty = true; return; } mGroup = new T.Group(); mGroup.add(new T.Line(new T.BufferGeometry().setFromPoints([m.a, m.b]), new T.LineBasicMaterial({ color: 0xd6332a, depthTest: false }))); helpers.add(mGroup); V.dirty = true; };
    /* public API */
    V.rebuild = build;
    V.select = (id) => { V.sel = id; highlight(); };
    V.setMode = (m) => { V.mode = m; build(); };
    V.setExplode = (v) => { V.explode = +v; build(); };
    V.setSection = (axis, frac) => { if (!axis) { V.section = null; build(); return; } const n = { x: [-1, 0, 0], y: [0, -1, 0], z: [0, 0, -1] }[axis]; const mn = bounds.min, mx = bounds.max, k = { x: 0, y: 1, z: 2 }[axis]; const v = [mn.x, mn.y, mn.z][k] + ([mx.x, mx.y, mx.z][k] - [mn.x, mn.y, mn.z][k]) * frac; clip[0].normal.set(...n); clip[0].constant = v; const was = !!V.section; V.section = { axis, frac }; if (!was) build(); V.dirty = true; };
    V.setIsolate = (sid) => { V.isolate = sid || null; build(); view(V.view || 'iso'); };
    V.view = 'iso'; V.go = view; V.fit = () => view(V.view || 'iso');
    V.focus = (id) => { const g = byInst.get(id); if (!g) return; const b = new T.Box3().setFromObject(g), c0 = b.getCenter(new T.Vector3()), R = b.getSize(new T.Vector3()).length() + 400; persp.position.copy(c0).add(new T.Vector3(-0.8, 0.6, 1).normalize().multiplyScalar(R * 1.6)); controls.target.copy(c0); V.dirty = true; };
    V.png = (scale) => { const w = host.clientWidth, h = host.clientHeight, s = scale || 2; renderer.setPixelRatio(s); renderer.setSize(w, h); renderer.render(scene, camera); const url = renderer.domElement.toDataURL('image/png'); renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1)); resize(); return url; };
    V.dispose = () => { cancelAnimationFrame(V.raf); ro.disconnect(); disposeRoot(); geos.forEach((g) => g.dispose()); edgeCache.forEach((g) => g.dispose()); Object.values(M).forEach((m) => m.dispose()); renderer.dispose(); renderer.forceContextLoss && renderer.forceContextLoss(); renderer.domElement.remove(); };
    V.stats = () => ({ meshes: (() => { let n = 0; root.traverse((o) => { if (o.isMesh) n++; }); return n; })(), instances: byInst.size, geometries: geos.size });
    controls.addEventListener('change', () => { V.dirty = true; });
    (function loop() { V.raf = requestAnimationFrame(loop); controls.update(); if (V.dirty || controls.enableDamping) { renderer.render(scene, camera); V.dirty = false; V.frames = (V.frames || 0) + 1; } })();
    S.on(() => build());
    resize(); build(); view('iso');
    return V;
  }

  /* software fallback: the same instances, as boxes in plan (left) and front elevation (right) */
  function fallback(host, S, V) {
    const cv = document.createElement('canvas'); cv.className = 'eos-fallback'; host.appendChild(cv);
    const note = document.createElement('p'); note.className = 'eos-fbnote'; note.textContent = 'WebGL is not available: plan and front elevation drawn from the project geometry (software fallback).'; host.appendChild(note);
    function draw() {
      const w = cv.width = host.clientWidth * (devicePixelRatio || 1), h = cv.height = (host.clientHeight - 24) * (devicePixelRatio || 1), x = cv.getContext('2d'), p = S.project;
      x.fillStyle = '#eef1f3'; x.fillRect(0, 0, w, h);
      const boxes = p.instances.map((i) => ({ i, b: E.dfm.aabb(p, i) }));
      if (!boxes.length) { x.fillStyle = '#68737b'; x.font = 14 * (devicePixelRatio || 1) + 'px system-ui'; x.fillText('Empty project', 20, 30); return; }
      const mn = [0, 1, 2].map((k) => Math.min(...boxes.map((o) => o.b.min[k]))), mx = [0, 1, 2].map((k) => Math.max(...boxes.map((o) => o.b.max[k])));
      const half = w / 2 - 30, sc = Math.min(half / (mx[0] - mn[0] || 1), (h - 60) / Math.max(mx[2] - mn[2], mx[1] - mn[1], 1));
      boxes.forEach(({ i, b }) => {
        x.strokeStyle = i.id === V.sel ? '#0e8a86' : '#2a2f34'; x.lineWidth = i.id === V.sel ? 3 : 1; x.fillStyle = 'rgba(200,206,211,.55)';
        const r1 = [20 + (b.min[0] - mn[0]) * sc, 30 + (b.min[2] - mn[2]) * sc, (b.max[0] - b.min[0]) * sc, (b.max[2] - b.min[2]) * sc];
        const r2 = [w / 2 + 10 + (b.min[0] - mn[0]) * sc, h - 20 - (b.max[1] - mn[1]) * sc, (b.max[0] - b.min[0]) * sc, (b.max[1] - b.min[1]) * sc];
        [r1, r2].forEach((r) => { x.fillRect(...r); x.strokeRect(...r); });
      });
      x.fillStyle = '#1d2226'; x.font = 12 * (devicePixelRatio || 1) + 'px system-ui'; x.fillText('PLAN', 20, 20); x.fillText('FRONT ELEVATION', w / 2 + 10, 20);
    }
    Object.assign(V, { rebuild: draw, select: (id) => { V.sel = id; draw(); }, setMode() {}, setExplode() {}, setSection() {}, setIsolate() {}, go() {}, fit() {}, focus() {}, setOrtho() {}, startMeasure() {}, showMeasure() {}, png: () => cv.toDataURL('image/png'), dispose: () => { cv.remove(); note.remove(); }, stats: () => ({ fallback: true }) });
    new ResizeObserver(draw).observe(host); S.on(draw); draw();
    return V;
  }
  E.viewport = { create, libShapes, shapesFor };
})(globalThis.EOS = globalThis.EOS || {});

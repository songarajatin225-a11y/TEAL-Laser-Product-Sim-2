/* contact sheet: every detail3d part on its own, for close inspection (tools only) */
const T = THREE, std = (c, r, m, o) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: r, metalness: m }, o || {}));
const M = { paint: std(0xf3f4f5, 0.62, 0), panel: std(0xe6e9eb, 0.6, 0), alu: std(0xc9ced3, 0.32, 0.75), aluDark: std(0x8e969d, 0.38, 0.7), steel: std(0xb4bac0, 0.25, 0.9), black: std(0x24272b, 0.55, 0.2), teal: std(0x0e8a86, 0.4, 0.15), yellow: std(0xf2c200, 0.5, 0), red: std(0xd6332a, 0.45, 0), green: std(0x2f8a5b, 0.45, 0), glass: new T.MeshPhysicalMaterial({ color: 0xcfe9e7, roughness: 0.06, transparent: true, opacity: 0.2, depthWrite: false, side: T.DoubleSide }), work: std(0x3a6b50, 0.6, 0), sheet: std(0xaab6bc, 0.35, 0.8) };
const SIZES = { cabinet: [600, 850, 400], galvo: [200, 240, 220], head: [150, 340, 180], box: [480, 160, 400], gantry: [800, 380, 450], servo: [160, 160, 180], rail: [500, 45, 90], screw: [700, 100, 110], camera: [100, 150, 120], hmi: [320, 230, 150], light: [65, 300, 65], conveyor: [1100, 180, 260], tower: [350, 650, 350], disc: [500, 150, 500], robot: [450, 850, 450], fixture: [300, 70, 250], frameBase: [1400, 750, 900], panel: [1400, 1400, 60], door: [600, 1000, 65], plate: [1300, 50, 800], cylX: [240, 85, 80], mount: [85, 100, 85], sensor: [65, 85, 50], bar: [400, 60, 50], bed: [850, 160, 650], slab: [280, 18, 190], bridge: [500, 460, 420], envelope: [200, 200, 200] };
const r = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.outputEncoding = T.sRGBEncoding; r.shadowMap.enabled = true;
const pm = new T.PMREMGenerator(r), env = pm.fromScene(new T.RoomEnvironment(), 0.04).texture;
Object.entries(SIZES).forEach(([k, [w, h, d]]) => {
  const s = new T.Scene(); s.background = new T.Color(0xf4f6f7); s.environment = env;
  s.add(new T.HemisphereLight(0xffffff, 0xb8c0c6, 0.55)); const L = new T.DirectionalLight(0xffffff, 1.25); L.position.set(-w, h * 2 + 500, d + 600); L.castShadow = true; s.add(L);
  const g = TEALDetail.build(T, M, k, w, h, d); s.add(g);
  const b = new T.Box3().setFromObject(g), c = b.getCenter(new T.Vector3()), R = b.getSize(new T.Vector3()).length();
  const cam = new T.PerspectiveCamera(30, 300 / 220, 1, 1e5); cam.position.copy(c).add(new T.Vector3(-0.7, 0.55, 1).normalize().multiplyScalar(R * 1.55)); cam.lookAt(c);
  r.setSize(300, 220); r.render(s, cam);
  const div = document.createElement('div'); div.className = 'c'; const im = new Image(); im.src = r.domElement.toDataURL(); im.style.width = '100%'; div.append(im); div.insertAdjacentHTML('beforeend', '<b>' + k + ' · ' + g.children.length + '</b>'); document.getElementById('g').append(div);
});
document.title = 'ready';

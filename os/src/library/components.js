/* TEAL Engineering OS — library/components
 *
 * The qualified component library, shared by every machine, station and template.
 * Each record carries every field the library schema defines (docs/SCHEMAS.md).
 * Fields with no verified source stay null: there are no invented manufacturer part
 * numbers, prices, masses or ratings. Approval status starts at 'concept'.
 *
 * Records 1–51 are the V8R5 Custom Machine Builder modules (same names, envelopes,
 * make/buy and child-part lists), so V8R5 projects import without loss. The
 * parametric families after them generate their geometry and BOM quantities from
 * parameters (geometry/parametric.js).
 */
(function (E) {
  'use strict';
  /* [legacy kind, name, category, [w, d, h] mm, colour, make/buy, geometry, child parts] */
  const LEGACY = [
  ['frame', "Base frame", 'Mechanical', [1400, 900, 750], 0xe4e5df, 'Fabricate', 'frameBase', ["Welded frame", "Machined mounting plate", "Levelling feet", "Anchor hardware"]],
  ['guard', "Guard panel", 'Safety', [1400, 60, 1400], 0xe8e6dd, 'Fabricate', 'panel', ["Guard panel", "Window frame", "Guard fixings"]],
  ['door', "Interlocked access door", 'Safety', [600, 65, 1000], 0xeceae2, 'Integrate', 'door', ["Door assembly", "Guard lock", "Handle", "Hinge / slide"]],
  ['deck', "Process deck", 'Mechanical', [1300, 800, 50], 0x9da9ad, 'Fabricate', 'plate', ["Machined plate", "Datum features", "Mounting hardware"]],
  ['laser', "Laser source module", 'Laser & optics', [480, 400, 160], 0x344a55, 'Buy', 'box', ["Laser source", "Power / communication cable", "Mounting kit"]],
  ['head', "Galvo + focus head", 'Laser & optics', [200, 220, 240], 0x314b55, 'Integrate', 'galvo', ["Galvo head", "Scan lens", "Mounting adapter", "Control cable"]],
  ['weld', "Welding head", 'Laser & optics', [150, 180, 340], 0x899ca4, 'Integrate', 'head', ["Weld head", "Protective window", "Gas nozzle", "Mounting bracket"]],
  ['gantry', "XYZ gantry module", 'Motion & automation', [800, 450, 380], 0x8a9ba3, 'Integrate', 'gantry', ["Linear rails", "Servo motors", "Carriages", "Energy chain", "Encoder"]],
  ['camera', "Vision module", 'Vision & metrology', [100, 120, 150], 0x253d47, 'Integrate', 'camera', ["Camera", "Lens", "Illumination", "Mounting bracket"]],
  ['fixture', "Workpiece fixture", 'Fixtures & workpiece', [300, 250, 70], 0x8a969c, 'Fabricate', 'fixture', ["Nest plate", "Locators", "Clamp", "Presence sensor"]],
  ['conveyor', "Conveyor module", 'Material handling', [1100, 260, 180], 0x788e96, 'Integrate', 'conveyor', ["Conveyor rails", "Belts", "Drive", "Stopper", "Sensors"]],
  ['magazine', "Magazine elevator", 'Material handling', [350, 350, 650], 0x85959c, 'Integrate', 'tower', ["Magazine guides", "Elevator drive", "Pusher", "Slot sensor"]],
  ['tray', "JEDEC tray stacker", 'Material handling', [350, 300, 450], 0x8c9fa5, 'Integrate', 'tower', ["Tray supports", "Lift module", "Transfer mechanism", "Sensors"]],
  ['rotary', "Rotary indexer", 'Motion & automation', [500, 500, 150], 0x84979d, 'Integrate', 'disc', ["Index table", "Drive", "Fixture plates", "Position sensor"]],
  ['robot', "Robot envelope / arm concept", 'Motion & automation', [450, 450, 850], 0xd59c3d, 'Buy', 'robot', ["Robot", "Controller", "End effector", "Dress pack"]],
  ['cabinet', "Electrical cabinet", 'Electrical & controls', [600, 400, 850], 0xe2e4e1, 'Integrate', 'cabinet', ["Cabinet", "PLC", "Safety controller", "Drives", "Power supply", "Terminal blocks"]],
  ['hmi', "Operator HMI", 'Electrical & controls', [320, 150, 230], 0x344950, 'Buy', 'hmi', ["Panel PC", "Mounting arm", "Operator buttons"]],
  ['exhaust', "Fume extraction unit", 'Pneumatic & utilities', [360, 460, 600], 0x6c8189, 'Buy', 'cabinet', ["Extractor", "Filter set", "Duct interface", "Flow monitor"]],
  ['chiller', "Cooling unit", 'Pneumatic & utilities', [450, 650, 650], 0x9aa8aa, 'Buy', 'cabinet', ["Chiller", "Hose connections", "Flow / temperature interface"]],
  ['custom', "Custom envelope", 'Custom', [200, 200, 200], 0x0e8a86, 'TBD', 'envelope', ["Custom subsystem — define actual parts"]],
  ['canopy', "Sheet-metal roof canopy", 'Mechanical', [1400, 900, 65], 0xecece4, 'Fabricate', 'panel', ["Formed roof panel", "Mounting brackets", "Fasteners"]],
  ['rail', "Linear guide pair", 'Motion & automation', [500, 90, 45], 0x9aa8af, 'Buy', 'rail', ["Rail", "Carriage", "Fasteners"]],
  ['servo', "Servo motor and drive", 'Motion & automation', [160, 180, 160], 0x354851, 'Buy', 'servo', ["Servo motor", "Drive", "Encoder cable"]],
  ['screw', "Ball screw axis", 'Motion & automation', [700, 110, 100], 0x9caeb4, 'Integrate', 'screw', ["Ball screw", "Nut", "Support bearings", "Coupling"]],
  ['optic', "Beam expander / relay optics", 'Laser & optics', [200, 100, 100], 0x344a55, 'Buy', 'cylX', ["Optic assembly", "Mount", "Alignment hardware"]],
  ['mirror', "Beam steering mirror", 'Laser & optics', [85, 85, 100], 0x889ba5, 'Buy', 'mount', ["Mirror", "Kinematic mount"]],
  ['sensor', "Displacement / proximity sensor", 'Vision & metrology', [65, 50, 85], 0x304650, 'Buy', 'sensor', ["Sensor", "Mount", "Cable"]],
  ['valve', "Pneumatic manifold", 'Pneumatic & utilities', [280, 100, 120], 0x83989e, 'Buy', 'box', ["Valve manifold", "Solenoids", "Fittings"]],
  ['cylinder', "Pneumatic cylinder", 'Pneumatic & utilities', [240, 80, 85], 0x93a6ab, 'Buy', 'cylX', ["Cylinder", "Rod end", "Sensors"]],
  ['ffu', "Fan filter unit", 'Pneumatic & utilities', [600, 450, 180], 0xe5e5dc, 'Buy', 'box', ["FFU", "Filter", "Monitor"]],
  ['ionizer', "Ionizer bar", 'Pneumatic & utilities', [400, 50, 60], 0xa9b6b8, 'Buy', 'bar', ["Ionizer", "Power cable"]],
  ['vacuum', "Vacuum generation module", 'Pneumatic & utilities', [220, 150, 140], 0x708d95, 'Buy', 'box', ["Vacuum generator", "Filter", "Pressure switch"]],
  ['gas', "Shield gas control", 'Pneumatic & utilities', [200, 150, 250], 0x80949a, 'Integrate', 'box', ["Regulator", "Flow controller", "Valve"]],
  ['plc', "PLC / I/O rack", 'Electrical & controls', [250, 120, 180], 0x344a55, 'Buy', 'box', ["PLC", "I/O modules", "Network interface"]],
  ['drive', "Servo drive rack", 'Electrical & controls', [300, 150, 240], 0x455e69, 'Buy', 'box', ["Servo drives", "Power terminals"]],
  ['safety', "Safety controller", 'Safety', [150, 100, 150], 0xcab74b, 'Buy', 'box', ["Safety controller", "Safety I/O"]],
  ['light', "Stack light", 'Safety', [65, 65, 300], 0x2f8a5b, 'Buy', 'light', ["Stack light", "Mount"]],
  ['picker', "Pick and place module", 'Motion & automation', [450, 250, 400], 0x8a9da5, 'Integrate', 'gantry', ["Slide", "Gripper", "Sensors"]],
  ['buffer', "WIP buffer / nest rack", 'Material handling', [600, 350, 500], 0x9cacae, 'Fabricate', 'tower', ["Rack", "Nest", "Sensors"]],
  ['spindle', "Precision rotary axis", 'Motion & automation', [220, 220, 170], 0x84979d, 'Buy', 'disc', ["Rotary stage", "Encoder", "Drive"]],
  ['profile', "3D profilometer", 'Vision & metrology', [160, 100, 160], 0x344a55, 'Buy', 'camera', ["Profile sensor", "Controller", "Mount"]],
  ['cuthead', "Precision laser cutting head", 'Laser & optics', [160, 180, 340], 0x71838c, 'Integrate', 'head', ["Cutting head", "Focusing optics", "Protective window", "Nozzle assembly", "Height sensor", "Mounting adapter", "Assist gas interface"]],
  ['cutbed', "Slat cutting bed / scrap tray", 'Mechanical', [850, 650, 160], 0x65747b, 'Fabricate', 'bed', ["Slat frame", "Replaceable slats", "Scrap tray", "Bed mounting hardware"]],
  ['sheet', "Sheet workpiece reference", 'Fixtures & workpiece', [550, 400, 4], 0xaab6bc, 'Customer', 'slab', ["Sheet / coupon — customer input"]],
  ['pcbwork', "PCB assembly reference", 'Fixtures & workpiece', [280, 190, 18], 0x317b54, 'Customer', 'slab', ["PCB assembly — customer input"]],
  ['solderhead', "Selective laser soldering optics", 'Laser & optics', [150, 170, 250], 0x455d67, 'Integrate', 'head', ["Laser processing head", "Focusing optics", "Protective window", "Coaxial vision interface", "Mounting adapter"]],
  ['wirefeed', "Solder wire feed module", 'Material handling', [280, 180, 240], 0x66777e, 'Integrate', 'box', ["Wire spool holder", "Feed rollers", "Feed motor", "Wire guide", "Feed nozzle", "Wire presence sensor"]],
  ['pyro', "Process pyrometer", 'Vision & metrology', [85, 85, 155], 0x314c55, 'Buy', 'sensor', ["Pyrometer", "Optical mount", "Signal cable", "Calibration evidence"]],
  ['dispenser', "Flux / paste dispenser option", 'Pneumatic & utilities', [90, 90, 200], 0x7d9299, 'Integrate', 'head', ["Dispenser", "Valve", "Reservoir", "Nozzle", "Mounting bracket"]],
  ['gasrack', "Assist gas interface rack", 'Pneumatic & utilities', [280, 200, 500], 0x56859d, 'Integrate', 'tower', ["Gas regulator", "Isolation valve", "Pressure monitor", "Flow interface", "Mounting rack"]],
  ['inspection', "Inspection station bridge", 'Vision & metrology', [500, 420, 460], 0x82959b, 'Integrate', 'bridge', ["Bridge frame", "Inspection camera", "Lens", "Lighting", "Calibration artifact", "Mounting hardware"]],  ];
  const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
  const PORTS = {
    'Laser & optics': [['power', 'electrical'], ['comm', 'signal'], ['fiber', 'optical'], ['cool', 'cooling']],
    'Motion & automation': [['power', 'electrical'], ['encoder', 'signal'], ['air', 'pneumatic']],
    'Electrical & controls': [['mains', 'electrical'], ['comm', 'signal']],
    'Pneumatic & utilities': [['air', 'pneumatic'], ['power', 'electrical']],
    'Vision & metrology': [['power', 'electrical'], ['comm', 'signal']],
    'Material handling': [['power', 'electrical'], ['io', 'signal'], ['air', 'pneumatic']],
    'Safety': [['io', 'signal']]
  };
  function record(o) {
    return Object.assign({
      id: '', rev: 'A', cat: 'Custom', name: '', desc: '', kind: 'assembly', makeBuy: 'TBD', dims: [100, 100, 100], color: 0xd8dcdf, geom: 'box',
      params: [], parts: [], ports: [],
      mfr: null, mpn: null, mass: null, material: null, drawing: null, cad: null, datasheet: null, specs: null,
      cost: null, supplier: null, lead: null, coo: null, alternates: [], evidence: null, approval: 'concept', spare: null,
      legacyKinds: [], source: 'TEAL concept library'
    }, o);
  }
  const DIM_PARAMS = [{ k: 'w', n: 'Width', u: 'mm' }, { k: 'd', n: 'Depth', u: 'mm' }, { k: 'h', n: 'Height', u: 'mm' }];
  const LIB = [];
  LEGACY.forEach(([k, n, cat, dims, color, mb, geom, parts]) => {
    LIB.push(record({ id: 'lib-' + k, name: n, cat, dims, color, makeBuy: mb, geom, params: DIM_PARAMS, legacyKinds: [k],
      kind: parts.length > 1 ? 'assembly' : 'part',
      parts: parts.map((pn) => ({ key: slug(pn), name: pn, qty: null })),        /* quantities are entered or derived, never assumed */
      ports: (PORTS[cat] || []).map(([key, kind]) => ({ key, kind })),
      source: 'V8R5 Custom Machine Builder module library' }));
  });
  /* ---- parametric families: geometry and quantities from parameters ---------------- */
  LIB.push(record({ id: 'par-extrusion-frame', name: 'Aluminium extrusion frame', cat: 'Mechanical', geom: 'extrusionFrame', makeBuy: 'Fabricate', color: 0xc9ced3, dims: [1400, 1000, 1800],
    material: 'Aluminium extrusion (alloy to be specified)', param: 'extrusionFrame',
    params: [...DIM_PARAMS, { k: 'profile', n: 'Profile size', u: 'mm', v: 45, opts: [30, 40, 45, 60, 80] }, { k: 'levels', n: 'Horizontal levels', v: 3, min: 2, max: 6 }, { k: 'mid', n: 'Mid uprights per long side', v: 1, min: 0, max: 4 }],
    parts: [{ key: 'upright', name: 'Upright profile', geo: true }, { key: 'long', name: 'Long rail profile', geo: true }, { key: 'short', name: 'Short rail profile', geo: true },
      { key: 'bracket', name: 'Corner bracket set', geo: true }, { key: 'tnut', name: 'T-nut and screw set', geo: true }, { key: 'endcap', name: 'Profile end cap', geo: true }, { key: 'foot', name: 'Levelling foot', geo: true }] }));
  LIB.push(record({ id: 'par-welded-base', name: 'Welded steel machine base', cat: 'Mechanical', geom: 'weldedBase', makeBuy: 'Fabricate', color: 0xf3f4f5, dims: [1400, 900, 800],
    material: 'Structural steel tube (section and grade to be specified)', param: 'weldedBase',
    params: [...DIM_PARAMS, { k: 'tube', n: 'Tube section', u: 'mm', v: 60, opts: [40, 50, 60, 80, 100] }, { k: 'cross', n: 'Cross members', v: 2, min: 0, max: 8 }, { k: 'castors', n: 'Castors (0 = feet only)', v: 0, opts: [0, 4] }],
    parts: [{ key: 'post', name: 'Vertical tube', geo: true }, { key: 'rail', name: 'Longitudinal tube', geo: true }, { key: 'cross', name: 'Transverse tube', geo: true },
      { key: 'foot', name: 'Levelling foot', geo: true }, { key: 'castor', name: 'Castor', geo: true }, { key: 'skin', name: 'Powder-coat finish (area)', geo: true }] }));
  LIB.push(record({ id: 'par-plate', name: 'Machined mounting plate', cat: 'Mechanical', geom: 'plate', makeBuy: 'Fabricate', kind: 'part', color: 0xb4bac0, dims: [400, 300, 15],
    material: null, param: 'plate',
    params: [{ k: 'w', n: 'Width', u: 'mm' }, { k: 'd', n: 'Depth', u: 'mm' }, { k: 'h', n: 'Thickness', u: 'mm' }, { k: 'material', n: 'Material', v: '', text: true },
      { k: 'holes', n: 'Hole patterns', pattern: true }],
    parts: [{ key: 'blank', name: 'Plate blank', geo: true }, { key: 'holes', name: 'Machined holes (all patterns)', geo: true }, { key: 'fasteners', name: 'Fasteners for hole patterns', geo: true }] }));
  LIB.push(record({ id: 'par-sheet-panel', name: 'Sheet-metal panel', cat: 'Mechanical', geom: 'sheetPanel', makeBuy: 'Fabricate', kind: 'part', color: 0xe6e9eb, dims: [800, 2, 1200],
    material: null, param: 'sheetPanel',
    params: [{ k: 'w', n: 'Width', u: 'mm' }, { k: 'd', n: 'Sheet thickness', u: 'mm' }, { k: 'h', n: 'Height', u: 'mm' }, { k: 'flange', n: 'Flange depth', u: 'mm', v: 20 },
      { k: 'vents', n: 'Vent slot rows', v: 0, min: 0, max: 12 }, { k: 'window', n: 'Window opening (% of height)', v: 0, min: 0, max: 70 }],
    parts: [{ key: 'blank', name: 'Flat blank (area)', geo: true }, { key: 'bends', name: 'Bends', geo: true }, { key: 'vents', name: 'Vent slots', geo: true }] }));
  LIB.push(record({ id: 'par-servo-axis', name: 'Servo linear axis', cat: 'Motion & automation', geom: 'servoAxis', makeBuy: 'Integrate', color: 0xc9ced3, dims: [800, 160, 110],
    param: 'servoAxis',
    params: [{ k: 'w', n: 'Stroke + carriage length', u: 'mm' }, { k: 'd', n: 'Width', u: 'mm' }, { k: 'h', n: 'Height', u: 'mm' }, { k: 'stroke', n: 'Stroke', u: 'mm', v: 500 },
      { k: 'speed', n: 'Speed', u: 'mm/s', v: null }, { k: 'accel', n: 'Acceleration', u: 'mm/s²', v: null }, { k: 'payload', n: 'Payload', u: 'kg', v: null }],
    parts: [{ key: 'rail', name: 'Linear guide rail', geo: true }, { key: 'carriage', name: 'Guide carriage', geo: true }, { key: 'screw', name: 'Ball screw', geo: true },
      { key: 'bearing', name: 'Screw support bearing', geo: true }, { key: 'coupling', name: 'Coupling', geo: true }, { key: 'motor', name: 'Servo motor', geo: true }, { key: 'drive', name: 'Servo drive', geo: true }, { key: 'chain', name: 'Energy chain (length)', geo: true }],
    ports: [{ key: 'power', kind: 'electrical' }, { key: 'encoder', kind: 'signal' }] }));
  LIB.push(record({ id: 'par-pneu-fixture', name: 'Pneumatic clamping fixture', cat: 'Fixtures & workpiece', geom: 'clampFixture', makeBuy: 'Fabricate', color: 0xb4bac0, dims: [300, 250, 80],
    param: 'clampFixture',
    params: [...DIM_PARAMS, { k: 'clamps', n: 'Clamps', v: 2, min: 1, max: 8 }, { k: 'locators', n: 'Locating pins', v: 2, min: 0, max: 6 }],
    parts: [{ key: 'nest', name: 'Nest plate', geo: true }, { key: 'clamp', name: 'Pneumatic clamp', geo: true }, { key: 'pin', name: 'Locating pin', geo: true }, { key: 'sensor', name: 'Part-presence sensor', geo: true }, { key: 'valve', name: 'Clamp valve', geo: true }],
    ports: [{ key: 'air', kind: 'pneumatic' }, { key: 'io', kind: 'signal' }] }));

  const BY = new Map(LIB.map((c) => [c.id, c]));
  const LEG = new Map(); LIB.forEach((c) => c.legacyKinds.forEach((k) => LEG.set(k, c)));
  const CATS = [...new Set(LIB.map((c) => c.cat))];
  E.lib = {
    all: () => LIB.slice(), cats: CATS,
    get: (id) => BY.get(id) || (id === 'custom-envelope' ? BY.get('lib-custom') : null),
    fromLegacyKind: (k) => LEG.get(k) || (k === 'adapterplate' ? BY.get('par-plate') : null),
    search: (q, cat) => { q = String(q || '').toLowerCase(); return LIB.filter((c) => (!cat || c.cat === cat) && (!q || (c.name + ' ' + c.cat + ' ' + c.id).toLowerCase().includes(q))); },
    defaults: (c) => { const o = {}; (c.params || []).forEach((p) => { if (p.pattern) o[p.k] = []; else if ('v' in p) o[p.k] = p.v; }); o.w = c.dims[0]; o.d = c.dims[1]; o.h = c.dims[2]; return o; }
  };
})(globalThis.EOS = globalThis.EOS || {});

/* TEAL Engineering OS — library/stations and library/equipment-templates
 *
 * Stations and equipment are compositions of library components, never separate code.
 * A station template lists components with local positions (mm, y up, station origin
 * at floor centre). An equipment template lists stations in process order plus the
 * machine-level items. The V8R3 station types are kept under their own keys.
 */
(function (E) {
  'use strict';
  /* [component id, x, y, z, params override] — y is the height of the item's base */
  const BASE = [['par-welded-base', 0, 0, 0, { w: 1300, d: 1000, h: 800, cross: 2 }], ['par-plate', 0, 800, 0, { w: 1200, d: 900, h: 20, material: '', holes: [] }]];
  const ST = {
    blank: { n: 'Blank custom station', fp: [1300, 1000], items: [] },
    load: { n: 'Load / transfer station', fp: [1300, 1000], items: [...BASE, ['lib-conveyor', 0, 820, 0], ['par-pneu-fixture', 0, 1000, 0], ['lib-sensor', 300, 1000, 0]] },
    manual: { n: 'Manual loading station', fp: [1300, 1000], items: [...BASE, ['par-pneu-fixture', 0, 820, 120], ['lib-safety', -500, 820, 380], ['lib-light', 560, 820, -420]] },
    magazine: { n: 'Magazine loading station', fp: [1300, 1000], items: [...BASE, ['lib-magazine', -350, 820, 0], ['lib-conveyor', 250, 820, 0], ['lib-picker', 250, 1010, 0]] },
    tray: { n: 'JEDEC tray handling station', fp: [1300, 1000], items: [...BASE, ['lib-tray', -380, 820, 0], ['lib-tray', 380, 820, 0], ['lib-picker', 0, 1280, 0]] },
    robot: { n: 'Robotic handling station', fp: [1500, 1300], items: [['par-welded-base', 0, 0, 0, { w: 1500, d: 1300, h: 750 }], ['lib-robot', 0, 750, 0], ['par-pneu-fixture', 450, 750, 300], ['lib-buffer', -500, 750, -350]] },
    vision: { n: 'Vision alignment station', fp: [1300, 1000], items: [...BASE, ['par-pneu-fixture', 0, 820, 0], ['lib-inspection', 0, 820, 0]] },
    mark: { n: 'Laser marking station', fp: [1300, 1000], items: [...BASE, ['par-pneu-fixture', 0, 820, 0], ['par-extrusion-frame', 0, 820, -300, { w: 700, d: 260, h: 650, profile: 40, levels: 2, mid: 0 }], ['lib-head', 0, 1180, -200], ['lib-laser', -380, 820, 280], ['lib-camera', 260, 1250, -200]] },
    weld: { n: 'Micro-welding station', fp: [1300, 1000], items: [...BASE, ['par-pneu-fixture', 0, 820, 0], ['lib-gantry', 0, 820, -200], ['lib-weld', 0, 1080, 0], ['lib-gas', -450, 820, 300], ['lib-camera', 260, 1250, 0]] },
    cut: { n: 'Precision laser cutting station', fp: [1500, 1200], items: [['par-welded-base', 0, 0, 0, { w: 1500, d: 1200, h: 800 }], ['lib-cutbed', 0, 800, 0], ['lib-sheet', 0, 960, 0], ['lib-gantry', 0, 800, -140, { w: 1250, h: 620 }], ['lib-cuthead', 0, 1000, 0], ['lib-gasrack', 650, 800, 450], ['lib-camera', 260, 1250, 50]] },
    solder: { n: 'Selective laser soldering station', fp: [1300, 1000], items: [...BASE, ['par-pneu-fixture', 0, 820, 0], ['lib-pcbwork', 0, 900, 0], ['lib-gantry', 0, 820, -140, { w: 900, h: 470 }], ['lib-solderhead', 0, 1000, 0], ['lib-wirefeed', -480, 820, 220], ['lib-pyro', 180, 1150, 0], ['lib-camera', 300, 1150, 50]] },
    clean: { n: 'Laser cleaning station', fp: [1500, 1300], items: [['par-welded-base', 0, 0, 0, { w: 1500, d: 1300, h: 750 }], ['lib-robot', -350, 750, 0], ['lib-head', -350, 1500, 250], ['par-pneu-fixture', 300, 750, 0, { w: 500, d: 400 }], ['lib-exhaust', 600, 750, -450]] },
    inspect: { n: 'Quality inspection station', fp: [1300, 1000], items: [...BASE, ['par-pneu-fixture', 0, 820, 0], ['lib-inspection', 0, 820, 0], ['lib-hmi', 450, 1200, 300]] },
    rotary: { n: 'Rotary indexing station', fp: [1300, 1300], items: [['par-welded-base', 0, 0, 0, { w: 1300, d: 1300, h: 800 }], ['lib-rotary', 0, 800, 0]] },
    buffer: { n: 'Buffer station', fp: [900, 700], items: [['par-welded-base', 0, 0, 0, { w: 900, d: 700, h: 750 }], ['lib-buffer', 0, 750, 0]] },
    unload: { n: 'Unload / reject station', fp: [1300, 1000], items: [...BASE, ['lib-conveyor', 0, 820, 0], ['lib-picker', 0, 1010, 0], ['lib-tray', 380, 820, 300]] }
  };
  /* machine-level items: placed relative to the line's start, beside it */
  const MACHINE = [['lib-cabinet', 0, 0, 900], ['lib-hmi', 0, 1100, 650], ['lib-light', 0, 0, -650], ['lib-exhaust', 0, 0, 900]];
  /* equipment templates: Mode A starting points (stations in process order) */
  const EQ = {
    semi: { n: 'Semiconductor laser marking', platform: 'LMS-SEMI', family: 'Mark', stations: ['magazine', 'vision', 'mark', 'inspect', 'unload'], twin: 'semi' },
    pcb: { n: 'Dual-head CO₂ PCB marking', platform: 'LMS-PCB', family: 'Mark', stations: ['load', 'mark', 'mark', 'inspect', 'unload'], twin: 'pcb' },
    fiber: { n: 'Fiber laser marking workstation', platform: 'FLM-25', family: 'Mark', stations: ['manual', 'mark'], twin: 'fiber' },
    mw: { n: 'Laser micro-welding', platform: 'µWELD', family: 'Weld', stations: ['manual', 'weld', 'inspect'], twin: 'mw' },
    cut: { n: 'Precision laser cutting', platform: 'V8R3 cutting', family: 'Cut', stations: ['load', 'cut', 'unload'] },
    solder: { n: 'Selective laser soldering', platform: 'V8R3 soldering', family: 'Solder', stations: ['load', 'vision', 'solder', 'inspect', 'unload'] },
    clean: { n: 'Laser cleaning cell', platform: 'Cleaning concept', family: 'Clean', stations: ['manual', 'clean'] },
    line: { n: 'Integrated production line', platform: 'Multi-station', family: 'Automation', stations: ['magazine', 'vision', 'mark', 'weld', 'inspect', 'buffer', 'unload'] },
    blank: { n: 'Blank custom machine', platform: 'Custom', family: 'Custom', stations: [] }
  };
  E.stations = { ST, EQ, MACHINE, types: () => Object.keys(ST), templates: () => Object.keys(EQ) };
})(globalThis.EOS = globalThis.EOS || {});

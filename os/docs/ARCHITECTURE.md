# TEAL Engineering OS V8R5 — architecture

## 1. Source audit of the V8R5_2 baseline (`TEAL_Laser_Engineering_OS_V8R5_2.html`, 2.1 MB)

| Area | Finding | Consequence | Handling in V8R5 Universal |
|---|---|---|---|
| Embedded assets | `LIB64` (three.js r147 + 3 add-ons, 702 KB decoded), `SHELL64` (4 simulations, 590 KB), `THUMBS` (4 JPEGs), all base64 inline | 2 MB parsed on every load; each simulation is decoded and rebuilt on open; no caching | three.js is loaded once and shared; the 4 simulations stay untouched in the legacy file |
| Override chains | 17 saved-original overrides (`originalMesh8`, `oldMeshR`, `prevProps4`, `previousPartRowsR`, `origRender…`). `meshModule` is redefined 7 times, `render8` and `properties` 4 times each, and `choose` 3 times | Behaviour depends on script order; a fix in one layer can be shadowed by a later one | One implementation per function, in named modules (`os/src/*`) |
| BOM identity | `partRows8()` builds line ids as `m.id + '.' + (i + 1)`, the array index of a child part | Re-ordering a module's part list re-labels the BOM lines and any PR data attached to them | Line ids are `<instance id>/<stable key>`; the key comes from the part name, not its index |
| Version labels | The title says “V8R Realism Edition”, the overview says “V5 Final Engineering Edition” and the builder says “V8R5”; layers are labelled V8R2–V8R5 | Unclear which build a record came from | One schema (`teal-eos/1`) and one product label |
| Simulation state | Each of the 4 iframe simulations runs its own clock; the custom-machine cycle (`sim5`) is a fifth, separate runtime | No common timeline across machines | Not unified yet (backlog P5); the legacy simulations stay available unchanged |
| Persistence | `teal-custom-concept-v1` (builder) and `teal-studio-v2` (studio), with no schema version | Migration cannot be detected | `teal-eos-project-v1`, with schema field, validation and an importer for `teal-custom-concept-v1`; the old record is never overwritten |
| Limits | 200 modules / 40 stations, enforced with `alert` | — | 2000 instances / 100 stations, enforced in the model with an error message |

## 2. Modules (one implementation each, used by every machine)

```
os/src/core/model.js            project model, ids, schema, validation, store (undo/redo, persistence), V8R5 import
os/src/core/ops.js              editing operations: components, stations, duplicate/move/connect, templates
os/src/library/components.js    qualified component library (57 records, all schema fields)
os/src/library/stations.js      16 station types, 9 equipment templates (6 V8R5 platforms + cleaning + line + blank)
os/src/geometry/parametric.js   parametric families: shapes, cut lists and BOM quantities from one parameter set
os/src/manufacturing/bom.js     geometry-linked BOM, aggregation, where-used, costing
os/src/procurement/pr.js        SCM draft requisition: scopes, dispositions, validation, CSV / JSON / printable
os/src/validation/dfm.js        DFM/DFA screening rules + release (reviews, invalidation, snapshots, compare)
os/src/documents/package.js     engineering package ZIP with a 37-item manifest
os/src/rendering/viewport.js    the 3D viewport (three.js r147) + software fallback
os/src/ui/app.js                the common engineering layout
```

Each file is a plain script that adds to `globalThis.EOS`, with no imports. The same files therefore run in the browser, in Node's `vm` for the unit tests, and inlined into the offline file. The load order is fixed in `os/index.html` and `tools/os/build.mjs`, and the build fails if the two differ.

## 3. Data flow

```
user action ─► E.ops.* ─► store.commit(label, fn) ─► project (single state)
                                   │  undo snapshot, persist, invalidate reviews
                                   └─► listeners ─► viewport.rebuild · tree · properties · BOM · DFM · PR · costing · status
```

Derived outputs (BOM rows, costs, findings, PR state, package) are computed from the project on demand, never stored. The 3D model, the BOM and the requisition therefore cannot disagree.

## 4. Compatibility mode

The V8R5_2 file ships unchanged as `legacy/TEAL_Laser_Engineering_OS_V8R5_2.html`, linked from the header. That keeps the four dedicated simulations, the V8R3 cutting and soldering pages, the V8R2 installation tools, the V8R4 station build and SCM tools, and the Engineering Studio exactly as they were. V8R5 projects move into the common model through the importer (`fromLegacy`). The original record is left in place.

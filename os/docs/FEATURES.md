# Feature status against the master development prompt

Status key: **Done** means implemented and covered by automated tests. **Partial** means implemented in part, with the gap stated. **Legacy** means available unchanged in the V8R5_2 compatibility file. **Backlog** means not started in this release.

| § | Capability | Status | Notes |
|---|---|---|---|
| 2 | Source audit of the baseline | Done | ARCHITECTURE.md §1 |
| 3 | Develop once, reuse everywhere | Done | One module per engine; templates are data |
| 4 | Six V8R5 platforms + cleaning + line | Done (templates) | Dedicated V8R5 simulations: Legacy |
| 4 | Other concept templates (surface treatment, drilling, depaneling, battery, solar, wafer, AOI, assembly, handling…) | Partial | Not yet templates; can be built from stations and library in Mode B/C |
| 5 | Mode A / B / C entry points | Done | Start dialog |
| 6 | Canonical project model, stable ids, schema, migration | Done | 2000 instances / 100 stations limits |
| 7 | Requirements configurator → URS draft | Done | 27 fields, open list, URS export; requirements matrix: Backlog |
| 8 | Parametric CAD: extrusion frame, welded base, plate + hole patterns, sheet panel, servo axis, clamp fixture | Partial | Brackets, gussets, bearing housings, doors, hinges: Backlog. No solid kernel; this is concept geometry |
| 8 | Fastener system | Partial | Fastener quantities per hole pattern (rule-tagged); sizes and grades are inputs |
| 9 | Realistic 3D | Partial | V8 studio finish, PBR materials, soft shadows, environment light, CAD edges, PNG export. Detailed OEM-level geometry: Backlog |
| 10 | CAD interaction | Partial | Orbit, pan, zoom, 7 views, ortho, select, shift-drag move with snap, numeric position, parent/child, duplicate, delete, undo/redo, tree, isolate station, X-ray, wireframe, explode, X/Y/Z section, measure. Rotation gizmo, multi-select, patterns, saved views: Backlog |
| 10 | Visualisation modes | Partial | Photoreal, technical CAD, internal anatomy (X-ray), wireframe, exploded, sectional. The others: Backlog |
| 11 | Qualified component library | Partial | 57 records with all schema fields, search and categories. Create / edit / import / qualify / revision workflow: Backlog |
| 12 | OEM CAD import (STL/OBJ/GLB/STEP…) | Backlog | See INTEGRATION.md; Legacy has STL import |
| 13 | Assembly constraints | Partial | Parent–child placement with cycle detection; mates and joints: Backlog |
| 14 | Station studio | Done (core) | 16 types; create, edit, duplicate, move, rotate, reorder, isolate, remove. Save as template / publish: Backlog |
| 15 | Fixture designer | Partial | Parametric clamp fixture; dedicated workspace: Backlog |
| 16 | Optical studio | Backlog | V8R5 optics tab: Legacy |
| 17 | Motion engine | Backlog | Axis parameters recorded and exported as a register |
| 18 | Process simulation / virtual commissioning | Backlog | Legacy simulations available |
| 19 | Application plugins | Backlog | |
| 20 | Electrical studio | Backlog | Electrical ports and connections modelled |
| 21 | Pneumatic / utility | Backlog | Pneumatic ports and connections modelled |
| 22 | Routing | Partial | Typed connections between ports; length is a straight line plus slack, BOM-linked. No path, bend radius or separation check |
| 23 | DFM / DFA | Done (screening) | 15 rules with ids, owners, status, 3D link and an explicit "not checked" list |
| 24 | Analysis centre | Backlog | Plate mass from nominal density only |
| 25 | Geometry-linked BOM | Done | Provenance (geometry / template / manual / missing), no silent quantities or costs, assembly roll-up, included-in-assembly, aggregation, where-used, station filter, CSV. Revision diff of BOM lines: Partial |
| 26 | Costing | Done | Complete vs incomplete, by discipline and station, adders, contingency, margin |
| 27 | SCM purchase requisition | Done | 5 scopes, 8 dispositions, line and header validation, duplicate part numbers, review gate, CSV, ERP JSON with field map, printable, missing-input report. XLSX: Backlog |
| 28 | Material readiness / clear-to-build | Backlog | |
| 29 | Assembly studio | Backlog | |
| 30 | Drawing generator | Backlog | Hole-coordinate table and cut lists are generated |
| 31 | Factory designer | Backlog | Multi-station layout on the floor grid works |
| 32 | Application engineering / DOE | Backlog | |
| 33 | Release and revision control | Partial | Signed reviews invalidated by change, snapshots, compare. G0–G8 gates: Backlog |
| 34 | One-click engineering package | Done (honest manifest) | ZIP; 37-item manifest marks each item generated, with open items, or not available with a reason |
| 35 | Engineering intelligence | Partial | Status bar, DFM and PR findings; assistant: Backlog |
| 36 | Common layout | Done | Left tree/library, centre 3D, right properties, bottom workspaces, light/dark, keyboard shortcuts |
| 37 | Modular source, offline build, resource disposal, input validation | Done | `tools/os/build.mjs`, hash-pinned CSP, `dispose()`, import validation, CSV injection guard |
| 38 | Common across all platforms | Done for implemented features | Tests run every template through BOM, PR and DFM |
| 39 | Tests | Done | See TEST-RESULTS.md |

## Cross-platform availability (implemented capabilities)

| Capability | Semi | PCB | Fiber | µWeld | Cut | Solder | Clean | Line | Blank / custom |
|---|---|---|---|---|---|---|---|---|---|
| Template build, 3D, tree, properties | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Parametric frame / plate / holes / axis / fixture | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Station add / duplicate / move | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| BOM, costing, DFM, PR, package | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Dedicated V8R5 simulation | Legacy | Legacy | Legacy | Legacy | Legacy (V8R3 page) | Legacy (V8R3 page) | — | — | — |

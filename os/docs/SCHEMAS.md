# Schemas

## Project (`teal-eos/1`, localStorage `teal-eos-project-v1`)

| Field | Type | Notes |
|---|---|---|
| `schema` | `"teal-eos/1"` | required |
| `id` | `PRJ-…` | immutable |
| `hierarchy` | `{enterprise, family, platform}` | Enterprise → Product family → Product platform |
| `meta` | `{name, code, revision, created, updated, template, mode}` | mode A / B / C |
| `requirements` | 27 named fields (strings) | blank = open requirement, never assumed |
| `machine` | `{id: MCH-…, name, envelope}` | |
| `stations[]` | `{id: STN-…, name, type, x, z, ry, order, footprint:[w,d], owner, notes}` | mm, radians |
| `instances[]` | `{id: CMP-…, comp, name, station, parent, x, y, z, ry, params, lines, bom}` | local to parent, then station |
| `instances[].lines[key]` | `{qty, uom, mpn, mfr, spec, material, drawing, rev, supplier, quote, cost, lead, coo, evidence, disp, why, notes}` | entered values only |
| `connections[]` | `{id: CON-…, from:{inst,port}, to:{inst,port}, kind, via[], slack, line}` | kind: electrical, signal, optical, pneumatic, cooling |
| `pr` | `{header{…11 fields}, scope, selected[], longLead}` | |
| `costing` | engineering, nre, fabrication, assembly, software, trials, testing, installation, warranty, contingency %, margin % | |
| `reviews{key}` | `{status, sig, by, ref, at, note}` | key: `bom`, `geometry`, `station:<id>` |
| `findingState{id}` | `{owner, status, closure}` | |
| `revisions[]` | `{rev, at, note, sig, size, data}` | snapshot JSON when under 1.5 MB |
| `retired[]` | ids | deleted ids are never reused |

Ids match `^[A-Z]{2,4}-[A-Z0-9]{4,16}$`. Validation also rejects duplicate ids, orphan station or parent references, parent cycles, non-finite positions, and projects over 2000 instances or 100 stations.

## Component library record

`id, rev, cat, name, desc, kind (assembly|part), makeBuy, dims [w,d,h], color, geom, params[], parts[{key,name}], ports[{key,kind}], mfr, mpn, mass, material, drawing, cad, datasheet, specs, cost, supplier, lead, coo, alternates[], evidence, approval, spare, legacyKinds[], source, param?`

Every field without a verified source is `null`, and `approval` starts at `concept`. Parametric families (`param`) declare parameter schemas `{k, n, u, v, opts, min, max, text, pattern}`.

## Station template

`{n: name, fp: [w, d] footprint mm, items: [[componentId, x, y, z, paramsOverride?], …]}`, where y is the height of the item's base.

## Equipment template

`{n, platform, family, stations: [stationType, …] in process order, twin?}`. Machine-level items (cabinet, HMI, stack light, extraction) are added beside the line.

## BOM row (derived)

`bomId, level (1 assembly | 2 part), inst, comp, key, station, stationName, name, cat, discipline, makeBuy, qty, qtySrc (manual|geometry|template|missing), qtyBasis, uom, cost, ext, mpn, mfr, supplier, spec, drawing, rev, lead, coo, quote, evidence, disp, why, material, remarks, included, qual, approval`

## Engineering package manifest (`teal-eos-package/1`)

`{project, generated, notice, counts{status: n}, items: [{n, item, status: generated | generated-with-open-items | not available, file, note}]}`, with 37 items.

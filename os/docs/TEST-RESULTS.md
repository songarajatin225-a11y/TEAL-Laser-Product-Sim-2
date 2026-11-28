# Test results

Run 2026-11-28T17:54:04.419Z by `tools/os/release.mjs`. Node v22.23.4, Chromium (Playwright, SwiftShader WebGL).

| Suite | Passed | Failed |
|---|---|---|
| Unit and data integrity (`os/tests/unit.mjs`) | 46 | 0 |
| Browser (`os/tests/e2e.mjs`) | 24 | 0 |

Not tested in this run: hardware GPU rendering (CI uses software WebGL), touch devices, Safari and Firefox, very large OEM meshes (no CAD import yet).

## Unit output

```
Library and schema
  ✓ 57 library records, every one with all schema fields
  ✓ no invented part numbers, prices or masses in the library
  ✓ every V8R5 module kind maps to a library record

Templates — the same engine for every machine
  ✓ semi: 5 stations, 30 components, valid, BOM 162 lines, PR and DFM run
  ✓ pcb: 5 stations, 33 components, valid, BOM 178 lines, PR and DFM run
  ✓ fiber: 2 stations, 16 components, valid, BOM 81 lines, PR and DFM run
  ✓ mw: 3 stations, 21 components, valid, BOM 107 lines, PR and DFM run
  ✓ cut: 3 stations, 21 components, valid, BOM 111 lines, PR and DFM run
  ✓ solder: 5 stations, 32 components, valid, BOM 172 lines, PR and DFM run
  ✓ clean: 2 stations, 14 components, valid, BOM 70 lines, PR and DFM run
  ✓ line: 7 stations, 39 components, valid, BOM 210 lines, PR and DFM run
  ✓ blank: 0 stations, 0 components, valid, BOM 0 lines, PR and DFM run

Identity and editing
  ✓ every station and component has a unique, well-formed id
  ✓ duplicating a station copies its components with new identities
  ✓ moving a station moves its components with it (world position follows)
  ✓ removing a station removes its BOM lines and retires its ids
  ✓ undo restores it; redo removes it again
  ✓ a parent cycle is refused
  ✓ a child follows its parent

Parametric geometry and BOM quantities
  ✓ extrusion frame: 6 uprights, 6 long and 6 short rails, 24 bracket sets, from the parameters
  ✓ cut list lengths subtract the profile at each end
  ✓ plate with a 2 × 2 and a 6-hole circle pattern gives 10 holes (geometry) and 10 fasteners (rule)
  ✓ plate mass = (volume − holes) × nominal density, only when a material is given
  ✓ with no material there is no mass
  ✓ changing the hole pattern updates the BOM at once
  ✓ a hole 4 mm from the edge of Ø9 is flagged by the edge-distance screen

No silent defaults
  ✓ a line with no entered or derivable quantity stays null, marked missing
  ✓ every template quantity states its basis; non-parametric modules give 1 only to their principal item
  ✓ unknown costs stay null and are never summed as zero
  ✓ costing with no prices is reported incomplete, with the unpriced line count
  ✓ lines inside an assembly bought whole are marked included and left off the PR

SCM purchase requisition
  ✓ an incomplete line lists exactly what is missing
  ✓ without header, review and complete lines the PR is not complete
  ✓ CSV is labelled DRAFT and neutralises formula injection
  ✓ ERP JSON carries status DRAFT, stable BOM ids and open items
  ✓ printable PR escapes HTML
  ✓ a station-scoped PR holds only that station's lines

Review invalidation
  ✓ a BOM review holds while the BOM is unchanged
  ✓ changing a BOM quantity invalidates the BOM review

Import, migration and rejection
  ✓ a V8R5 project imports: stations, modules and entered BOM data kept, stations re-linked
  ✓ rotation converts from degrees; unknown kinds are kept as custom envelopes and reported
  ✓ the imported project validates
  ✓ a malformed project is rejected with reasons, and the current one is kept

Engineering package
  ✓ CRC-32 of "123456789" is cbf43926 (ZIP writer)
  ✓ the manifest lists all 37 package documents, each generated, generated with open items, or not available with a reason
  ✓ every generated item has its file in the package; nothing unavailable has one

46 passed, 0 failed
```

## Browser output

```
Every equipment template in the UI
  ✓ semi: stations built, rendered in WebGL, BOM table filled, no errors
  ✓ pcb: stations built, rendered in WebGL, BOM table filled, no errors
  ✓ fiber: stations built, rendered in WebGL, BOM table filled, no errors
  ✓ mw: stations built, rendered in WebGL, BOM table filled, no errors
  ✓ cut: stations built, rendered in WebGL, BOM table filled, no errors
  ✓ solder: stations built, rendered in WebGL, BOM table filled, no errors
  ✓ clean: stations built, rendered in WebGL, BOM table filled, no errors
  ✓ line: stations built, rendered in WebGL, BOM table filled, no errors

Blank station: the common engineering workflow
  ✓ frame, plate with a 4 × 3 hole pattern, servo axis, fixture, laser, head, cabinet and two routes
  ✓ raising the plate raises the axis and the fixture mounted on it
  ✓ duplicating the station duplicates its BOM lines (routes stay with the original)
  ✓ a recorded BOM review is invalidated when a hole pattern changes the BOM
  ✓ no script errors in the workflow

Workspaces
  ✓ all bottom workspaces render without errors
  ✓ the SCM requisition CSV downloads, labelled DRAFT, with stable BOM ids and open items
  ✓ the engineering package downloads as a valid ZIP with its manifest, BOM, PR draft, DFM report and a viewport image
  ✓ costing says incomplete and does not show a total as the equipment cost
  ✓ clicking a BOM assembly row selects that component in 3D
  ✓ visual modes, explode, section and orthographic views run on the same geometry without errors

Import, persistence, fallback and cleanup
  ✓ the browser's saved V8R5 concept imports into the common model, and the original record is left untouched
  ✓ the project persists across a reload (teal-eos-project-v1)
  ✓ the viewport disposes of its renderer, geometry and materials without error
  ✓ without WebGL the software fallback draws the project's own geometry (plan and elevation)

Large project
  ✓ 28 stations, 144 components, 783 BOM lines: duplicate 904 ms, BOM + DFM 3 ms, 1153 meshes

24 passed, 0 failed
```

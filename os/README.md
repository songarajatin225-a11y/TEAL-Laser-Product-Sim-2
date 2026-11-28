# TEAL Engineering OS — V8R5 Universal Design Platform

One engineering platform for every machine. Each machine draws on the same component library, parametric geometry, station builder, 3D viewport, geometry-linked BOM, costing, DFM screening, SCM draft requisition and engineering package.

## Run
- **Development.** Serve the repository root (`python3 -m http.server`) and open `/os/index.html`. It uses three.js from `twin/lib/`.
- **Offline.** Open `TEAL_Engineering_OS_V8R5_Universal_Design_Platform.html` from the release ZIP straight from disk. It needs no server and no network.

## Build the offline file
```
node tools/os/build.mjs --legacy <path to TEAL_Laser_Engineering_OS_V8R5_2.html>
# → dist/eos/TEAL_Engineering_OS_V8R5_Universal_Design_Platform.html  (+ dist/eos/legacy/)
node tools/os/release.mjs --legacy <same path>     # build + examples + screenshots + docs → dist/TEAL_Engineering_OS_V8R5_release.zip
```

## Test
```
node os/tests/unit.mjs                                        # engine: numbers, data integrity, migration
PW_CHROMIUM=/opt/pw-browsers/chromium node os/tests/e2e.mjs    # browser: every template, workflows, fallback
```

## Docs
- `docs/ARCHITECTURE.md`: source audit and module design
- `docs/SCHEMAS.md`: project, library, station, BOM and package schemas
- `docs/FEATURES.md`: status of every section of the brief, and cross-platform availability
- `docs/MIGRATION.md`: moving V8R5 projects across
- `docs/INTEGRATION.md`: CAD kernel, ERP, PLM and enterprise deployment
- `docs/LIMITATIONS.md`: known limitations, dependencies and backlog
- `docs/TEST-RESULTS.md`: the latest test results
- `docs/CHANGELOG.md`: what changed in this release

The platform is concept engineering. It is not released for fabrication, does not certify safety and does not submit purchases.

# Integration guides (dependencies and contracts — not implemented in this release)

## CAD kernel (STEP / IGES / precise geometry)
- **Status.** Not integrated. The viewport draws concept boxes and cylinders, so no precise collision or solid-model operations are claimed.
- **Recommended path.** Open CASCADE compiled to WebAssembly (`occt-import-js`, LGPL-2.1, as the configurator's `tools/cad/step2glb.py` pipeline already uses offline), behind an adapter: `import(file) → {meshes, assemblyTree, units, bbox}`.
- **Replacing a concept part.** Keep the component instance id and its BOM lines, attach `cad: {source, file, units, transform, licence}`, and render the imported mesh in place of `shapesFor()`.
- **Native STEP export.** Only through the kernel, never from meshes.

## ERP / SAP (purchase requisitions)
- **Field mapping.** `E.pr.exportJSON(project, state, map)` accepts a field map from internal keys to ERP fields. The JSON format is `teal-eos-pr/1`, with status always `DRAFT`.
- **Submission.** Needs a backend with authenticated users, an ERP connector (for example SAP PR BAPI or OData) and organisational approval. The front end never submits.

## PLM
- **Ids.** Project, station, instance and BOM line ids are stable and suitable as PLM keys.
- **Revisions.** Reviews and revision snapshots carry content signatures.
- **Approvals.** Electronic signatures and authenticated approvals belong in the PLM, not in this file.

## Enterprise deployment
- **Offline today.** The offline HTML holds data in that browser's local storage only, with no access control.
- **Confidential data.** Supplier prices, customer data and proprietary CAD need a server with authentication, server-side roles, encrypted storage, an audit trail and backups. A client-side passkey is not protection.
- **Back-end shape.** The schemas in `SCHEMAS.md` are the API contract a back end would persist; the derived outputs can be computed on either side.

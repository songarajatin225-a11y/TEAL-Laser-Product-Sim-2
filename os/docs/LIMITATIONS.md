# Known limitations, unresolved dependencies and backlog

## Limitations of this release
- **Concept geometry, not CAD.** Boxes and cylinders, with no B-rep kernel, tolerances, fits, thread engagement or structural capacity. Interference is an axis-aligned box screen and is reported as *potential*.
- **No verified data.** The library has no part numbers, prices, masses or ratings. Every such value must be entered from a quotation or datasheet, and the PR stays incomplete until it is.
- **Template quantities.** Library modules without parametric geometry get quantity 1 only on their principal item, tagged `template`. Their other lines stay missing until entered.
- **Routes.** Lengths are straight lines between component origins plus an entered slack. There is no path, bend radius, separation or energy-chain check.
- **Rules of thumb.** The plate edge-distance factor (default 1.0 × Ø) is a screening value to set from your design standard. Mass uses textbook nominal densities.
- **Single user, single browser.** Data is in localStorage, with no authentication, so it is not suitable for confidential prices or customer data (see INTEGRATION.md).
- **Separate legacy simulations.** The four V8R5 simulations, the custom-machine cycle, the V8R2 installation tools, the V8R4 build tools and the Studio run only in the legacy file. They are not yet driven by the common model.
- **Reviews are references.** Recorded reviews are references to external approvals, not signatures. Nothing in the application certifies safety, compliance or fabrication readiness.

## Backlog, in the prompt's priority order
- **P1:** brackets, gussets, bearing housings, doors and hinges as parametric families; rotation gizmo; multi-select; patterns; saved viewpoints; OEM CAD import (STL, GLB first; STEP through the kernel).
- **P2:** assembly mates and joints; save a station as a template; qualified-station publishing with configuration limits; fixture workspace.
- **P3:** material readiness and clear-to-build; XLSX export; BOM revision diff by line.
- **P4:** drawing generator (SVG / PDF / DXF) from the project geometry; assembly studio and work instructions; G0–G8 gates.
- **P5:** shared motion runtime and process engine driving the 3D model; virtual HMI; optical, electrical and pneumatic studios; factory designer analytics; migrate the four legacy simulations onto the common runtime.
- **P6:** CAD kernel (Open CASCADE WASM), central database, ERP and PLM connectors, authenticated approvals, engineering assistant behind an authorised back end.

## Unresolved dependencies
- **CAD kernel:** licence and hosting for Open CASCADE (LGPL-2.1) in a TEAL product.
- **Qualified library data:** TEAL-approved part numbers, datasheets and qualification evidence.
- **Design standards:** edge distances, fastener selection, tolerances and finishes.
- **Enterprise integration:** ERP field mapping and approval workflow from SCM.
- **Hosting:** a back end before any confidential data is used.

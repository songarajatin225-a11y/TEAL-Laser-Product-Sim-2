# Migration

**From the V8R5_2 Custom Machine Builder (`teal-custom-concept-v1`)**
1. Open the Engineering OS in the same browser as V8R5_2.
2. Choose **New**, then **Import saved V8R5 concept from this browser**. Alternatively, export the concept as JSON in V8R5 and use **Import**.

What carries over:
- Each module becomes a component instance of the matching library record. All 51 V8R5 kinds map to a record, and `adapterplate` maps to the parametric plate.
- Envelope, position and rotation (degrees to radians) are kept, and stations are re-linked by new ids.
- Per-part BOM inputs are kept in full: quantity, cost, part, vendor, notes, UOM, revision, specification, lead time, and the V8R4 disposition, quote, evidence and justification. Each is attached by stable line key instead of array position.
- Unknown kinds become custom envelopes with the original kind and name, and are listed in the import message.

The `teal-custom-concept-v1` record itself is never changed. V8R5_2 keeps working on it.

**Not migrated in this release**
- V8R2 installation routes, V8R4 mounting checks and PR header, and V8R5 cycle settings. They remain in the legacy file.
- `teal-studio-v2` Engineering Studio records. They remain in the legacy Studio.

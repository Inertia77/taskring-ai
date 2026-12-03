# Time history correction

Uses existing shared execution RPC CAS. Editing title/time preserves original category, source, task links and legacy fields, recalculates duration and business date, and atomically inserts a new ID and tombstones the original. Deletion only tombstones. Exact baseline and readback required; ambiguous retry reuses original replacement ID. No automatic change to any existing log. No schema change or Classic modification. No undo for deletions, and no authenticated production write test. Tests cover plans, collisions, idempotence and shortened durations.

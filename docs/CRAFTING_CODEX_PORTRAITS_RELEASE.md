# Crafting Queue, Creature Codex & Portrait Batch 4 — 23 October 2026 (Brisbane)

Base: Armoury Loadout Focus release `3c6cb93337841106e336b594dc731332db27d7d2`.

## Web changes

The Workshop now supports sequential saved batches rather than one active order. Slot 1 is always available. Slot 2 unlocks at Crafting level 15 or Artisan Workbench I. Slot 3 requires Crafting level 30 and Artisan Workbench II. Every queued batch reserves its Bones, Herbs and Stone at confirmation. Orders keep fixed start/finish times, run sequentially offline and are collected individually. Unfinished batches can be cancelled for a full material refund; completed jobs must be collected and remain safe if output storage fills.

Existing single workshop jobs migrate into queue slot 1 automatically. Existing IDs, timing, mastery/workbench reductions and weekly crafting credit are retained. No job repeats automatically.

A new Creature Codex sits beside Sanctuary. It tracks owned/missing species, Prime presence, best growth, highest level, generations, unlock stage, role, diet, ability and portrait coverage. Search plus ownership/diet/group filters are read-only and do not alter progression. Collection milestone markers are informational in this release and grant no currency.

Portrait batch 4 adds original, self-hosted field-guide SVG portraits for Compsognathus, Minmi, Deinonychus, Suchomimus, Argentinosaurus, Styracosaurus, Albertosaurus, Deinocheirus, Pachyrhinosaurus and Protoceratops. The assets live under `web/public/portraits/batch4/`; no external art service or new licence is required.

## Primalbound World parity list

**Must match**
- Sequential crafting jobs with materials reserved when work starts.
- Species Codex keyed to the same stable creature IDs.
- Owned/missing species, growth/level highlights and companion discovery state.

**Good to add**
- A physical workshop board showing queued jobs.
- Codex/field journal opened from the World Sanctuary or explorer journal.
- Collection milestones and portrait/concept-art entries.
- Workbench upgrades increasing production throughput.

**Web-only for now**
- Browser/offline queue timing calculated entirely from the local/cloud-synced save.
- The developer-facing “Needs portrait” Codex filter.

No Primalbound World files are changed by this release.

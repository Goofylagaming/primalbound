# SC06 — individual companion tactical orders

Private continuation of SC01–SC05. Candidate code is not a public release. The previous SC05 head passed its complete Windows candidate workflow; that result does not certify this revision.

## Player-facing scope

Open Pause -> Companion Tactics, or the existing Companion Milestone Planner, and select an active-party companion. Its tactical controls offer:

- **Assist**: the existing behaviour against the player's selected target, with all existing range, line-of-sight, wind-up and cooldown rules.
- **Guard**: attack only that same selected target when it is already engaged and within six world metres of the player. Guard does not independently acquire enemies or initiate combat with an unengaged target. Existing companion range/LOS checks still apply.
- **Follow only**: follow without starting attacks or companion skills. Deployed area effects finish normally; switching order does not erase an existing venom field or refund its cooldown.

Each active companion receives its own order. The existing global Passive/Recall stance overrides every individual order. A new pause-menu entry leads to the existing planner rather than duplicating the party screen. Keyboard focus and responsive scrolling remain the same as SC04.

Orders are runtime-actor state, not persistent player progression. They reset to Assist when the actor is reconfigured/rebuilt or a profile is loaded. This intentionally includes rebuilding the party after relevant equipment/growth changes. The UI states that limitation. Orders are not claimed to persist across game restarts or every party refresh.

## Safety and implementation

`SquadCompanion` retains default Assist. Only an explicitly selected Guard/Follow order adds a restriction. Changing an order cancels pending attacks and unfinished casts without resetting attack or skill cooldowns. An incrementing actor revision invalidates delayed hybrid strikes, including after an order changes back to Assist. Global Passive also rejects delayed hybrid strikes. No independent aggro, teleport, combat-strength multiplier or reward hook is introduced.

The UI reviews the exact actor instance, order revision, creature/species identity, World/state instance, profile and zone. Stale callbacks, unknown orders, non-owned/reserve companions, loading/travel/practice contexts, mounted actors and downed actors fail closed. Party formation still belongs to the Companion Armoury. The control changes neither saved creature records nor the active party.

No model file, style policy, creature registry, collision, growth price, XP rate, currency, save validator or schema is changed. Original Rex/raptor rigs and all existing stylised species-specific models remain in place. Campaign schema stays 330; Web and World saves remain separate.

## Verification

`tools/shared_world_verify.py` includes a separate fixed `--shared-world-tactics` bootstrap mode in native source, graphical and exported Windows runs. It creates a fresh disposable profile, requires at least 100 complete SC06 checks and rejects errors, incomplete markers and nonzero exits. The existing SC01–SC05 and full inherited source/packaged suites remain mandatory.

Native tests cover the order policy/radius boundaries, actual two-companion actor resolution, stale command rejection, cooldown and progression preservation, mounted/downed/practice/reserve rejection, actual Enter/Escape at measured 1280x720 and 960x600, real automatic-attack damage under each mode, global Passive, delayed-hit cancellation and an unchanged schema-330 checksum roundtrip. Graphical runs retain `reports/shared-world/sc06/*-orders.png` for inspection.

The expanded offline Python runner suite passed **21/21** locally, and the runner compiled successfully. Godot is not installed in the local authoring container; native/graphical/exported results must be taken from the exact commit's CI. Test definitions are not results.

## Release and rollback

README contains this batch's candidate notes. Keep the branch private/draft until all tests and native captures have been reviewed. Public promotion still requires release numbering, notes bound to that exact build, a fresh verified Windows export and the existing publisher/announcement checks.

Rollback reverts SC06 actor restrictions, UI helper and tests. No save migration or model restoration is needed. Already earned progression remains in the existing save representation.

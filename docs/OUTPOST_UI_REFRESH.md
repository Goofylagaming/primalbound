# Primalbound Outpost UI refresh

## Scope

A presentation-focused idle-RPG interface using Primalbound's existing creature art and an original charcoal, forest-green, moss and amber expedition-outpost theme. The existing dinosaur game remains the source of truth. No account, credential, database, save-schema, combat-balance or species-ID changes are required.

- Outpost home: real expedition frontier, active pack and growth, current gathering yield, existing daily field contracts, stamina rest/tonic actions, hatchery readiness and gear capacity.
- Persistent resource rail: Bones, Prime Essence, Stamina, Herbs, Stone and Mutation Shards.
- Grouped compact navigation keeps every existing activity reachable. The mobile drawer supports Escape, keyboard focus containment/return and closing when resized to desktop.
- Existing activities receive compact styling. Equipment breakdown, account login, cloud-save decisions and backup tools retain their existing logic.
- Artwork uses the existing portrait registry and a safe fallback when an image is unavailable.

## Verification performed

- Browser/domain unit tests: 132 passed (122 existing plus 10 read-only Outpost selector tests).
- Account validation tests: 7 passed.
- Vite production build passed.
- Real Chromium checks using the built application: all 14 activities at 1440, 820, 390 and 360 pixel widths; no viewport overflow or runtime page errors.
- Interaction checks: gathering collection, daily rest, tonic cost and cooldown, one-time daily reward claims, continue-expedition navigation, mobile Escape/focus return and drawer resize cleanup.
- Navigation preserves existing Bones, expedition stage, active party and inventory.

Browser checks used a synthetic local save, mocked account endpoints and unavailable-art fallbacks because the test environment could not access external sites. These are not an authenticated production cloud-save or production-artwork check. No live player save was used or changed.

## Deliberately not part of this pass

New skill XP systems, weekly contracts, equipment set bonuses, gear locks, breeding outcome previews, additional artwork batches and a human-adventurer conversion are separate follow-up work. The dashboard presents existing systems; it does not invent new progression or reward data.

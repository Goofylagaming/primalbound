# W90 candidate — Verdant Expanse demo

Release status: private draft. This document is the player guide, patch-notes draft and verification contract. It does not deploy the game, publish a store page, or change a production account.

## What this demo is

The ordinary web build is unchanged. A second build, made with `VITE_PB_DEMO=1`, refuses a fight past the chapter and an Offline Journey arm, settle, or collect from the first render. That check is in the startup script and does not wait for the demo screen. The demo screen loads separately and only draws the introduction and the end panel. The check reads `web/src/demo/demo-config.json` when the action is attempted. A host can replace the stage cap before that read by setting `window.__PB_DEMO_CONFIG__` to `{stageCap: N}`. An invalid cap is ignored and the shipped cap is used.

The demo does not add a save field and does not change save format 37. Progress is a normal campaign save. The full game opens it and continues from the next trail.

## Why the cap is stage 10

The campaign’s first boss is already stage 10. In the Verdant Expanse that encounter is Guardian Gate 1, Alpha Carnotaurus, the first elite milestone. Clearing it is also the existing unlock for Fangwood Depths, the first dungeon. The next fight, stage 11, is still in the same biome, so the full game has a clear place to continue.

Stage 50 would finish the whole biome on PRIME GIGANOTOSAURUS. That is a later chapter, and it is a long trail for a first representative loop. Stage 10 already includes onboarding, the expedition, a boss, an operation, gear, Sanctuary and the Hatchery rules.

## The representative loop

1. A fresh guest sees “Welcome to the Verdant Expanse” and starts the expedition.
2. The trail can be fought, including auto-advance, through Guardian Gate 1. Stage 11 and later cannot be started. Sweeps of an uncleared stage past the cap are refused. Offline Journey cannot be armed, settled, or collected, so the away-progress button cannot skip the guardian. Cancelling a journey that the full game already prepared is still allowed.
3. A field operation can be dispatched with the existing survey rules, fought, and extracted. Bones, fossils and the field log use the normal operation code.
4. The Armoury still holds the starter gear and anything the trail dropped. Auto-equip uses the existing gear rules. The end checklist marks gear done only after a recovered piece is fitted. The three starter pieces do not count.
5. A reserve companion can be given a Sanctuary habitat. The starting pack is all on duty, so one companion has to leave the active pack first. That is the existing habitat rule.
6. The Hatchery shows the existing breeding rules: two dinosaurs of the same diet, at least 25% growth, 1,400 Bones and 3 Herbs. The starter pair cannot meet that yet. The demo does not discount it or create an egg by itself. An egg created under those rules is part of the same save.
7. The end panel says the chapter is complete and that this save continues in the full game from stage 11. Creatures, gear, operations, habitats and any eggs stay with it.

Guest play does not need an account. The account screen still offers sign-in. Linking a guest campaign, and choosing keep this device, keep the cloud save, or keep both, is the W88 behaviour. Nothing is merged. Primalbound World saves stay in that game.

## Save compatibility

Save format stays **37**. A demo save is the same object the full game already restores. There is no demo flag to lose. Retained acceptance scripts keep the format 37 packed-gear decode.

The measured dense bag and the 250,000-byte cloud limit are unchanged. This draft does not run a database migration.

## Deferred store checklist

The owner has no resources for Steam. The following stay deferred with W89 and are not implemented here:

- Steam store page, capsules, trailer and written store copy
- Steamworks SDK, achievements, overlay and Steam cloud
- Pricing, regional store requirements and age-rating submissions

Primalbound’s own guest saves and account cloud saves are the offline and account behaviour this draft verifies.

## How W86 and W87 would combine later

This branch does not merge the desktop shell (W86, PR #180) or controller access (W87, PR #183).

W90 is a web build flag. A later pass can point the desktop shell at a web build made with `VITE_PB_DEMO=1`. Controller focus from W87 would apply to the same screens: the introduction, the expedition, operations, the Armoury, Sanctuary, the Hatchery and the end panel. Neither combination needs a new save format. Until those branches are reviewed on their own, the demo remains the browser build.

## Patch notes draft

These notes are the candidate copy for this draft. They are not a published announcement.

- A separate demo build plays the Verdant Expanse trail through the first guardian, an operation, the Armoury, Sanctuary and the Hatchery.
- The demo stops after stage 10. The save is a normal save, and the full game continues from stage 11.
- Guest play, sign-in and choosing which save to keep still work in the demo. The saves are not merged.
- The ordinary game is unchanged when the demo build is not used.

## Verification

Unit tests cover the stage 10 cap, rejected caps, the refusal to start stage 11 or an offline skip before the demo screen loads, and a packed format 37 save that still has its stage, gear, operation and habitat after restore.

The normal production build is checked for the demo sentinel and the end-panel sentence. They must be absent.

The browser script plays the loop on a disposable guest save at desktop, 390 px and 320 px, then opens that save in the normal build. When `CROSS_DEVICE_TEST_DATABASE_URL` points at a disposable test database, it also registers an account, links the demo save, and keeps both copies when a second device disagrees. No production database is used.

## Decisions for Josh

- Stage 10 is the first guardian. Stage 50, the Verdant Expanse biome guardian, is the next natural chapter if the demo should be longer.
- Breeding is shown with the real 25% growth cost. The demo does not grant a free egg.
- Offline Journey cannot run ahead of the cap. It still works in the full game.
- This draft does not choose a public demo URL, a desktop package, or any store page.

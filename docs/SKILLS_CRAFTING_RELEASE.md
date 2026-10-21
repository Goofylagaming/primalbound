# Skills, mastery, crafting and gear protection — 21 October 2026

## Included

Four independently levelled skills (Fossil Excavation, Foraging, Quarrying and Crafting), levels 1–50. Each gathering skill has locations unlocked at levels 1, 10 and 25. XP is paid only for completed actions. Gathering mastery milestones at 50/250/1,000 actions add 10/20/30 percent yield. Fractional resource bonuses and unfinished cycles survive collection, switching locations, serialization and reloading.

The forest-green Outpost Camp screen includes skill tabs, location selection, timed progress, exact pending output/XP, progression and mastery panels, and a separate crafting workspace. Viewing another skill does not reassign the gathering team. Gathering retains the eight-hour offline limit. Old saved unclaimed supplies migrate into a one-time pending balance without retroactive skill XP.

The workshop offers Field Tonics, Bone Claws, Stone Shell, Fern Talisman and Serrated Talons. One prepaid saved batch of 1–25 items can run at a time while gathering continues. Ingredients are deducted atomically on start. Outputs and Crafting XP are awarded on collection, never by previews. Completed gear remains in the order when the Armoury is full. Cancelling refunds only uncollected ingredients and is blocked while finished items await collection. Craft mastery shortens new orders by 5/10/15 percent; an existing order retains its starting duration.

Field Tonics can be stored and consumed for up to 25 stamina. They cost 250 Bones and 8 Herbs each to craft, without the cooldown of the existing instant herbal brew. No tonic is consumed at full stamina. Existing camp-rest, instant-brew and stamina regeneration rules are unchanged. Existing instant Razor Claws/Scale Guard upgrades keep their prices, but do not award Crafting XP.

A gear lock protects favourites against both individual and bulk breakdown, including a selection that became locked after it was previewed. Equipped gear is still protected. Locked items remain equipable/upgradable. Locks persist through save restoration. Quick-selection buttons skip locked gear.

## Save compatibility and safety

Additive `skills` and `workshop` fields and optional per-item `locked` flag; existing version-7 saves remain supported. No database migrations, service configuration, credentials or account changes. No live player save was used. The JSON round-trip and current server save validator accept the expanded state. Progress is still calculated client-side and synced by cloud accounts: this is not anti-cheat or server-verified multiplayer progression.

## Checks performed locally

159 game/domain tests and 7 account-validation tests passed. The production Vite build passed. New tests cover XP thresholds, early collection, offline caps, mastery boundary calculations and claim-frequency equivalence, paused fractions, old-save migration, persistent prepaid batches, resource costs, partial claims, full-inventory recovery, refunds, consumable caps, lock protection and save round-trips.

Real Chromium ran the production JavaScript and CSS in an isolated local document at widths 1440, 820, 390 and 360. Managed browser policy prevented ordinary URL navigation, so tests used test-only local storage/API stubs and omitted the unavailable remote font import. The rest of the compiled stylesheet was preserved and explicitly checked. Interaction checks covered collection/XP, duplicate-claim prevention, batch payment, reload persistence, crafting completion, tonic use, lock/reload and bulk protection. No runtime page errors or viewport overflow were observed. This was not a signed-in production cloud-save round trip.

## Still separate

Equipment set bonuses, weekly contracts, richer breeding previews, additional portrait batches, clans and any human-adventurer conversion are not in this release. The Floot app migration remains paused.

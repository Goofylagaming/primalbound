# Outpost Facilities — 22 October 2026 (Brisbane)

Base: Advanced Workshop `6913770c1fdc4bc11dc5cdedcac053987e02fb3a` on `ai/primalbound-independent-web`. The separate Primalbound World project, server code, database configuration, credentials and paid services are unchanged.

## Player features

Idle Camp gains an Outpost facilities subview, not a new sidebar entry. Three buildings have three permanent, resource-funded tiers each, with named upgrades, previews, stage/skill gates, owned/cost/shortfall rows and an explicit purchase review. Viewing a supply source changes only the displayed gathering skill. Outpost includes a building-progress shortcut. Building is instant after confirmation; no new currency, premium payment or construction queue is introduced. Purchases are permanent and non-refundable, unlike workshop orders.

Armoury Storehouse expands equipment capacity from 120 to 140, 160 and 180. Tier gates are campaign stages 26/101/251 and Quarrying levels 5/15/30. Costs are (Bones/Herbs/Stone): 600/10/20, 1,800/30/60 and 4,500/80/140. The save-based capacity is shared by inventory restoration, loot awards, mutant first-clear/replay reservations, crafting start/collection, material-planner capacity, Armoury, breakdown and Outpost displays. Extra slots do not create gear, move equipment or affect locks.

Artisan Workbench reduces NEW crafting duration by 5%, 10% and 15%, applied multiplicatively after existing mastery (up to 27.75% total reduction at 15% mastery + tier-three bench). Tier gates: stages 51/151/351 and Crafting 5/15/30. Costs: 900/20/30, 2,400/50/80 and 6,000/120/180. Recipes, materials, outputs and XP are unchanged. Durations round up to whole milliseconds. New shortened orders store their bench tier; existing orders preserve original IDs, finish times, materials and refund behavior through further upgrades/reloads. Reviewed craft times become stale when a bench upgrade changes the quote.

Nursery Shelter reduces NEW egg incubation by 10%, 20% and 30%, after the existing parent-growth reduction, retaining the 15-minute minimum. Tier gates: stages 51/151/351 and Foraging 5/15/30. Costs: 800/30/15, 2,200/80/45 and 5,500/180/100. The breeding preview shows the adjusted duration. Existing eggs are not accelerated. Parent recovery remains six hours; breeding costs, genes, probabilities, egg slots and offspring limits are unchanged. Changing nursery tier clears a breeding confirmation in the interface.

## Save and purchase safety

Optional version-one `facilities` data is additive to the current version-seven save. Old saves start at tier zero with no free benefits or supplies. Unknown versions/invalid levels do not grant improvements. Purchases revalidate the reviewed facility/tier, stage, skill and every material balance against the latest save. Stale or duplicate confirmation does not spend twice. No automatic collection of pending supplies or skill XP occurs. Missions, party, equipment, contracts, goals, daily/weekly progress and in-flight work remain intact.

Expanded inventories are restored with their facility limit BEFORE item truncation, preserving all 180 valid items and final-slot loadouts/locks. There is no new unbounded history. The existing cloud validator accepts the new data. This is still client-calculated gameplay, not a server-authoritative economy or anti-cheat guarantee. Use the updated client when loading these saves; rolling an old client back over new expanded inventories or shortened orders is not a supported migration.

## Validation

388 game/domain tests passed locally (355 existing plus 33 facility tests), together with all 21 server/SQLite tests using the declared installed dependencies. New tests cover all nine purchases, exact gates/costs, pending-resource exclusions, atomic failures, duplicate reviews, every capacity, 180-item restore, mutant loot reservation, full-workshop recovery, all recipe/batch/mastery/bench combinations, old and new order snapshots/refunds, nursery previews, egg timing and mission preservation.

Vite production build and unchanged startup limits pass: 445,143 raw JavaScript bytes / 146,098 gzip bytes, 136,221 initial CSS bytes and eleven on-demand activities. Building catalogs and UI/styles load with Camp rather than adding another startup screen. Existing server files were not edited.

Chromium tested all 17 activities at 1440, 820, 390 and 360 widths (68 navigation/layout checks), plus all three facility previews/confirmations at each width. Interactions covered Outpost shortcut navigation, cancellation without spending, all Storehouse/Workbench tiers, exact payment, maximum-tier display, Armoury/breakdown capacity, JSON-save reload, old-order preservation, new reduced-duration crafting and material-source navigation without reassigning gathering. No runtime page errors or document overflow remained. Screenshots were visually inspected after resetting scroll position.

Browser policy blocks URL navigation, including localhost. UI checks therefore use the actual compiled modules/CSS in an isolated document with a local import map, synthetic saves, test storage/account responses, all emitted CSS preloaded, no external network/art/fonts, and omitted Vite URL preload hints. An initial harness font-import omission was corrected before rerunning. These checks are NOT an authenticated production cloud-save round trip or live browser test. Independent release CI and public split-asset/capability checks are required before declaring deployment complete.

No new portraits, sound packs, campaign rebalance or other external assets are included in this release.

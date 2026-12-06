# Advanced Workshop & Material Planner — 22 October 2026 (Brisbane)

Base: live Sanctuary Missions release `bcbc1f5afd6a6af305081662fd1895ce92397198` on `ai/primalbound-independent-web`. No Primalbound World files, server files, database configuration, credentials or paid services are changed.

## Recipes and progression

The recipe book expands from eight to twenty-one recipes. All eighteen standard equipment definitions can now be crafted; the three existing tonic/camp-upgrade recipes remain. Thirteen recipes are added, without changing the original eight recipes, item statistics, loot tables or combat balance.

New early choices: Bark Plating and Ancient Amber (level 1), Fern Talisman (5), Serrated Talons (10). Advanced choices: Emberjaw and Lava Harness (25), Sunken Heart (30), Tidal Ripper and Glacier Mail (35), Winter Sigil (40), Prime Sovereign Fang and Primordial Carapace (45), Prime Crown (50). Each equipment recipe also respects its existing campaign unlock. The nine advanced recipes contain six Epic and three standard Legendary equipment options.

Mutant equipment sets and expedition-tier artifacts remain hunt rewards; none can be crafted. Material costs exceed level-one salvage returns. Crafted equipment starts at item level one, does not automatically equip or replace anything, and uses the normal upgrade/lock/salvage systems. At Crafting level 50, XP stays capped while collected items still award mastery actions.

## Planning and interface

Idle Camp's Crafting screen has a searchable recipe book, six category filters, unlocked/ready-now filters and next-locked-recipe preview. Locked recipes can be inspected without being unlocked. Item previews show actual level-one Attack and Health contributions, inventory space, crafting time, exact batch costs and capped XP.

The Material Planner separates spendable supplies, required supplies, shortfall and pending gathering output. Uncollected gathering never makes an unaffordable order eligible. For missing supplies it chooses the fastest currently unlocked gathering location and calculates completed actions/time with mastery threshold crossings and fractional carry. Estimates start from fresh cycles, omit paused time and pending rewards, and do not assume automatic switches to future locations. More than eight hours of estimated gathering is labelled with the required collection windows. Only one gathering skill can run at a time. Viewing a source changes the Camp view only, not the assigned gathering team or saved state.

A largest-ready-batch shortcut selects only an affordable supported quantity (1, 5 or 10), respecting unlocks, active orders, inventory capacity and tonic storage. It does not place an order. Starting a craft has a review/confirm step; actual confirmation revalidates current resources and the reviewed prices/duration/XP. Changing mastery or order identity cannot silently accept stale terms. There is still one crafting order at a time; this is not an automatic queue.

One recipe/quantity can be tracked as a persistent crafting goal. It reserves nothing and makes no automatic purchases. The Camp goal banner returns to that recipe, and Outpost's Idle Camp & Workshop status shows the current order or tracked goal. A goal persists until changed or cleared, including after collection. It is a bookmark rather than a crafted-quantity completion tracker.

## Compatibility and validation

The optional `workshop.goal` bookmark is additive to existing version-seven saves. Legacy active orders keep their original identity, duration, costs and refund behavior. Existing Workshop state, Missions/reservations, Skills, inventory/locks, party, Journey and weekly systems are retained. No database migration or re-import is needed.

355 game/domain tests pass locally (328 existing plus 27 new tests), alongside seven account-core checks. New tests cover all recipes and batch sizes, original-recipe fixtures, no hunt-exclusive outputs, salvage economics, unlock gates, inventory-full retention, goal persistence, search/filter purity, exact gathering estimates against per-cycle simulation, stale confirmations, malformed stages and unsafe timestamps. The full unchanged server/SQLite suite must pass in CI with declared dependencies installed before production is advanced.

The production Vite build and unchanged startup budget pass: 443,624 raw JavaScript bytes / 145,537 gzip bytes; initial CSS remains 136,221 bytes; eleven activity modules remain lazy-loaded. Material-planner UI/styles are loaded with Camp rather than added to the startup screen. Local builds used the previously archived matching web dependencies because this runtime cannot resolve npm hosts; CI repeats installation/build/testing independently.

Chromium checked all seventeen activities at widths 1440, 820, 390 and 360 (68 navigation/layout checks). Tests covered source viewing without save writes, filters/empty results, locked recipe previews, tracking/navigation, review cancellation without spending, exact material reservation, saved-order reload, collection of five expected items once, refunds and the batch shortcut. Missions and party were preserved. Screenshots were visually inspected; no runtime page errors or document-width overflow remained.

Browser URL navigation is blocked by environment policy, so UI checks used built production modules in an isolated document with an import map, test storage/account responses and emitted CSS preloaded. Only Vite URL preload hints and the external font import were omitted in that harness. These checks are not a signed-in production cloud-save round trip; public deployed-asset checks run separately. The economy remains client-calculated and cloud-synced, not server-authoritative anti-cheat.

No external asset packs, new portraits or campaign rebalance are included in this release.

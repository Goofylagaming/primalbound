# Whole-Web interface redesign — private W42 batch

User direction: adapt the spatial clarity of the supplied Melvor Idle 2 reference across the whole Web interface, beginning with crafting and gathering. Use original Primalbound identity and assets. This is an implementation checkpoint, not completion of the whole redesign or release approval.

## Implemented first pass

- Shared compact, named navigation rail and resource/header surfaces on every route; mobile drawer retains focus trap, Escape and focus return.
- Crafting collections, browser, selected detail and active orders as distinct columns; responsive stacking.
- Real rarity and Ancient blueprint collections, counts from the canonical recipe book. No invented campaign tier unlocks.
- Gathering choices, selected preview and actual worker separated. Real cycle progress and ready rewards, manual collection, existing one-worker/eight-hour cap.
- Skill XP header, expandable mastery and plot management. Full existing recipe review, source planner, quantities, tracking, queue/refund controls preserved.
- Resource Guide: supply selector, readable selected sources/uses, wallet shortcuts to the correct resource and current recovered Stamina.
- Expedition Journal: section rail on desktop, compact section selector on phones, retained search/status/tier/pagination and original record destinations.
- Field Contracts: selected objective workspace, actual progress/rewards, individual and bulk claims, readiness filters and protected clock states.
- Trophy Hall/Journey: compact parent switcher, full-width nested workspaces, category/content separation and original preview/reset/save, milestone pin/claim, filters and pagination.
- Creature Codex: creature group categories, bounded 24-species browser, one complete selected record, preserved aggregate/carrier counts and filters, named-companion search and validated individual record links.
- Sanctuary: dedicated collection/pack/missions workspaces, a 24-individual browser with one full action card, preserved reviews while switching views and focused collection pages for deep-linked individual records.
- Growth/Prime: natural, Prime and collection upgrade workspaces; owned-individual search/filter/pages, expandable budgets and milestones.
- Armoury: inventory, saved equipment builds, bulk breakdown and guide workspaces; bounded item browser and one UID-bound action card.
- Individual records: identity/care, behaviour, Bonds, field record and retirement sections; existing callbacks, review state and Escape/focus behavior retained.
- Hatchery: breeding, saved pairs, incubation/genes, offspring and family workspaces; selected offspring browser, hatch/rename selection and focus, family selector and existing action reviews.
- Talents: owned-companion search/filter/pages and precise record destination; investment/build workspaces, template/custom/saved tools, action identity pinned when point-filter membership changes, existing point and reallocation contracts retained.
- Research: Gene companion/trait selection, DNA blueprint selection and exact Codex/Sanctuary links, optional Forge route with awakening/Trials/Frontier workspaces, selected rank/hunt and separate Mastery. Existing confirmation, progression and action contracts retained.
- Dungeons: tier categories with canonical route counts, searchable list and one selected preview; separate current-run/report workspaces and automatic outcome focus. Titan Hunts: searchable biome list and challenge/mastery/result workspaces. Original game handlers retained.
- Prime Frontier uses the app’s shared combat loader before starting its first battle; cold-page regression requires a real round to advance.
- Operations: category rail/phone picker and separate Field log; route setup alongside bounded, searchable owned crew with retained formation; selected research project and canonical fresh-save Insight state. Fossil planning/collected sections, bounded selected evidence records and exact Journal destinations. Original reviews, dispatch, extraction, conditions and rewards retained.
- Training Grounds: mounted setup/report/replay workspaces for campaign/Prime Trials and full-dungeon practice; retained target/pack context and replay pack selection, sticky controls and header-safe focus. Original20-sample simulators, cancellation, fingerprint invalidation, locked previews and no-save-change contracts preserved.
- Outpost: expedition/pack, supplies/recovery, rewards/records and services workspaces with canonical ready counts. Named companion cards open validated exact Growth identities and the correct browser page. Existing manual collection/recovery/claims and frontier destinations retained. Rest status uses the canonical AEST reward day on Outpost and Expedition.
- Expedition: compact tier selector, searchable bounded biome browser beside trail/selected encounter, and mounted route/settings/reward workspaces. Original preview, cache claim, recovery, auto-mode, sweep and battle callbacks retained.
- Battle results: compact summary before optional final arena/log; exact Trial/Frontier receipts (including zero/missing), held-route collection notes, correct return labels and resolved round display. No new reward transaction.
- Legacy & Saves: mounted progress, daily contracts, backup/import, recovery-copy and reset workspaces. Existing real import/export/recovery/claim/reset handlers and review protections retained; explicit empty recovery state, separate reset explanation, global protected-save warning remains outside the workspace.
- Recovery archives: previous/device/cloud groups, searchable 24-copy pages and one key-bound detail, original download/restore/delete handlers. Removal eligibility now retains the exact downloaded content, so refreshing changed cloud bytes cannot reuse an earlier download. Version, timestamp and stale-device protections remain.
- Account panel: connection/status, downloads/local backups and one selected cloud revision; mounted workspaces retain context, critical warnings stay outside hiding. Modal Escape/focus containment/return, focus through identity transitions, precise password label and synchronous pending-action guard. Existing real account controller, API/version/revision/backup protections retained.
- Account campaign persistence: loaded account ownership remains separate from authentication/sync status. Expiry/conflicts keep offline progress under its original account, retaining the device slot. Explicit replacements preserve both current account and actual device snapshots; cancellation defers preservation until confirmation. Local account recovery is reachable while signed out. Heavy replacement logic remains on demand.
- No save schema, prices, rewards, progression or battle-math changes.

## Combined verification status

Known screen migrations, homestead controls, currency wrapping and save-dialog viewport defects are implemented. The full 70-group interface pass and 12 built-App checks passed; the final scoped stylesheet polish retained explicit unchanged-source evidence and reran all affected views. These results do not replace the final route-by-route acceptance audit or cloud release checks.

Generated saves from exact public W40.5/schema23 successfully upgrade to schema29 through the real client serializer, validator and transactional store. Active terms and exact prior cloud/device bytes remain recoverable; stale writes and downgrades are blocked. The audit uses isolated SQLite, not live Postgres accounts. Deploy the compatible API before the W42 client and verify all production play addresses before any announcement.

All W42 work remains one combined private release candidate, as requested. Player notes consolidate the accumulated implementation history; no separate small W42 update is published.

## Verification contract

Test fresh/locked, progressed, full storage, ready and active work at desktop/laptop/phone sizes; real callback transactions, stale reviews, manual collection, cancellation refunds, keyboard/focus and overflow. Synthetic fixtures must remain clearly identified. Check every migrated route and its primary actions, not only screenshots or shared CSS. Keep startup JS <=450,000 bytes, normal notes fingerprint/build checks and all inherited gameplay/cloud tests. Retain save format29 and compatible API-before-client deployment sequencing.

No release, merge to auto-deploy branches or HerbyBot announcement is authorised by this work. PR103 and other private candidate holds remain.

Growth/Prime and Armoury implementation pass: natural/Prime/collection workspaces; owned-companion search, group filters and 24-individual pages; expandable training budget/milestones. Armoury inventory/builds/breakdown/guide workspaces, 24-item browser and one UID-bound action card. Existing game engines retained. The other remaining routes still need their own redesign and verification.

Companion record/Hatchery pass preserves reviews in mounted hidden workspaces. Existing hatching/rename locks and frozen tokens, breeding relatives/cost/cooldown/capacity guards, favourite sharing, behaviour and retirement checks remain. Selected-offspring controls now show the existing battle/mission deployment restrictions. Family records retain founder access as well as offspring relationships.

Offline save options: a focused dialog replaces the header dropdown, including setup-pending access. Device download and local recovery workspaces keep storage/conflict warnings visible, existing confirmation and real recovery callbacks, pending-action locks, Escape/focus containment/return and a direct export fallback if the options chunk cannot load. Previous-copy storage failures no longer claim an unreadable copy exists.

Facilities/plots expanded pass: preserve the three-facility selected detail/review/path. Add an explicit focus/scroll destination, review focus return and wrapping material balances. Homestead plots are a main Camp workspace rather than a nested disclosure; retain canonical saved locations, one shared worker, partial cycles and eight-hour cap. Expanded browser coverage exercises all nine real purchases, cancellation/focus, latest-state tier/funding rejection, actual active order/egg/mission preservation, large balances, previews, shared-worker switching, partial cycles and capped collection.

Currency-header final pass: compact header-only amounts with exact accessible/tooltip balances, bounded mobile cards and original resource destinations. Device Save overlay portals to the document body so sticky-header backdrop filtering cannot clip it. Verify five viewport sizes, amount boundaries, actual built-App bounds and keyboard close/focus return before treating the remaining header contract as complete. W42 remains held for one combined verified update. Already-public W40.5 persistence notes are removed from this combined release description.

# W36.0 — Unified Expedition Journal

Baseline: verified W35 merge `4f41a8d0d9bc251a6700ccd18a0dde4ad2f47fa9` on `ai/primalbound-independent-web`.

Implements the approved Arc 6 navigation/index direction from the Future Design Backlog. Existing activity screens remain authoritative for transactions and entry gates. Save format remains 16; no migration or economy changes.

## Records and navigation

- Nine sections: Creatures, Regions, Guardians, Fossils, Expeditions, Ancient Hunts, Lineages, Research and Trophies.
- The original 30 Journey milestones remain embedded with their original chapter, pin, claim and navigation handlers. The Outpost Journey shortcut opens that view directly.
- Creatures cover the existing 172-species catalog. Species and individual names are searchable; ownership and best natural growth come from actual roster records.
- Regions show the current campaign tier and retain each region’s all-tier completion count. Guardian records include 1,000 campaign Guardians, five Prime Trials and five Frontier Hunts.
- Fossils count only actual positive integer pieces, preserve unknown specimen IDs, and link to a selected Archive set. Species labels retain the familiar alias alongside them.
- Expedition records include active field operations, saved operation history, active dungeon cargo, Sanctuary missions, incubating eggs and saved Workshop orders. The index does not settle any of them.
- Ancients use the existing preparation checks and actual collected-clear ledger. Trophies use collected Ancient, Prime, Frontier and Challenge records; old random Ancient Trails do not manufacture new Hunt trophies.
- Lineages use individual IDs and recorded parent identities. The same species may appear as several family members without merging their records.
- Research uses the existing five branches, levels and Insight costs.
- Search and status filters combine with Guardian tier filters; collections paginate at 24 records. Returning from an activity retains the current section and filters until reload. Guardian browsing starts on the current tier.
- Record destinations are resolved again from the latest save after module loading. Caller-supplied destinations, URLs and stage overrides are ignored; removed records return no destination.
- Campaign links change only the selected encounter preview. Locked encounters remain locked; the campaign frontier never advances from Journal navigation.
- Selected research, family and Hunt records scroll into view. A matching active Ancient attempt takes precedence over its catalog card, keeping held cargo accessible.

## Verification contract

Focused tests cover fresh/legacy saves, read purity on deeply frozen data, frontier boundaries through stage 10,001, bounded combined filters, actual Prime eligibility, fossil piece validation, live mission and crafting clocks, restore, breeding/hatching, stable family identities, actual Trophy ledgers, stale records and forged destinations.

Local browser verification uses an isolated localhost origin and disposable fixtures, never a public account. Check a fresh Journal, Guardian paging/search and locked preview, retained filters, targeted Codex/research/fossil/family links, old milestone controls, ready summaries, manual collection, reload and console errors. Record exact release build, public asset hashes and HerbyBot visible-note evidence separately before claiming delivery.

## Boundaries

This is an index over existing systems. It adds no new reward currency, automatic collection, campaign completion, Prime rank, Growth cap or combat balance changes. Existing dungeon catalog and reduced W34.1 stamina costs are retained. Desktop is unchanged.

## Local candidate verification

- 663 gameplay tests, including 13 focused Journal tests; all 33 cloud tests passed.
- Browser checks verified a fresh Journal, combined Guardian filters and 24-record pages, retained searches, locked stage-10,000 preview with the actual 1,000-clear frontier preserved, and targeted Codex, fossil, research, family and Hunt destinations.
- A disposable local fixture exposed four ready activities. Workshop, Hatchery, Sanctuary and Hunt collection controls removed their records only after manual collection. The mission paid 40 Bones/6 Herbs and the repeat Hunt paid 41,085 Bones/1 Insight, with no duplicate trophy.
- The original milestone pin and manual First Trail claim still worked. Browser console errors were empty.
- Startup guard: 448,540 JavaScript bytes, 147,263 gzip bytes, 122,414 CSS bytes and 48 lazy activity chunks. Existing limits are unchanged.
- Source CI, exact public deployment, asset hashes and saved visible HerbyBot notes remain release gates.

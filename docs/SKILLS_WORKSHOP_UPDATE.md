# Skills, Mastery & Crafting — first gameplay release

## What is included
Four independent level 1–50 skills: Fossil Excavation, Foraging, Quarrying and Crafting. Each gathering skill has three original locations, unlocked at levels 1, 10 and 25. Skill experience comes only from completed gathering cycles or collected crafting orders. No historical XP is invented from existing currency balances.

Gathering mastery at 50 / 250 / 1,000 completed actions grants 10% / 20% / 30% extra output. Fractional output carries into later actions. Applying mastery once per action makes frequent collection and a single offline collection identical. Offline gathering remains capped at eight hours. Switching locations automatically collects completed work and stores unfinished time separately for each location; viewing a skill is not switching an assignment.

The original Camp page is replaced with a responsive skill workspace: skill navigation, location previews, active-cycle progress, precise rewards, level progress and mastery milestones. The Outpost overview uses the same gathering calculation.

The workshop has eight recipes: Field Tonic, Razor Claws, Scale Guard, Flint Fangs, Bone Claws, Stone Shell, Iron Scales and Guardian Emblem. Batches are 1, 5 or 10 items, with one active order. The UI shows material costs, duration, output and XP before starting. Materials are reserved up front, and explicit cancellation refunds all of them with no items or XP. Collection waits for the complete order, then awards output once. Gear remains in the order if storage fills while crafting. Crafting mastery shortens future orders by 5% / 10% / 15%; current order duration never changes.

Crafted tonics can be stored. Each consumed tonic restores up to 25 stamina and shares the existing 30-minute Herb Tonic cooldown. A full stamina bar never consumes a tonic. Existing immediate brewing and daily rest remain available, with recovery shortcuts using stored tonics first. Existing Razor Claws and Scale Guard tiers are retained, and the workshop can add new tiers.

Gear can be explicitly locked or unlocked in the Armoury. Locks prevent both single-item and bulk breakdown, including stale confirmation selections. Quick selection skips locked gear. Locks do not prevent equipment use or upgrades and survive save restoration, import and cloud storage.

## Save compatibility and limitations
Optional `campSkills` and `workshop` fields are added to the existing version 7 save, with conservative defaults for old saves. `inventory.items[].locked` is an optional boolean. Existing dinosaur IDs, growth, equipment IDs, campaign stages, currencies, gene data and account settings are unchanged. No database schema migration or new paid service is needed.

Progression is still calculated on the client. Deterministic reward guards prevent duplicate local actions, but this is not server-authoritative anti-cheat or a multiplayer economy. The possible human-with-companions direction is not enabled or substituted for the dinosaur game.

## Validation
154 browser/domain unit tests passed, including new tests for claim timing, fractional yield, mastery thresholds, partial-cycle preservation, the offline cap, rollback clocks, migration, resource reservation, refunds, full inventories, tonic cooldowns, unique equipment output, locks and cloud-validator acceptance. Seven account-core tests passed locally. Production Vite build passed.

Chromium UI checks used the exact built JS/CSS in an isolated document with a synthetic save and mocked account responses; external fonts/art were unavailable. Camp and Crafting were checked at 1440, 1024, 820, 390 and 360 pixel widths. No viewport overflow or runtime page errors were found. Real UI action checks covered collection, skill previews, craft reservation/completion/cancellation, stored tonics, single and bulk lock protection and navigation through all 14 existing activities. These checks are not a signed-in production cloud-save round trip and did not use any player's live save.

Deployment results are reported separately after GitHub validation and Render checks.

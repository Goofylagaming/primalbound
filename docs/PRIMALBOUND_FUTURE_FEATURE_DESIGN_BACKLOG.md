# Primalbound Future Feature Design Backlog

> DESIGN ONLY. Nothing in this file is implemented unless the separate parity backlog says it is verified in Web or World/Desktop.

Purpose:
- preserve future feature ideas so design work is not lost between chats;
- keep Web and World/Desktop moving toward the same universe without forcing identical mechanics;
- let future implementation start from an agreed design instead of spending time re-designing old ideas;
- separate approved ideas, active design work, parked ideas and rejected directions.

## Status legend

- `DESIGNING` — currently being fleshed out.
- `DESIGNED` — coherent enough to implement later, but not approved for implementation automatically.
- `PARKED` — worth retaining, but not a near-term priority.
- `REVIEW` — needs balance/UX decisions before it becomes implementation-ready.
- `WEB-FIRST` — best proven in the browser game first.
- `WORLD-FIRST` — best prototyped physically in Desktop first.
- `SHARED` — same core system should exist in both, with platform-appropriate presentation.
- `NOT IMPLEMENTED` — explicit reminder that the design is not shipped.

## Design principles

1. Web remains the management / idle / collection / strategy interpretation of Primalbound.
2. World/Desktop remains the explorable human + dinosaur RPG interpretation.
3. Shared concepts should reuse stable species IDs, item identities, boss names, research terms and progression language where practical.
4. Do not add a new currency unless the system genuinely cannot work with existing resources/progression.
5. Do not punish long-term dinosaur investment with permanent random deletion.
6. Avoid daily-login pressure becoming the main game.
7. Prefer systems that connect existing mechanics instead of adding isolated menus.
8. World should physically represent systems where practical: buildings, boards, journals, tracks, trophies, expedition staging and bosses.
9. Web can abstract travel/time more aggressively, but should retain meaningful preparation and choice.
10. New systems must not silently invalidate active jobs, eggs, missions, saves or owned equipment when later implemented.

---

# ARC 1 — The Expedition Research Loop

Status: **DESIGNING · SHARED · NOT IMPLEMENTED**

Goal: connect Codex research, gathering, Outpost progression, team-building and boss hunting into one larger progression loop.

Core loop:

**Explore / research → recover fossils and evidence → improve Outpost research → prepare expedition → locate Ancient Hunt → build the right pack → defeat Ancient → display trophy / unlock new research**

Arc 1 contains five linked systems:
1. Expedition Operations
2. Pack Formations
3. Fossil Archive
4. Outpost Research
5. Ancient Hunts

---

## 1. Expedition Operations

Status: **DESIGNED v1 · SHARED · NOT IMPLEMENTED**

### Purpose

Create a strategic layer above normal campaign fights and passive Sanctuary Missions.

This is not another automatic timer mission. Expedition Operations are deliberate player-prepared runs using the active pack.

### Web version

Player opens **Expedition Operations** from the Outpost / Expedition Journal.

Flow:
1. Choose region.
2. Choose operation type.
3. Choose active pack.
4. Review supplies and modifiers.
5. Add optional difficulty conditions.
6. Confirm expedition.
7. Resolve a short chain of encounters/events.
8. Extract, retreat or continue deeper.

### Operation types

- **Survey** — research, Codex evidence, regional reputation.
- **Hunt** — locate a target creature or guardian.
- **Recover** — fossils, relics, lost expedition supplies.
- **Escort** — protect researchers/supplies through an encounter chain.
- **Explore** — mixed events with higher discovery chance.
- **Ancient Trail** — unlocked later; prerequisite path to an Ancient Hunt.

### Supplies

Use existing resources rather than a new currency.

Possible preparation costs:
- Field Tonics / recovery supplies.
- Herbs.
- crafted utility items.
- optional Bones fee for logistics.
- special consumables unlocked through Research later.

Supplies should be **reviewed before confirmation** and reserved only when the operation begins.

### Difficulty modifiers

Optional modifiers raise an **Expedition Reward Multiplier**.

Examples:
- Scarce Recovery — healing effectiveness reduced.
- Guardian Presence — stronger guardian encounter chance.
- Predator Density — more combat events.
- Harsh Weather — region-specific penalties.
- Limited Supplies — fewer recovery uses.
- Mutant Activity — rare later-game modifier.
- Deep Route — one extra encounter before extraction.
- Prime Territory — harder enemies; Prime-related research/rewards.

Rules:
- No permanent dinosaur loss.
- Failure means retreat, lost expedition time/supplies, reduced extraction, or no completion reward.
- Never delete equipment.
- No modifier should secretly apply after confirmation.

### Web operation structure

Recommended v1:
- 3 event nodes for standard operations.
- 5 event nodes for Deep Route.
- final choice: extract or face optional final threat where appropriate.
- deterministic reward preview range, not exact RNG outcome.
- active operation should be saved safely between nodes.

### World/Desktop adaptation

Physical Expedition Board at the Outpost:
- player chooses destination and objective;
- supplies are loaded at the board;
- selected expedition becomes an objective in the Explorer Journal;
- the player physically travels through the region;
- tracks, camps, encounters and evidence replace Web event cards;
- extraction means returning to a safe camp/outpost or reaching an exit point.

World should avoid literal "three cards then reward" presentation.

### Unlock direction

- Standard Operations: after early Tier 1 onboarding.
- Hunt / Recover: after first guardian and first excavation unlock.
- Deep Route modifiers: Tier 2+.
- Ancient Trail: after Fossil Archive + Guardian Research prerequisites.

### Reward direction

May include:
- existing materials;
- Bones;
- Prime Essence only where thematically justified;
- fossils;
- regional research;
- cosmetic/trophy components;
- Ancient Hunt evidence;
- rare relic fragments later.

Do not award first-clear DNA or mutant-exclusive set gear from generic operations.

---

## 2. Pack Roles & Formations

Status: **DESIGNED v1 · SHARED · NOT IMPLEMENTED**

### Purpose

Make a three-dinosaur pack about composition and positioning rather than only choosing the three largest stats.

### Web formation

Three positions:
- **Frontline**
- **Centre**
- **Rear**

Players can reorder the active pack outside combat.

Formation changes should not move equipment or alter saved companion identity.

### Role interactions

Examples:
- Tank / Guardian in Frontline: improved interception/protection.
- Brawler in Frontline: stronger opening pressure.
- Support in Centre: improved team recovery/buffs.
- Scout in Centre/Rear: initiative / encounter information.
- Hunter in Rear: bonus against weakened or marked targets.
- Ambusher in Rear: stronger first ability / opening strike.
- Defender in Centre: protects both adjacent positions.

### Formation bonuses

Keep them readable and capped.

Recommended design:
- each dinosaur can gain at most one position bonus;
- team can have at most one formation synergy bonus;
- no formation bonus exceeds roughly 10–15% equivalent power;
- formation should influence builds, not make an otherwise viable dinosaur unusable.

### Saved packs

Saved companion packs should also save **formation order**.

Applying a saved pack:
- still requires explicit confirmation;
- should not move gear;
- should preserve missing-member protection;
- should show if a member is unavailable because of a mission.

### World/Desktop adaptation

Do not use literal row slots.

Translate to companion tactics:
- **Lead / Close / Trail** positioning around the human.
- commands for Focus, Guard, Support or Scout behaviour.
- squad formation changes outside active combat.
- later: simple spacing presets rather than RTS micromanagement.

### Future extension

Pack Bonds can later build on formations, but are not part of v1.

---

## 3. Fossil Archive

Status: **DESIGNED v1 · SHARED · NOT IMPLEMENTED**

### Purpose

Give Fossil Excavation a long-term collection goal and connect the Codex to Outpost progression.

### Fossil collections

Each supported species can have a fossil set made from several categories rather than dozens of tiny pieces.

Recommended:
- Skull fragment
- Vertebra
- Limb
- Rare specimen

A species set is complete when all required categories are found.

### Drop philosophy

Fossils come from:
- Fossil Excavation.
- Recover Expeditions.
- specific dig sites.
- rare operation events.
- Ancient Hunt preparation in limited cases.

Avoid:
- premium purchase.
- random shop rotation.
- boss loot being the only source.

### Duplicate handling

Duplicates should still be useful.

Recommended duplicate value:
- contribute **Archive Research** toward that species/family;
- or can be donated for generic Research progress.

Do not create a player-trading fossil economy yet.

### Archive milestones

Possible milestones:
- 5 completed fossil sets.
- 15 sets.
- 30 sets.
- 60 sets.
- complete available fossil collection.

Rewards should favour:
- research unlocks;
- Outpost decoration;
- Codex lore;
- expedition discovery bonuses;
- cosmetics/titles.

Avoid large permanent universal combat multipliers.

### Species Codex integration

Completed fossil set adds a **Palaeontology** section to the Codex entry:
- discovered bones;
- habitat notes;
- reconstructed silhouette/art;
- research level.

### World/Desktop adaptation

Physical Fossil Archive / Museum building:
- display cases populate with completed sets;
- dig sites produce visible fossil nodes;
- player can inspect completed exhibits;
- Archive upgrades can add new wings/displays.

---

## 4. Outpost Research

Status: **DESIGNED v1 · SHARED · NOT IMPLEMENTED**

### Purpose

Create a discovery-driven progression tree that connects Codex, fossils, expeditions and guardians without another spendable currency grind.

### Research progress

Recommended term: **Research Insight**.

Insight is not a purchasable wallet currency. It is progression earned from meaningful discoveries.

Sources:
- first species discoveries;
- Codex research milestones;
- completed fossil sets;
- guardian research milestones;
- expedition discoveries;
- Ancient Hunt milestones.

### Research branches

#### Creature Biology
Unlocks:
- better Codex analysis;
- improved breeding/lineage tools later;
- creature-role information;
- non-combat expedition bonuses.

#### Expedition Logistics
Unlocks:
- extra operation options;
- deeper routes;
- better supply efficiency;
- advanced expedition modifiers.

#### Craftsmanship
Unlocks:
- utility recipes;
- relic handling;
- specialised expedition gear;
- workshop QoL rather than raw gear inflation.

#### Guardian Studies
Unlocks:
- guardian weakness information;
- targeted hunts;
- Ancient Hunt prerequisites;
- trophy/research features.

#### Ancient Studies
Late-game branch:
- Ancient Hunt chains;
- relic identification;
- rare world events;
- trophy hall upgrades.

### Tree rules

- no respec cost needed if Insight permanently unlocks nodes;
- branch gates can require discoveries, not just point totals;
- avoid fake choices where one node is mathematically mandatory;
- research should unlock options more often than flat damage.

### World/Desktop adaptation

Physical Research Wing / Scholar's Archive:
- inspect research table;
- view discovered specimens;
- unlock expedition notes;
- visible books/maps/trophies accumulate with progress.

---

## 5. Ancient Hunts

Status: **DESIGNED v1 · SHARED · NOT IMPLEMENTED**

### Purpose

Create legendary natural bosses distinct from mutated creatures.

**Ancients are extraordinary natural specimens.**
**Mutants are altered/unnatural threats.**

They must remain separate categories in the Codex and reward structure.

### Hunt structure

Ancient Hunt requires preparation rather than appearing as another campaign stage.

Suggested chain:
1. discover first evidence;
2. complete region research threshold;
3. recover Ancient track/sign;
4. complete an Ancient Trail expedition;
5. identify one or more weaknesses;
6. assemble pack;
7. attempt hunt.

### Initial Ancient concepts

#### Moss-Crowned Colossus
Region identity: deep forest / overgrown ruins.
Combat identity: extremely durable herbivore, trampling zones, summons environmental cover/destruction.
Research counterplay: learn safe flank windows.

#### Ashmaw
Region identity: volcanic / ashlands.
Combat identity: aggressive predator with heat/enrage phases.
Research counterplay: manage eruption zones and punish exhausted phase.

#### Drowned Monarch
Region identity: delta / wetlands.
Combat identity: amphibious ambush predator, alternating land/water pressure.
Research counterplay: predict attack lanes through discovered nesting/sign evidence.

#### Riftback Sovereign
Region identity: late rift territory.
Combat identity: disorienting zone control and reposition pressure.
Research counterplay: Research Wing reveals stable safe zones.

#### Pale Thunderer
Region identity: ice/storm highlands.
Combat identity: charge/impact boss with storm telegraphs.
Research counterplay: bait charge into environmental openings.

Names are working Primalbound-original concepts and can be changed during art/lore design.

### Ancient rewards

First clear:
- unique trophy;
- Ancient Codex entry;
- Research Insight;
- one signature cosmetic/decorative reward;
- Ancient Relic fragment or guaranteed relic blueprint.

Repeat clears:
- controlled resource/relic progression;
- no duplicate one-time trophy;
- no mandatory infinite farm for core campaign progression.

### Difficulty

Ancients sit above normal Final Guardians but do not automatically exceed every Mutant.

Suggested ladder:
Normal < Guardian < Final Guardian < Ancient / Mutant specialised threats.

Ancient difficulty should come from mechanics and preparation, not only inflated HP.

### World/Desktop adaptation

Physical lair / arena:
- track evidence in-world;
- hunt preparation journal;
- boss-specific arena;
- trophy physically displayed at Outpost;
- replayable hunt after first clear.

---

# ARC 2 — Individual Companion Identity

Status: **PARKED FOR NEXT DESIGN PASS · SHARED · NOT IMPLEMENTED**

Candidate systems:
- Companion Specialisations.
- Behaviour Traits.
- Pack Bonds.
- Companion accolades / history.
- deeper favourite system.
- companion roles outside combat.
- retirement / legacy WITHOUT deleting the dinosaur.

Design constraint:
Individuality must not make breeding a mandatory min-max spreadsheet.

---

# ARC 3 — Relics, Trophies & Visible Progress

Status: **PARKED · SHARED · NOT IMPLEMENTED**

Candidate systems:
- Ancient Relics.
- Pack Relic slot.
- Outpost Relic slot.
- Trophy Hall.
- Guardian trophies.
- Ancient trophies.
- fossil displays.
- hybrid trophies.
- Prime milestones.
- Outpost decoration rewards.

Design constraint:
Relics should modify decisions/mechanics more often than simply add Attack/HP.

---

# ARC 4 — Living Regions

Status: **PARKED · SHARED · NOT IMPLEMENTED**

Candidate systems:
- Weather & biome conditions.
- Regional Reputation.
- regional research.
- temporary world events.
- migrating creature activity.
- resource surges.
- danger states.
- settlement/world response in Desktop.

Design constraint:
Avoid real-time FOMO windows that punish players for not logging in at a particular hour.

---

# ARC 5 — Challenge Expeditions

Status: **PARKED · WEB-FIRST · NOT IMPLEMENTED**

Candidate modifiers:
- no healing;
- guardian enrage;
- herbivore-only;
- carnivore-only;
- no Prime;
- one companion only;
- no equipment sets;
- limited recovery;
- random seeded regional route.

Potential structure:
- weekly shared seed;
- personal best;
- fixed starting conditions where needed;
- cosmetic/title rewards;
- no pay-to-win ranking.

World adaptation can later become Trial Arenas or special expedition contracts.

---

# ARC 6 — Unified Expedition Journal

Status: **DESIGN DIRECTION APPROVED · SHARED · NOT IMPLEMENTED AS A UNIFIED SYSTEM**

Goal:
Gradually unify currently separate records under one player-facing identity.

Sections:
- Creatures
- Regions
- Guardians
- Fossils
- Expeditions
- Ancient Hunts
- Lineages
- Research
- Trophies

Web:
one coherent Journal shell with management pages inside it.

World:
the Explorer Journal already exists and is the natural home for these systems.

Constraint:
Do not delete useful existing screens just to force everything into one mega-page. The Journal should become the index/navigation layer.

---

# Future idea parking lot

Status: **PARKED / UNPRIORITISED**

- Companion Specialisations.
- Behaviour Traits.
- Pack Bonds.
- Ancient Relics.
- Trophy Hall.
- Weather.
- Regional Reputation.
- seeded Challenge Expeditions.
- rare inherited traits.
- breeding pair presets.
- equipment loadout presets.
- Outpost Expedition Lodge.
- Training Yard expansion.
- Fossil Archive building.
- Herbalist Hut.
- Research Wing.
- guardian mastery/research.
- specialist expedition companions.
- ancient lairs.
- region-specific expedition camps.
- world events.
- cosmetic titles.
- Outpost decoration collection.
- companion accolades/history.
- expedition supply recipes.
- research-driven utility crafting.

---

# Design queue

This is the order to continue design work, not implementation priority.

1. **Finish Arc 1 numbers and UI wireframes**
   - Expedition operation unlocks.
   - operation supply costs.
   - reward multiplier limits.
   - Research Insight progression.
   - Fossil set counts.
   - first Ancient Hunt unlock chain.
   - Web page layouts.
   - World physical interaction map.

2. **Design Arc 2 — Companion Identity**
   - specialisation trees by role/species family.
   - behaviour traits.
   - Pack Bonds.
   - respec/anti-grind rules.

3. **Design Arc 3 — Relics & Trophy Hall**
   - relic categories.
   - drop rules.
   - duplicate protection.
   - physical trophy displays.

4. **Design Arc 4 — Living Regions**
   - weather matrix.
   - reputation track.
   - regional events.
   - no-FOMO rules.

5. **Design Arc 5 — Challenge Expeditions**
   - modifier pool.
   - scoring.
   - reward policy.
   - anti-pay-to-win rules.

---

# Change log

## 2026-10-24 — initial design backlog
Created design-only backlog after World/Desktop parity reconciliation through M20 and current Web release-note infrastructure.
Started full design of Arc 1:
- Expedition Operations
- Pack Roles & Formations
- Fossil Archive
- Outpost Research
- Ancient Hunts

No gameplay code, saves, live branches or production services were changed.

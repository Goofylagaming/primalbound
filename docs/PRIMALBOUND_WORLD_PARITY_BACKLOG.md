# Primalbound World / Desktop Parity Backlog

Purpose: persistent checklist of Web systems and ideas that should be reviewed for the separate Primalbound World / Desktop game.

Rules:
- Web and World remain separate codebases.
- Do not blindly copy browser mechanics; translate them into the 3D human + dinosaur RPG where appropriate.
- Stable creature/species IDs should remain aligned wherever practical.
- Mark items complete only after the World project actually implements and tests them.
- Add new Web release parity items to this file after each meaningful release.
- "Must match" = shared design/system direction. "Adapt" = same idea, different 3D implementation. "Web-only" = normally do not copy.

Legend:
- [ ] Not yet confirmed in World
- [x] Confirmed implemented and retained in the latest verified World milestone
- [ ] 🟡 **Partial:** some of the parity target exists, but the full item is not complete
- In Web-only/exclusion sections, [x] can mean the item was intentionally not copied

---

## Reconciliation snapshot — 2026-10-24

Compared against:
- **Web live branch:** `ai/primalbound-independent-web` at `54cd0948`.
- **World/Desktop latest milestone:** `ai/primalbound-world-m20` at `3958f2f5`.
- **Notion working copy:** Primalbound — Web ↔ World Master Development Log.

Findings:
- Web gameplay parity targets through the Missions / Lineage / Guardian Balance release remain valid. Release `54cd0948` is a Web balance/QoL pass: stamina regenerates every 2 minutes, Titan/Dungeon stamina costs are lower, Biome Mastery finishes at 100 wins, and Daily/Weekly targets are lighter. This does not create a new mandatory World parity feature because World uses its own real-time activity model.
- World/Desktop has advanced from M8 through **M20** and retains the earlier verified stack.
- Items below were ticked only where the World implementation is present and retained in M20. Partial items remain unchecked with a yellow marker.
- Still **not implemented in World**: online accounts/cloud saves, multiplayer/shared-economy safeguards, breeding/hatchery/lineage, Sanctuary Missions/route mastery, Prime progression, Web genetics/hybrids, Web companion gear/loadout parity, a dedicated no-reward Training Grounds mode, weekly contracts/Journey parity, and the mutant-boss chain.

### World milestones now reconciled into this backlog
- [x] **M9 / Saddled Trails** — saddles, safe mounted travel, camera-relative WASD, retained companion stance/cooldowns.
- [x] **M10 / Hearth & Harvest** — weighted enemy loot, waiting-loot safety, starter village, recruitable gatherers.
- [x] **M11 / Room to Grow** — plot clearing/restoration, level 1–3 settlement upgrades, 18 residents, bulk/custom storage transfers, compact UI.
- [x] **M12 / Frontier Homesteads** — independent homestead state on all 200 outdoor maps, tier-scaled gathering and active-play worker production.
- [x] **M13 / Frontier Exchange** — caravans, local reputation, specialists, trade crates, regional settlement identity and defence groundwork.
- [x] **M14 / Siege & Supply** — physical settlement raids, Guards, storage expansion, local-stock crafting.
- [x] **M15 / Strongholds & Style** — walls/watchtowers/repair crews plus ten-tier melee weapons and armour.
- [x] **M16 / Farshot Frontier** — full Ranged class, ammunition, projectile collision/cover and ranged raiders.
- [x] **M17 / Aetherbound** — full Magic class, Aether, 50 spells, 120 caster items, spell mastery and Arcanist production.
- [x] **M18 / Workshop Orders** — physical Workbench job board, reserved materials, queued work, safe result tray and Workbench upgrades.
- [x] **M19 / Explorer Field Guide** — shared Web species IDs, discovery/ownership research, best companion level/growth, tracks and nests.
- [x] **M20 / Living Bestiary** — roaming field specimens, automatic sightings, fought/defeated research, separate non-campaign creature encounters.

---

## 1. Core identity and architecture

### Must match
- [x] Keep Primalbound World recognisably part of the same Primalbound universe as Web.
- [x] Human explorer is the primary controllable character in World.
- [x] Dinosaur companions are persistent individually identified creatures.
- [ ] 🟡 **Partial:** Use stable species IDs compatible with Web where practical. — M19/M20 use 21 exact shared Web IDs and deliberately keep unmatched companions unmapped; full Web roster parity is not complete.
- [ ] 🟡 **Partial:** Preserve normal species vs hybrid distinction. — The Field Guide stores explicit normal/hybrid metadata, but playable hybrid systems are not implemented yet.
- [ ] Preserve normal guardian vs mutant guardian distinction.
- [ ] Keep Bones, Herbs, Stone, Prime Essence and Mutation Shards conceptually aligned where they make sense.
- [ ] 🟡 **Partial:** Preserve creature growth from juvenile toward full growth. — World records companion level and a derived growth percentage, but does not yet mirror Web's full growth/Prime progression.
- [ ] Preserve Prime progression as a significant late-growth/ascension mechanic.
- [ ] Keep companion equipment separate per individual creature.
- [ ] Keep companion talents/genes/mutations as separate progression layers rather than one generic stat.
- [ ] Do not make the online/shared economy client-authoritative.
- [ ] Before multiplayer trading/shared rewards, move important World economy actions server-side.
- [ ] Test two clients early once shared-world/account systems begin.

### Adapt for World
- [x] Replace Web menu navigation with physical Outpost/Sanctuary locations where useful.
- [x] Keep menus for detailed management, but make major systems discoverable in-world.
- [x] Human movement: click-to-move or equivalent comfortable desktop controls.
- [x] Raised rotatable/zoomable camera.
- [x] Companion follows human naturally.
- [x] Companion can enter combat without replacing the human player.
- [x] Local/offline prototype saves first; authenticated persistent saves later.

---

## 2. Accounts, saves and recovery

### Must match
- [ ] Username/password account flow when World moves beyond local prototype.
- [ ] Character/account selection before entering the world.
- [ ] Cloud-backed persistent save.
- [ ] Revision/conflict protection for important saves.
- [ ] Recovery history / restore previous save state.
- [ ] 🟡 **Partial:** Local emergency backup/export. — Verified .bak recovery and milestone import exist; there is not yet a general user export workflow.
- [ ] Never silently replace a valid save with a fresh save on transient network failure.
- [ ] Explicit device/local-save status when cloud is unavailable.
- [ ] 🟡 **Partial:** Preserve stable dinosaur identities across reloads and cloud sync. — Stable companion identities persist through local saves/imports; cloud sync is not implemented.
- [ ] Preserve lineage parent IDs across reloads and sync.

### Adapt for World
- [ ] Use server timestamps for long-running online timers.
- [x] Keep local save fallback for offline/single-player mode if supported.
- [ ] Add safe reconnect handling after connection loss.
- [ ] Add account/session recovery UX suitable for a desktop client.

---

## 3. Sanctuary and companion collection

### Must match
- [x] Sanctuary collection of owned dinosaurs.
- [x] Owned / missing / discovered state.
- [ ] Search companions by species and custom name.
- [ ] Filter active companions.
- [ ] Filter reserve companions.
- [ ] Show companions currently away on missions.
- [ ] Preserve individually named hatchlings.
- [ ] 🟡 **Partial:** Preserve individual growth, level, genes, talents, mutations and equipment. — World persists companion level/bond/cooldowns and some research growth data, but does not yet have the full Web per-companion genes/talents/mutations/equipment stack.
- [ ] Saved companion packs / teams.
- [ ] Up to three highlighted/current companions as a primary loadout concept.
- [ ] Saved team selection should not silently change active team until explicitly applied.
- [ ] Missing members in a saved team should never be replaced automatically with another dinosaur.

### Adapt for World
- [x] Physical Sanctuary pens/stalls or roster area.
- [ ] 🟡 **Partial:** Favourite/current companions visibly placed close to the player at the Outpost. — The active companion is physically present/following and can be summoned/dismissed; multi-favourite Sanctuary presentation is not built.
- [x] Reserve roster managed through Sanctuary UI/NPC/station.
- [ ] Saved packs become quick companion squad/loadout presets at the Sanctuary.
- [x] Prevent instant squad switching during inappropriate combat states.

---

## 4. Creature Codex / Explorer Journal

### Must match
- [ ] 🟡 **Partial:** Shared species catalogue. — Field Guide currently mirrors 21 legitimate Web species IDs rather than the full Web roster.
- [x] Owned state.
- [x] Missing state.
- [x] Best companion growth.
- [x] Best companion level.
- [ ] Prime presence/count.
- [ ] Generation information for bred creatures.
- [x] Species role.
- [x] Diet.
- [x] Signature ability.
- [x] Hybrid identification.
- [ ] Mutant/boss association where relevant.
- [ ] Collection milestones at approximately 25 / 50 / 100 / complete collection.
- [ ] Dedicated creature art / concept entry where available.

### Adapt for World
- [x] Turn Codex into Explorer Journal / Field Guide.
- [x] Unlock entries by seeing a creature.
- [x] Add additional knowledge by fighting it.
- [x] Add additional knowledge by recruiting/taming it.
- [ ] 🟡 **Partial:** Add additional knowledge by hatching it. — M19 has a Hatched research event in the schema, but World breeding/hatching gameplay is not implemented.
- [x] Add track/nest/study discoveries.
- [ ] 🟡 **Partial:** Add mutant-form discovery. — M19 has a Mutant research event hook, but World mutant encounters are not implemented.
- [ ] Optional journal completion rewards such as titles/cosmetics rather than raw power.
- [ ] Surface inherited/pass-on gene profiles and an owned-species-by-gene filter in Field Guide entries, adapted to World lineage/research records. — Web W22.3A/B adds read-only gene effects, unique carrier counts, and filtering; review for World, but do not mark complete before implementation and tests.
- [ ] Surface recorded mutation profiles, existing effects and unique owned-dinosaur carrier counts in Field Guide entries, with a mutation filter that composes with other filters. — Web W22.3C adds this as read-only Codex data; review a World adaptation using existing creature records and mutation effects. World implementation remains unverified.
- [x] Make journal usable while travelling, not only at the Outpost.

### Web-only / developer-facing
- [x] Do not copy the Web "Needs portrait" developer filter into player-facing World unless useful for development tooling.

---

## 5. Companion loadouts and Armoury

### Must match
- [ ] Focus primary Armoury view on the three companions currently being developed.
- [ ] Show current equipment visually for highlighted companions.
- [ ] Compact reserve roster rather than giant cards for every creature.
- [ ] Search reserves.
- [ ] Show growth and level in reserve list.
- [ ] Show equipped-piece count.
- [ ] Mark companions unavailable because they are on missions.
- [ ] Individual equipment slots.
- [x] Equipment lock/protection.
- [ ] 🟡 **Partial:** Gear upgrades. — World has tiered/replaceable gear progression and legacy rank migration, but not the same per-item upgrade model as Web.
- [x] Gear breakdown/salvage.
- [x] Prevent salvaging equipped gear.
- [x] Prevent salvaging locked gear.
- [x] Inventory capacity.
- [ ] Expandable storage through Outpost progression.
- [ ] 🟡 **Partial:** Auto-equip selected companion. — World has Best sword + shield / Best spear helpers for the human explorer, not companion auto-equip.
- [ ] Auto-equip displayed pack/team.
- [ ] Auto-equip must not steal gear from other companions.
- [ ] Auto-equip should preserve useful active set bonuses where possible.
- [x] Equipment comparison.
- [ ] Show set pieces gained/lost before replacement.
- [ ] Confirmation before breaking a useful set manually.

### Adapt for World
- [x] Armoury building or equipment station in Outpost.
- [x] Physical/visual companion equipment preview where assets allow.
- [ ] Reconcile Web W24.1A’s stage-clear gate for Workshop gear and dungeon loot with World’s existing M21 tier-clear gate; show the requirement clearly at the physical Armoury while preserving World’s tier rewards and owned gear. This is an adaptation review, not a World code change.
- [ ] Quick compare three current companions side-by-side.
- [ ] Show weakest equipment slot.
- [ ] Show best available upgrade.
- [ ] Later: saved equipment loadouts separate from saved dinosaur teams.

---

## 6. Equipment sets and targeted hunts

### Must match
- [ ] Twinfang set identity.
- [ ] Ironhide set identity.
- [ ] Venomheart set identity.
- [ ] Lifebloom set identity.
- [ ] 2-piece and 3-piece threshold concept.
- [ ] Set effects should require distinct equipment slots.
- [ ] Mutant bosses should be meaningful targeted sources for specific sets.
- [ ] 🟡 **Partial:** Preserve boss-specific loot identity rather than making every reward generic. — Guardian/dungeon first-clear gear exists, but Web-style targeted mutant set farming does not.
- [x] First-clear special rewards remain separate from repeatable normal loot.

### Adapt for World
- [ ] Mutant lairs/guardian arenas as physical destinations.
- [ ] Targeted hunting board could show which mutant drops which set.
- [ ] 3-piece effects should have visible combat feedback.
- [ ] Avoid blindly copying Web turn-counter procs where real-time combat needs a more natural trigger.

---

## 7. Growth and Prime

### Must match
- [ ] Growth progression.
- [ ] Meaningful milestones around 25%, 50%, 75% and 100%.
- [ ] Permanent passives earned through growth milestones.
- [ ] Prime eligibility at high growth.
- [ ] Prime should feel like ascension, not just another level.
- [ ] Growth costs/rewards should stay economically meaningful.
- [ ] Multiple upgrade amounts where useful.
- [ ] Hold-to-upgrade convenience where UI supports it.

### Adapt for World
- [ ] Growth changes companion visuals/scale where feasible.
- [ ] Growth training can happen via combat, care, training yard, quests or feeding.
- [ ] Prime transformation should have an in-world ceremony/effect.
- [ ] Training Yard Outpost facility can support growth.

---

## 8. Breeding, Hatchery and lineage

### Must match
- [ ] Two compatible parent selection.
- [ ] Parent growth eligibility.
- [ ] Parent recovery/rest after breeding.
- [ ] Egg incubation.
- [ ] Offline/elapsed incubation support.
- [ ] Preview before spending breeding resources.
- [ ] Show exact possible offspring species.
- [ ] Show exact gene combinations.
- [ ] Show mutation inheritance chance.
- [ ] Show incubation time.
- [ ] Show generation.
- [ ] Normal breeding does not create hybrids.
- [ ] Hybrids remain a separate advanced system.
- [ ] Hatchlings have persistent unique IDs.
- [ ] Hatchlings can be renamed.
- [ ] Renaming must not break lineage.
- [ ] Favourite breeding stock.
- [ ] Up to a sensible capped favourites list.
- [ ] Parents stored as stable IDs.
- [ ] Family record shows parents.
- [ ] Family record shows grandparents.
- [ ] Family record shows siblings.
- [ ] Family record shows offspring.
- [ ] Generations persist.

### Adapt for World
- [ ] Physical Nursery/Hatchery building.
- [ ] Eggs visible in incubators/nests.
- [ ] Favourite breeders visually marked in Sanctuary.
- [ ] Family tree presented as a journal/pedigree UI.
- [ ] Optional breeding pair presets later.
- [ ] Search/filter breeders by species, genes, generation and growth.
- [ ] Later: rare inherited traits only if they can be balanced without mandatory breeding grind.

---

## 9. Genetics and hybrids

### Must match
- [ ] Boss DNA as a distinct progression path.
- [ ] First-clear DNA protection.
- [ ] No duplicate first-clear DNA from replays.
- [ ] DNA Lab remains separate from ordinary breeding.
- [ ] Preserve six original hybrid identities:
  - [ ] Bicephalon / Two-Headed Tyrant line.
  - [ ] Veilstalker / Rex-Raptor Chimera line.
  - [ ] Tidefang / Abyss Splicer line.
  - [ ] Ironhide / Ironjaw line.
  - [ ] Nightfall / Void Stalker line.
  - [ ] Frostbane / Frosthowl line.
- [ ] Each hybrid has a distinct gameplay role/ability.

### Adapt for World
- [ ] Genetics lab becomes a physical Outpost research building.
- [ ] Mutant samples/DNA acquired from actual guardian encounters.
- [ ] Hybrid creation should have a substantial visible process.
- [ ] Do not let ordinary breeding accidentally bypass DNA Lab progression.

---

## 10. Sanctuary Missions / companion expeditions

### Must match
- [ ] Reserve companions can be sent away without disrupting the active team.
- [ ] No permanent companion death from standard missions.
- [ ] Fixed reward terms when a mission starts.
- [ ] Mission progress persists across reload/offline time.
- [ ] Manual collection.
- [ ] No automatic infinite repeat.
- [ ] Recall unfinished mission safely.
- [ ] Recall gives no reward.
- [ ] Companion cannot be simultaneously on two missions.
- [ ] Mission companion cannot join active combat team.
- [ ] Mission companion cannot breed until returned.
- [ ] Multiple mission slots unlock through progression.
- [ ] Growth improves mission performance.
- [ ] Matching roles improve mission performance.
- [ ] Two-companion teams can gain a team bonus.
- [ ] Route-specific mastery/proficiency.
- [ ] Route mastery at repeated completion milestones.
- [ ] Route mastery affects future missions, not already-dispatched jobs.
- [ ] Short missions.
- [ ] Medium missions.
- [ ] Long 4-hour missions.
- [ ] Long 8-hour missions.
- [ ] Late routes require both world/campaign progression and mission experience.

### Web routes to translate
- [ ] Fernwood Foraging.
- [ ] Fossil Recovery.
- [ ] Outpost Supply Run.
- [ ] Guardian Reconnaissance.
- [ ] Amber Trail Survey.
- [ ] Ancient Quarry Expedition.
- [ ] Riftwatch Patrol.
- [ ] Prime Frontier Expedition.

### Adapt for World
- [ ] Physical expedition/mission board at the Outpost.
- [ ] Departure/return animation or companion staging.
- [ ] Route-specific regions on the world map.
- [ ] Long expeditions can continue while player explores elsewhere.
- [ ] Return notification at Outpost or journal.
- [ ] Route mastery could unlock safer paths, shortcut camps or specialist perks instead of only percentage rewards.
- [ ] Avoid boss-exclusive DNA/set loot from passive missions.

---

## 11. Gathering skills and mastery

### Must match
- [ ] Fossil Excavation.
- [ ] Foraging.
- [ ] Quarrying.
- [ ] Crafting skill.
- [ ] Skill levels.
- [ ] Activity mastery milestones.
- [ ] Better output with mastery.
- [ ] Offline gathering cap concept.
- [ ] Unfinished gathering progress survives switching/reload where practical.
- [ ] Distinct gathering locations unlock with progression.

### Adapt for World
- [x] Human physically gathers at resource nodes.
- [x] Recruitable companions/workers can support idle gathering at Outpost.
- [ ] Fossil dig sites.
- [x] Herb/plant nodes.
- [x] Quarry/stone nodes.
- [ ] 🟡 **Partial:** Gathering tools and animations. — Gathering has physical interaction and animation, but tool-specific animation coverage is still limited.
- [x] Outpost workers continue passive work while the player explores.
- [ ] **Adapt for World:** Show Homestead resource/site, worker assignment and saved partial progress; inspect plots without moving workers. Web W23.1A–C now presents Bones/Herbs/Stone plots over one shared worker, supports direct assignment from paused plot cards, and collects ready cycles from the active card. These are views/actions over existing production, not added output. World has map-specific homestead workers and production rules; adapt assignment and collection as physical interactions while preserving local stock and World’s worker/timer/rate rules. Do not copy Web’s single-worker restriction or 8-hour offline cap.

---

## 12. Crafting and Workshop

### Must match
- [ ] Shared recipe identities where practical.
- [ ] Field Tonic.
- [ ] Early weapon/armour/relic recipes.
- [ ] Mid-tier recipes.
- [ ] Epic recipes.
- [ ] Legendary recipes.
- [ ] Recipe unlocks tied to crafting progression.
- [x] Recipe unlocks tied to world/campaign progression where appropriate.
- [x] Crafting materials are shown before confirmation.
- [x] Exact material shortfalls.
- [x] No spending during preview.
- [ ] 🟡 **Partial:** Review/confirm before starting work. — Crafting shows exact costs and submits through a physical Workshop, but the World flow does not mirror every Web review/confirmation step.
- [x] Materials reserved when accepted.
- [x] Multiple sequential jobs.
- [x] One active job plus waiting jobs.
- [x] Jobs run sequentially.
- [x] Completed output waits safely for collection.
- [ ] Cancelling uncollected work refunds reserved materials.
- [x] Completed gear should remain safe if inventory becomes full.
- [x] Workbench upgrades improve production.
- [ ] Crafting mastery improves future production time.
- [ ] Tracked crafting goal / bookmark.

### Adapt for World
- [x] Physical Workbench.
- [x] Physical Workshop job board.
- [x] Walk to Workbench -> select recipe -> add job.
- [x] Active and queued work orders visibly attached to station.
- [ ] Optional worker/companion animation while crafting.
- [ ] Server time for multiplayer crafting queues.
- [x] Crafting capacity upgrades through Workbench tiers.

---

## 13. Outpost facilities

### Must match
- [x] Upgradeable Outpost rather than static menu hub.
- [ ] 🟡 **Partial:** Armoury Storehouse progression. — World has tiered Storehouse/local-stock capacity and paid storage expansions, but not the Web Armoury-specific gear-capacity facility.
- [x] Artisan Workbench progression.
- [ ] Nursery Shelter progression.
- [x] Permanent tiers.
- [x] Resource costs.
- [x] Progression prerequisites.
- [ ] Existing jobs/eggs keep their original finish time if a facility upgrades mid-process.

### World facilities to add/adapt
- [x] Storehouse visibly expands storage.
- [ ] 🟡 **Partial:** Workbench visibly upgrades. — Workbench levels and throughput are visible on the order board; a full model-by-model visual upgrade pass is not yet confirmed.
- [ ] Nursery visibly upgrades.
- [ ] Expedition Lodge for mission capacity/rewards.
- [ ] Training Yard for growth/training.
- [ ] Fossil Archive for excavation/research.
- [ ] Herbalist Hut for tonic/herb systems.
- [ ] Research Wing / Genetics Lab.
- [x] Building upgrades should visually alter the Outpost where feasible.
- [ ] Avoid unnecessary extra currencies just for construction.

---

## 14. Stamina and recovery

### Must match conceptually
- [ ] A resource limiting repeated high-value combat/actions where needed.
- [ ] Natural recovery.
- [ ] Daily free rest/recovery.
- [ ] Herb-based recovery option.
- [ ] Crafted Field Tonics.
- [ ] Full stamina should never consume a tonic.
- [ ] Cooldowns prevent accidental spam/duplicate use.

### Adapt for World
- [ ] Decide whether stamina applies to player, companions, expedition attempts, or only instanced activities.
- [ ] Avoid copying Web stamina if real-time exploration feels worse with it.
- [ ] Tonics can become real inventory consumables.

---

## 15. Campaign / Expeditions

### Must match
- [x] Ten major progression tiers/expeditions.
- [x] Each tier meaningfully harder and more rewarding.
- [x] Distinct biome chapters.
- [x] Guardians at regular progression gates.
- [x] Final guardian for major biome/chapter.
- [ ] Mutant guardians as a higher threat class.
- [x] First-clear rewards.
- [x] Repeatable normal rewards.
- [x] Tier ascension/permanent account progression concept.
- [x] No accidental tier resets/wraparound.

### Adapt for World
- [ ] 🟡 **Partial:** Replace 10,000 literal menu stages with regions, quests, encounters and dungeons while preserving the tier ladder. — World has 200 explorable maps, physical route markers, dungeons and quests, but still retains 10,000 sequential encounter definitions.
- [x] World Expedition Tier 1-10 can each represent escalating world state/region difficulty.
- [x] Better rewards at higher tiers.
- [x] Region unlocks should make the world feel larger, not just increase numbers.

---

## 16. Guardian and campaign balance

### Must match
- [ ] 🟡 **Partial:** Normal encounter < Guardian < Final Guardian < Mutant Guardian threat ladder. — Normal/guardian/final guardian progression is built; mutant guardians are not yet implemented.
- [x] Guardian must feel materially stronger than immediately preceding normal fight.
- [x] Stronger guardian must give correspondingly better reward.
- [ ] Mutant guardians retain distinct mechanics rather than only larger health.
- [x] First-clear rewards remain meaningful.

### Current Web tuning to use as a reference, not a literal real-time formula
- [ ] Tier 2-10 standard guardian: roughly +18% threat vs baseline.
- [ ] Tier 2-10 biome final: roughly +28% threat vs baseline.
- [ ] Standard guardian: roughly +12% Bones / +10% Prime equivalent reward.
- [ ] Biome final: roughly +22% Bones / +15% Prime equivalent reward.
- [ ] Mutants keep their larger bespoke multipliers/effects.
- [ ] Tier 1 legacy curve remains the early-game reference.

### Adapt for World
- [x] Use Training/QA encounters to compare real player skill, AI and companion builds.
- [x] Real-time boss difficulty must account for movement/dodging, not just stats.
- [ ] 🟡 **Partial:** Add telegraphs and phases for guardian identity. — Guardian telegraphs and dodgeable attacks exist; multi-phase guardian encounters are not yet a general system.

---

## 17. Combat V2 concepts

### Must match
- [ ] Individual companion health.
- [x] Individual companion abilities.
- [ ] Companion roles.
- [ ] 🟡 **Partial:** Team synergy. — Companion skills such as Pack Rally create explorer/companion synergy, but there is no multi-companion team system yet.
- [x] Guardian telegraphs.
- [ ] Guardian phases/enrage where appropriate.
- [ ] Mutant-specific mechanics.
- [ ] 🟡 **Partial:** Equipment set effects. — World has armour sets and full-set armour bonuses, but not Web's distinct 2-piece/3-piece effect system.
- [ ] Healing must not revive unless an ability explicitly says so.
- [ ] 🟡 **Partial:** Combat logs/replay equivalents useful for debugging. — Bond journal events and extensive automated combat verification exist; there is no player-facing replay system.

### Adapt for World
- [x] Human attacks and abilities.
- [x] Companion autonomous AI with commands.
- [x] Target selection/lock-on.
- [x] Dodge/movement.
- [x] Companion command wheel or hotkeys.
- [ ] Consider Web W24.1B’s 2×/5×/10× stamina sweep choices for already-cleared encounters; preserve World’s own per-run reward and inventory rules if adapted. No World code changed in the Web release.
- [ ] Group/formation commands later.
- [x] Visible boss attack telegraphs.
- [ ] Distinct mutant animations/effects.

---

## 18. Training Grounds

### Must match intent
- [ ] Safe practice mode.
- [ ] Practice costs no progression resource.
- [ ] Practice awards no real loot.
- [ ] Practice does not alter campaign progress.
- [ ] Practice can compare saved companion teams.
- [ ] Practice uses real combat rules.
- [ ] Results are samples, not guaranteed win odds.

### Adapt for World
- [ ] Physical Training Yard.
- [ ] Sparring dummy / simulated guardian fights.
- [ ] Select saved companion team.
- [ ] No durability/resource loss.
- [ ] Damage summary / survival summary after session.
- [ ] Advanced debug arena for development builds.

---

## 19. Weekly contracts / field contracts

### Must match
- [ ] Weekly objectives.
- [ ] Campaign combat objectives.
- [ ] Gathering objectives.
- [ ] Crafting objectives.
- [ ] Breeding/hatching objective.
- [ ] Featured biome/region objective.
- [ ] Mutant/guardian objective.
- [ ] Individual claim.
- [ ] Bulk claim.
- [ ] Reset protection.
- [ ] No duplicate reward claims.

### Adapt for World
- [ ] Contract board at Outpost.
- [ ] NPC expedition coordinator.
- [ ] Region-specific weekly jobs.
- [ ] Mutant bounty contracts.
- [ ] Gathering/crafting requests.
- [ ] Avoid creating chores that dominate normal exploration.

---

## 20. Journey Journal / permanent milestones

### Must match
- [ ] Permanent progression milestones.
- [ ] Chapters/categories.
- [ ] Campaign progression goals.
- [ ] Collection goals.
- [ ] Growth goals.
- [ ] Breeding goals.
- [ ] Gathering goals.
- [ ] Crafting goals.
- [ ] Gear goals.
- [ ] Boss goals.
- [ ] Hybrid goals.
- [ ] One-time claims.
- [ ] Bulk claim.
- [ ] Pinned/trackable goal.
- [ ] Earned milestones remain earned if gear later changes.

### Adapt for World
- [ ] Explorer Journal milestone section.
- [ ] Track one objective on HUD.
- [ ] Use titles/cosmetics/outpost decorations for some rewards.
- [ ] Tie story milestones to actual quests/regions rather than only counters.

---

## 21. Daily/repeatable progression

- [ ] Daily recovery/rest concept.
- [ ] Daily objectives where they add value.
- [ ] If World adopts login rewards, use the Web rule: **7-day cycle, one claim per AEST day, missed days never reset or skip the sequence**.
- [ ] Keep login rewards resource/utility based; do not lock exclusive creatures or mandatory power behind attendance.
- [ ] Use the shared fixed **AEST (UTC+10)** reset convention for equivalent World daily/weekly systems unless World later becomes region/server-time authoritative.
- [ ] Avoid excessive daily-login pressure.
- [ ] Keep repeatable activities supplementary to exploration.
- [ ] Protect against clock manipulation if online rewards matter.
- [ ] Do not copy Web's stamina timer literally into World real-time combat; adapt pacing to the activity.

### Adapt for World
- [ ] Consider a “claim ready” action in the physical Journal/Outpost daily board; retain individual claims and World’s reward/reset rules. Web W25.1A does not change World code.

---

## 22. Mutant bosses

### Must match identities / concepts
- [ ] Two-Headed Tyrant.
- [ ] Rex-Raptor Chimera / Veilstalker lineage.
- [ ] Abyss Splicer.
- [ ] Ironjaw Abomination.
- [ ] Void Stalker.
- [ ] Frosthowl Leviathan.
- [ ] Each has distinct attack behaviour.
- [ ] Each has targeted progression rewards.
- [ ] Mutant boss first clears matter.
- [ ] Mutants are not merely recoloured normal creatures.

### Adapt for World
- [ ] Unique models/materials/heads/appendages where feasible.
- [ ] Unique arena intro.
- [ ] Multi-phase real-time behaviour.
- [ ] Visual/audio telegraphs.
- [ ] Trophy/Codex entry after defeat.
- [ ] DNA/sample collection animation.

---

## 23. Outpost UI/status translated to World

- [x] Active companion pack status.
- [ ] 🟡 **Partial:** Companion growth status. — Field Guide records best growth derived from World progression, but World does not yet mirror Web's dedicated growth screen.
- [x] Gathering status.
- [ ] Contract status.
- [ ] Stamina/recovery status where relevant.
- [ ] Hatchery ready indicator.
- [x] Crafting ready indicator.
- [ ] Mission return indicator.
- [x] Gear storage status.
- [ ] Journey reward ready indicator.
- [x] Avoid turning World into a wall of browser panels; surface these through environment + compact HUD.

---

## 24. Notifications / ready states

- [ ] Egg ready.
- [ ] Crafting complete.
- [ ] Sanctuary Mission returned.
- [ ] Weekly contract claim ready.
- [ ] Journey milestone reward ready.
- [ ] Outpost upgrade affordable, if not too noisy.
- [ ] Return from long expedition.
- [ ] Cloud/save problem.
- [ ] Keep notification system unobtrusive.

---

## 25. Performance and loading

### Must match engineering direction
- [ ] Keep startup/download size controlled.
- [ ] Lazy-load heavy screens/systems.
- [ ] Do not raise budgets just because a new feature is convenient.
- [ ] Separate lightweight shared state helpers from heavy feature modules.
- [ ] Recovery UI if an optional screen fails to load.
- [ ] Never wipe save because one lazy screen fails.

### Adapt for World
- [x] Stream regions/assets.
- [ ] Load large creature models on demand.
- [ ] Pool common combat effects.
- [ ] Keep Outpost startup light.
- [ ] Maintain explicit performance budgets for Windows builds.
- [ ] Test low/mid-range hardware, not only development PC.

---

## 26. Portraits / creature visuals

### Shared direction
- [ ] 🟡 **Partial:** Keep species visual identity consistent between Web and World. — Stable IDs are aligned, but many World creatures still reuse placeholder rex/raptor archetype models.
- [ ] Use Web portraits as concept/reference, not necessarily direct World textures.
- [ ] Continue filling missing species art.
- [ ] Give hybrids unique art.
- [ ] Give major mutant bosses unique art.
- [ ] Avoid obvious mismatched placeholder styles in final release.

### Current Web portrait batches to reference
- [ ] Baryonyx example.
- [ ] Batch 1 species.
- [ ] Batch 2 species.
- [ ] Batch 3 species.
- [ ] Batch 4 species.
- [ ] Batch 5 species.
- [ ] Keep future portrait batches synced into World concept-art/reference list.

---

## 27. Audio / ambience later

- [ ] Optional biome ambience.
- [ ] Forest ambience.
- [ ] River/rain ambience.
- [ ] Subtle UI confirmation sounds.
- [ ] Crafting completion sound.
- [ ] Egg hatch sound.
- [ ] Mission return sound.
- [ ] Boss/guardian audio identity.
- [ ] Independent volume controls.
- [x] Full mute support.
- [ ] Avoid constant noisy idle-game feedback.

---

## 28. Human character systems unique to World

These are World-specific and do not need Web parity.

- [x] Human character model.
- [ ] Character customization.
- [x] Human equipment.
- [x] Human inventory.
- [x] Human health.
- [ ] Human stamina if useful.
- [x] Human combat abilities.
- [x] Interaction system.
- [x] Click-to-move.
- [x] Camera rotation.
- [x] Camera zoom.
- [x] Gathering animation.
- [x] Crafting interaction.
- [x] NPC dialogue.
- [x] Quest interaction.
- [x] Companion command system.
- [x] Companion follow behaviour.
- [x] Companion stay/recall.
- [x] Companion mount/saddle later if retained in design.
- [x] Houses/village systems later if they remain part of World scope.

---

## 29. First playable World milestone

- [x] One Outpost.
- [x] One wilderness region.
- [x] One human explorer.
- [x] One raptor companion.
- [x] Movement.
- [x] Rotatable raised camera.
- [x] Companion follow.
- [x] One gathering node.
- [x] One crafting station.
- [x] A few enemies.
- [x] Short quest chain.
- [x] One guardian/boss.
- [x] Local save/load.
- [x] Windows build/export/install process.

---

## 30. Later multiplayer / shared-world safeguards

- [ ] Server-authoritative currency.
- [ ] Server-authoritative loot.
- [ ] Server-authoritative crafting completion.
- [ ] Server-authoritative trading.
- [ ] Server-authoritative mission rewards.
- [ ] Server-authoritative boss first clears.
- [ ] Server-authoritative DNA.
- [ ] Idempotent reward claims.
- [ ] Reconnect handling.
- [ ] Duplicate-session handling.
- [ ] Basic abuse/cheat protection.
- [ ] Two-client integration testing.
- [ ] Do not expose development/admin controls to normal clients.

---

## 31. Web-only ideas that normally should NOT be copied literally

- [ ] 10,000 separate button-driven campaign stages.
- [ ] Browser-specific "Needs portrait" filter.
- [ ] Client-clock authoritative timers once World is online.
- [x] Dense sidebar navigation as the primary way to experience the game.
- [x] Pure stat-only versions of systems that could be physical/visual in World.
- [x] Browser fallback messaging that does not apply to the desktop client.

---

## 32. Current highest-priority parity items for World

- [x] Physical Workshop job board with sequential crafting queue.
- [x] Explorer Journal / Creature Codex.
- [ ] Sanctuary mission board with short/long companion expeditions.
- [ ] Route mastery / expedition proficiency.
- [ ] Favourite breeding stock.
- [ ] Persistent family lineage.
- [ ] Physical Nursery/Hatchery.
- [ ] Three-companion primary loadout + reserve roster.
- [ ] 🟡 **Partial:** Guardian difficulty ladder. — Normal and guardian tiers are implemented with telegraphs and first-clear rewards; mutant-guardian parity is still missing.
- [ ] Training Yard / safe practice.
- [x] Upgradeable Outpost facilities.
- [ ] 🟡 **Partial:** Shared item/recipe/species naming and IDs where practical. — Species IDs are partly shared; World equipment, materials and many recipes intentionally diverge.
- [ ] Mutant guardian identity and targeted loot.
- [ ] Stable cloud/account architecture before shared economy.

---

## Change log

### 2026-10-26 — W25.1A claim ready daily contracts
Web Preview release `bc339ae844656246933d4fa22b501ac2f4160530` adds one action to claim every completed, unclaimed daily contract reward from the Journal and corrects the reset label to 00:00 AEST. Mission goals, reward amounts, individual claims and save fields are unchanged. **Adapt for World:** consider a similar action in the physical Journal/Outpost while preserving World reset and reward rules. No World code changed in this Web release.

### 2026-10-26 — W24.1B two-run stamina sweep
Web Preview release `63cbe6d4c8f874f1ff7c52503b549cc6b54026d7` adds a 2× repeat sweep alongside 5× and 10× for already-cleared campaign encounters. Each run still costs one stamina and grants standard rewards and eligible gear; mutant inventory capacity is checked before spending stamina. Sweeps remain repeat clears and do not grant first-clear rewards or repeat Mutation Shards. **Adapt for World:** consider matching the choices with World’s own per-run reward and inventory rules. No World code changed in this Web release.

### 2026-10-26 — W24.1A cleared-stage gear unlocks
Web Preview release `f4b8f0358b7d53cc245caa2a93159eaaf6c1d2db` unlocks Workshop gear recipes only after the listed campaign stage is cleared and limits dungeon gear to items whose campaign unlock stage has already been cleared. Existing queued orders remain collectable. **Adapt for World:** compare these stage-level requirements with World’s existing M21 tier-clear gate and make the requirement clear in the physical Armoury; preserve World’s tier rewards and already-owned gear. No World code changed in this Web release.

### 2026-10-26 — W23.1C Homestead plot collection
Web Preview release `fa7d1c90b4b1cda9572ee460f666f5fc90e669e7` adds a ready-cycle collection action to the active Homestead plot card. It calls the existing worker collection operation and grants no extra cycles, progress or rewards; gathering rates, mastery, offline cap and save data are unchanged. **Adapt for World:** offer a physical collection interaction at the active Homestead/worker while preserving World’s map-specific production and local-stock rules. This remains unimplemented in World.

### 2026-10-26 — W23.1B direct Homestead worker assignment
Web Preview release `af9d8b13f4542f44a5a0d5a35fad0a36624b92f9` lets players assign the shared gathering worker directly from a paused plot card; “View locations” still opens the site selector. It does not change worker count, rates, output, cap or saves. **Adapt for World:** connect plot assignment to a physical worker/station interaction and keep World’s map-specific worker and production rules. This remains unimplemented in World.

### 2026-10-26 — W23.1A Homestead gathering plots
Web Preview release `66ae50e9aeb507bb272427eea095dbaa0d0eaa7d` adds visible Bones, Herb and Stone plots backed by the existing gathering assignment, saved site selection and partial-cycle state. Opening a plot previews it; explicit assignment changes the worker. Gathering rates, total output, save fields and the 8-hour offline cap are unchanged. Review a World physical status/interaction adaptation, but retain World’s map-specific worker and production rules.

### 2026-10-25 — W22.3C Creature Codex mutation profiles and filter
Web Preview release `0855d1c2d32ded7def89a4992678552f9d626987` adds read-only owned mutation profiles: recorded effects and unique carrier counts, plus a mutation filter composed with the existing Codex filters. No mutation effects, breeding odds, progression, resources or saves changed. Review a World Field Guide adaptation; it remains unimplemented.

### 2026-10-25 — W22.3A/B Creature Codex gene profiles and filters
Web releases merged at `d8ed9469a170024cd584207dc4e287794a1e0f00` and `64899fc1f42d17ec2ef3779ebbe1b3c15882062c`: owned species Codex cards expose inherited/pass-on gene profiles, effects, and unique owned-carrier counts; the Codex can filter owned species by gene while preserving other filters. This is read-only UI and does not change breeding odds, genes, saves or balances. Consider adapting a Field Guide profile and filter for World alongside M23 lineage; the World feature remains unimplemented.

### 2026-10-25 — Web daily rewards, AEST clock & grind balance
Web release `46e21d22`: added a no-reset 7-day Daily Login Reward cycle; standardised Daily Login, Daily Contracts, Daily Camp Rest, Titan lockouts and Monday Weekly resets on fixed AEST (UTC+10); stamina regeneration 5m → 2m; Titan stamina 12–24; Dungeon stamina 10/15/20/30/40/50; Biome Mastery thresholds 5/15/30/60/100; lower Daily/Weekly targets. Old Mastery claims and matching legacy weekly progress migrate safely. World should copy the **forgiving/no-streak-reset philosophy and shared AEST convention only if it adopts equivalent timed systems**; do not copy browser stamina gating literally into real-time World combat.

### 2026-10-24 — reconciliation pass
Compared the Notion/GitHub parity notes against current Web `997361d6` and World/Desktop M20 `3958f2f5`. Ticked verified World implementations, marked partial adaptations, and added M9–M20 milestone coverage.

### 2026-10-24 — initial backlog
Initial persistent parity backlog created after Web release `00b1c38`.
Included all major parity items from:
- Cloud save/recovery
- Combat V2
- 10-tier campaign
- Growth / Prime
- Gear and equipment sets
- Mutant bosses / DNA / hybrids
- Skills / mastery / crafting
- Crafting queue
- Outpost facilities
- Weekly contracts
- Journey Journal
- Saved packs
- Training Grounds
- Sanctuary Missions v1/v2
- Creature Codex
- Hatchery / breeding / lineage
- Armoury three-dinosaur loadout focus
- Portrait batches through Batch 5
- First campaign guardian balance pass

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
- [x] Confirmed implemented in World
- [~] Partially implemented / needs parity review

---

## 1. Core identity and architecture

### Must match
- [ ] Keep Primalbound World recognisably part of the same Primalbound universe as Web.
- [ ] Human explorer is the primary controllable character in World.
- [ ] Dinosaur companions are persistent individually identified creatures.
- [ ] Use stable species IDs compatible with Web where practical.
- [ ] Preserve normal species vs hybrid distinction.
- [ ] Preserve normal guardian vs mutant guardian distinction.
- [ ] Keep Bones, Herbs, Stone, Prime Essence and Mutation Shards conceptually aligned where they make sense.
- [ ] Preserve creature growth from juvenile toward full growth.
- [ ] Preserve Prime progression as a significant late-growth/ascension mechanic.
- [ ] Keep companion equipment separate per individual creature.
- [ ] Keep companion talents/genes/mutations as separate progression layers rather than one generic stat.
- [ ] Do not make the online/shared economy client-authoritative.
- [ ] Before multiplayer trading/shared rewards, move important World economy actions server-side.
- [ ] Test two clients early once shared-world/account systems begin.

### Adapt for World
- [ ] Replace Web menu navigation with physical Outpost/Sanctuary locations where useful.
- [ ] Keep menus for detailed management, but make major systems discoverable in-world.
- [ ] Human movement: click-to-move or equivalent comfortable desktop controls.
- [ ] Raised rotatable/zoomable camera.
- [ ] Companion follows human naturally.
- [ ] Companion can enter combat without replacing the human player.
- [ ] Local/offline prototype saves first; authenticated persistent saves later.

---

## 2. Accounts, saves and recovery

### Must match
- [ ] Username/password account flow when World moves beyond local prototype.
- [ ] Character/account selection before entering the world.
- [ ] Cloud-backed persistent save.
- [ ] Revision/conflict protection for important saves.
- [ ] Recovery history / restore previous save state.
- [ ] Local emergency backup/export.
- [ ] Never silently replace a valid save with a fresh save on transient network failure.
- [ ] Explicit device/local-save status when cloud is unavailable.
- [ ] Preserve stable dinosaur identities across reloads and cloud sync.
- [ ] Preserve lineage parent IDs across reloads and sync.

### Adapt for World
- [ ] Use server timestamps for long-running online timers.
- [ ] Keep local save fallback for offline/single-player mode if supported.
- [ ] Add safe reconnect handling after connection loss.
- [ ] Add account/session recovery UX suitable for a desktop client.

---

## 3. Sanctuary and companion collection

### Must match
- [ ] Sanctuary collection of owned dinosaurs.
- [ ] Owned / missing / discovered state.
- [ ] Search companions by species and custom name.
- [ ] Filter active companions.
- [ ] Filter reserve companions.
- [ ] Show companions currently away on missions.
- [ ] Preserve individually named hatchlings.
- [ ] Preserve individual growth, level, genes, talents, mutations and equipment.
- [ ] Saved companion packs / teams.
- [ ] Up to three highlighted/current companions as a primary loadout concept.
- [ ] Saved team selection should not silently change active team until explicitly applied.
- [ ] Missing members in a saved team should never be replaced automatically with another dinosaur.

### Adapt for World
- [ ] Physical Sanctuary pens/stalls or roster area.
- [ ] Favourite/current companions visibly placed close to the player at the Outpost.
- [ ] Reserve roster managed through Sanctuary UI/NPC/station.
- [ ] Saved packs become quick companion squad/loadout presets at the Sanctuary.
- [ ] Prevent instant squad switching during inappropriate combat states.

---

## 4. Creature Codex / Explorer Journal

### Must match
- [ ] Shared species catalogue.
- [ ] Owned state.
- [ ] Missing state.
- [ ] Best companion growth.
- [ ] Best companion level.
- [ ] Prime presence/count.
- [ ] Generation information for bred creatures.
- [ ] Species role.
- [ ] Diet.
- [ ] Signature ability.
- [ ] Hybrid identification.
- [ ] Mutant/boss association where relevant.
- [ ] Collection milestones at approximately 25 / 50 / 100 / complete collection.
- [ ] Dedicated creature art / concept entry where available.

### Adapt for World
- [ ] Turn Codex into Explorer Journal / Field Guide.
- [ ] Unlock entries by seeing a creature.
- [ ] Add additional knowledge by fighting it.
- [ ] Add additional knowledge by recruiting/taming it.
- [ ] Add additional knowledge by hatching it.
- [ ] Add track/nest/study discoveries.
- [ ] Add mutant-form discovery.
- [ ] Optional journal completion rewards such as titles/cosmetics rather than raw power.
- [ ] Make journal usable while travelling, not only at the Outpost.

### Web-only / developer-facing
- [ ] Do not copy the Web "Needs portrait" developer filter into player-facing World unless useful for development tooling.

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
- [ ] Equipment lock/protection.
- [ ] Gear upgrades.
- [ ] Gear breakdown/salvage.
- [ ] Prevent salvaging equipped gear.
- [ ] Prevent salvaging locked gear.
- [ ] Inventory capacity.
- [ ] Expandable storage through Outpost progression.
- [ ] Auto-equip selected companion.
- [ ] Auto-equip displayed pack/team.
- [ ] Auto-equip must not steal gear from other companions.
- [ ] Auto-equip should preserve useful active set bonuses where possible.
- [ ] Equipment comparison.
- [ ] Show set pieces gained/lost before replacement.
- [ ] Confirmation before breaking a useful set manually.

### Adapt for World
- [ ] Armoury building or equipment station in Outpost.
- [ ] Physical/visual companion equipment preview where assets allow.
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
- [ ] Preserve boss-specific loot identity rather than making every reward generic.
- [ ] First-clear special rewards remain separate from repeatable normal loot.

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
- [ ] Human physically gathers at resource nodes.
- [ ] Recruitable companions/workers can support idle gathering at Outpost.
- [ ] Fossil dig sites.
- [ ] Herb/plant nodes.
- [ ] Quarry/stone nodes.
- [ ] Gathering tools and animations.
- [ ] Outpost workers continue passive work while the player explores.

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
- [ ] Recipe unlocks tied to world/campaign progression where appropriate.
- [ ] Crafting materials are shown before confirmation.
- [ ] Exact material shortfalls.
- [ ] No spending during preview.
- [ ] Review/confirm before starting work.
- [ ] Materials reserved when accepted.
- [ ] Multiple sequential jobs.
- [ ] One active job plus waiting jobs.
- [ ] Jobs run sequentially.
- [ ] Completed output waits safely for collection.
- [ ] Cancelling uncollected work refunds reserved materials.
- [ ] Completed gear should remain safe if inventory becomes full.
- [ ] Workbench upgrades improve production.
- [ ] Crafting mastery improves future production time.
- [ ] Tracked crafting goal / bookmark.

### Adapt for World
- [ ] Physical Workbench.
- [ ] Physical Workshop job board.
- [ ] Walk to Workbench -> select recipe -> add job.
- [ ] Active and queued work orders visibly attached to station.
- [ ] Optional worker/companion animation while crafting.
- [ ] Server time for multiplayer crafting queues.
- [ ] Crafting capacity upgrades through Workbench tiers.

---

## 13. Outpost facilities

### Must match
- [ ] Upgradeable Outpost rather than static menu hub.
- [ ] Armoury Storehouse progression.
- [ ] Artisan Workbench progression.
- [ ] Nursery Shelter progression.
- [ ] Permanent tiers.
- [ ] Resource costs.
- [ ] Progression prerequisites.
- [ ] Existing jobs/eggs keep their original finish time if a facility upgrades mid-process.

### World facilities to add/adapt
- [ ] Storehouse visibly expands storage.
- [ ] Workbench visibly upgrades.
- [ ] Nursery visibly upgrades.
- [ ] Expedition Lodge for mission capacity/rewards.
- [ ] Training Yard for growth/training.
- [ ] Fossil Archive for excavation/research.
- [ ] Herbalist Hut for tonic/herb systems.
- [ ] Research Wing / Genetics Lab.
- [ ] Building upgrades should visually alter the Outpost where feasible.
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
- [ ] Ten major progression tiers/expeditions.
- [ ] Each tier meaningfully harder and more rewarding.
- [ ] Distinct biome chapters.
- [ ] Guardians at regular progression gates.
- [ ] Final guardian for major biome/chapter.
- [ ] Mutant guardians as a higher threat class.
- [ ] First-clear rewards.
- [ ] Repeatable normal rewards.
- [ ] Tier ascension/permanent account progression concept.
- [ ] No accidental tier resets/wraparound.

### Adapt for World
- [ ] Replace 10,000 literal menu stages with regions, quests, encounters and dungeons while preserving the tier ladder.
- [ ] World Expedition Tier 1-10 can each represent escalating world state/region difficulty.
- [ ] Better rewards at higher tiers.
- [ ] Region unlocks should make the world feel larger, not just increase numbers.

---

## 16. Guardian and campaign balance

### Must match
- [ ] Normal encounter < Guardian < Final Guardian < Mutant Guardian threat ladder.
- [ ] Guardian must feel materially stronger than immediately preceding normal fight.
- [ ] Stronger guardian must give correspondingly better reward.
- [ ] Mutant guardians retain distinct mechanics rather than only larger health.
- [ ] First-clear rewards remain meaningful.

### Current Web tuning to use as a reference, not a literal real-time formula
- [ ] Tier 2-10 standard guardian: roughly +18% threat vs baseline.
- [ ] Tier 2-10 biome final: roughly +28% threat vs baseline.
- [ ] Standard guardian: roughly +12% Bones / +10% Prime equivalent reward.
- [ ] Biome final: roughly +22% Bones / +15% Prime equivalent reward.
- [ ] Mutants keep their larger bespoke multipliers/effects.
- [ ] Tier 1 legacy curve remains the early-game reference.

### Adapt for World
- [ ] Use Training/QA encounters to compare real player skill, AI and companion builds.
- [ ] Real-time boss difficulty must account for movement/dodging, not just stats.
- [ ] Add telegraphs and phases for guardian identity.

---

## 17. Combat V2 concepts

### Must match
- [ ] Individual companion health.
- [ ] Individual companion abilities.
- [ ] Companion roles.
- [ ] Team synergy.
- [ ] Guardian telegraphs.
- [ ] Guardian phases/enrage where appropriate.
- [ ] Mutant-specific mechanics.
- [ ] Equipment set effects.
- [ ] Healing must not revive unless an ability explicitly says so.
- [ ] Combat logs/replay equivalents useful for debugging.

### Adapt for World
- [ ] Human attacks and abilities.
- [ ] Companion autonomous AI with commands.
- [ ] Target selection/lock-on.
- [ ] Dodge/movement.
- [ ] Companion command wheel or hotkeys.
- [ ] Group/formation commands later.
- [ ] Visible boss attack telegraphs.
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
- [ ] Avoid excessive daily-login pressure.
- [ ] Keep repeatable activities supplementary to exploration.
- [ ] Protect against clock manipulation if online rewards matter.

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

- [ ] Active companion pack status.
- [ ] Companion growth status.
- [ ] Gathering status.
- [ ] Contract status.
- [ ] Stamina/recovery status where relevant.
- [ ] Hatchery ready indicator.
- [ ] Crafting ready indicator.
- [ ] Mission return indicator.
- [ ] Gear storage status.
- [ ] Journey reward ready indicator.
- [ ] Avoid turning World into a wall of browser panels; surface these through environment + compact HUD.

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
- [ ] Stream regions/assets.
- [ ] Load large creature models on demand.
- [ ] Pool common combat effects.
- [ ] Keep Outpost startup light.
- [ ] Maintain explicit performance budgets for Windows builds.
- [ ] Test low/mid-range hardware, not only development PC.

---

## 26. Portraits / creature visuals

### Shared direction
- [ ] Keep species visual identity consistent between Web and World.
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
- [ ] Full mute support.
- [ ] Avoid constant noisy idle-game feedback.

---

## 28. Human character systems unique to World

These are World-specific and do not need Web parity.

- [ ] Human character model.
- [ ] Character customization.
- [ ] Human equipment.
- [ ] Human inventory.
- [ ] Human health.
- [ ] Human stamina if useful.
- [ ] Human combat abilities.
- [ ] Interaction system.
- [ ] Click-to-move.
- [ ] Camera rotation.
- [ ] Camera zoom.
- [ ] Gathering animation.
- [ ] Crafting interaction.
- [ ] NPC dialogue.
- [ ] Quest interaction.
- [ ] Companion command system.
- [ ] Companion follow behaviour.
- [ ] Companion stay/recall.
- [ ] Companion mount/saddle later if retained in design.
- [ ] Houses/village systems later if they remain part of World scope.

---

## 29. First playable World milestone

- [ ] One Outpost.
- [ ] One wilderness region.
- [ ] One human explorer.
- [ ] One raptor companion.
- [ ] Movement.
- [ ] Rotatable raised camera.
- [ ] Companion follow.
- [ ] One gathering node.
- [ ] One crafting station.
- [ ] A few enemies.
- [ ] Short quest chain.
- [ ] One guardian/boss.
- [ ] Local save/load.
- [ ] Windows build/export/install process.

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
- [ ] Dense sidebar navigation as the primary way to experience the game.
- [ ] Pure stat-only versions of systems that could be physical/visual in World.
- [ ] Browser fallback messaging that does not apply to the desktop client.

---

## 32. Current highest-priority parity items for World

- [ ] Physical Workshop job board with sequential crafting queue.
- [ ] Explorer Journal / Creature Codex.
- [ ] Sanctuary mission board with short/long companion expeditions.
- [ ] Route mastery / expedition proficiency.
- [ ] Favourite breeding stock.
- [ ] Persistent family lineage.
- [ ] Physical Nursery/Hatchery.
- [ ] Three-companion primary loadout + reserve roster.
- [ ] Guardian difficulty ladder.
- [ ] Training Yard / safe practice.
- [ ] Upgradeable Outpost facilities.
- [ ] Shared item/recipe/species naming and IDs where practical.
- [ ] Mutant guardian identity and targeted loot.
- [ ] Stable cloud/account architecture before shared economy.

---

## Change log

### 2026-10-24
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

# Hollow Valley Medieval v0.2

- The medieval fork is now one continuous 256×256 world instead of Primalbound expedition/region maps.
- Every new game receives a stored procedural seed. The same seed rebuilds the same forests, rocks, roads and resource-node layout after loading.
- Press B for free Build Mode. Place House, Cottage, Lumber Camp, Farm, Quarry and Storehouse structures directly on clear world ground instead of visible fixed plots.
- Building placement still uses the inherited settlement economy underneath, so houses add beds, work buildings unlock jobs and storehouses increase stockpile capacity.
- Press N for town management: residents, jobs, stockpile, guards and defence remain available without exposing the old fixed-plot construction screen.
- Player-built structures are persisted separately in the Hollow Valley Medieval save directory and are restored into the generated world.
- Navigation is rebaked after construction so placed structures participate in pathing.
- Region travel, dungeon transitions and expedition-stage starts are disabled. The target direction is one persistent sandbox with AI lords, field armies and sieges.

See `docs/HOLLOW_VALLEY_MEDIEVAL_V0_2.md`.

---

# Hollow Valley Medieval v0.1

- Private medieval fork based on the verified Primalbound World M36.7 Godot foundation; the M36.7 source branch is unchanged.
- Runs as a separate application with its own `HollowValleyMedievalPrototype` save directory and `HollowValleyMedieval.exe` Windows export.
- Reuses World movement, camera, equipment, crafting, settlement, villagers, riding, squads, guards, raids and save/backup systems.
- The existing low-poly human rig becomes the player lord; human bandits and raiders replace creature combatants in the medieval scene.
- The proven mount controller now drives a procedural low-poly warhorse, preserving the existing riding behaviour while changing the visible model.
- Hollow Vale adds manor, palisade, banner and training-yard dressing around the inherited settlement system.
- Remaining Primalbound-specific screens, gear names, expedition structure and companion terminology are intentionally retained only where they have not yet been converted; they are the next migration target.

See `docs/HOLLOW_VALLEY_MEDIEVAL_V0_1.md` for the conversion map and next milestones.

---

# Primalbound World M36.7

- Play World opens your installed adventure directly and returns to the launcher when you quit. Play Current Version lets you keep playing offline or skip an offered update.
- Check for Updates offers verified Windows updates, and Patch Notes opens the public release notes. Primalbound Web is available separately in your browser.
- If an update stops before its backup is ready, the updater leaves the installed game files in place.
- Seven dinosaur guardians now have their own species appearances in expedition encounters. Look for the clubbed tail of Ankylosaurus, the long claws of Therizinosaurus, and the sail of Spinosaurus.
- Carnotaurus, Triceratops and Allosaurus use their original stylised designs in the wild and in guardian encounters.
- Named Carnotaurus, Triceratops, Allosaurus and Deinosuchus campaign guardians use their matching authored creature appearances. Their health, damage, titles and combat collision stay unchanged.
- Companion appearances follow their creature species instead of being overridden by legacy companion metadata.
- Mosswatch's Lodge, Nursery, Genetics Lab, Companion Armoury, Training Grounds, Archive and Herbalist now form connected town courtyards. Services sit away from combat camps and boundary hills; the Growth/Prime platform clears the houses. Existing Homestead plots and the village board keep their space.
- Music and sound settings, Mutant Set Collection and Quick Gear Guide each have one Close action. Close and Escape return to the existing pause menu.
- The HUD and profile screen show the installed patch version. Exploration guidance returns after sound captions without displaying an obsolete milestone.
- Save and Quit stops sound effects before closing.
- The campaign save format remains unchanged, with existing local profiles and recovery history.

---

# Primalbound World M36.6

- Discover 19 distinct smaller dinosaur species in expedition fights, including Allosaurus, Carnotaurus, Ceratosaurus, Deinosuchus, Triceratops, Stegosaurus, Pteranodon, Gallimimus and more. These are new original, procedural creature silhouettes based on World’s existing species profiles—not meshes extracted from another game.
- Keep Mini Rex in the fifth encounter of every route and the existing guardians in every tenth. Enemies retain the same stage health, damage, rewards and progression rules; their species appearance and display names are updated.
- Fixed a World local-save verification issue caused by checksums changing after JSON serialization. New checksums are calculated on the re-readable payload, while existing validated profiles, older recovery copies and cloud save checksums remain supported.
- Fixed the pause-menu checkpoint and keyboard-help labels appearing as vertical text across the screen. Both controls now scroll with the rest of the menu.
- Existing campaign schema 330, local profiles, inventory, companions, homestead, currencies, equipment and updater behaviour are unchanged by this update.

Read docs/PLAYTEST_M36_6.md for the species list, original-asset provenance, save compatibility checks, in-game walkthrough and source/packaged Windows verification.

---

# Primalbound World M36.5

- Mini Rex now appears as the fifth non-boss encounter in each ten-stage expedition route, beginning at stage 5 in Mosswatch. It uses an animated, smaller licensed T. rex model.
- The Mini Rex keeps normal encounter health, damage, stage rewards, progression and companion combat effects. The original Alpha/guardian encounters and all other stages remain unchanged.
- Mini Rex collision and nameplate match its reduced size. Existing schema-330 campaign progress, local profiles, recovery points, settings and cloud-sync gates are unchanged.
- Fixed a graphics-quality callback error when short-lived encounter creatures are removed during combat or stage changes.

Read docs/PLAYTEST_M36_5.md for Mini Rex encounters, combat, save compatibility and source/packaged Windows verification.

---

# Primalbound World M36.4

- Discover three more optional regional events across the visited World map: Rare Nest / Track Chain, Severe Storm and Rare Bestiary Sighting. Events remain deterministic, non-expiring and claimable once per map.
- New rewards use the existing Bones and physical-material economy. Nest and Bestiary events add the matching sighting or track evidence to the Living Bestiary; no event grants DNA, Prime Essence or Mutation Shards.
- Fixed regional event completion IDs after JSON reload so already resolved events stay resolved after restarting the game.
- The pause panel stays within the visible screen, with scrolling for its lower options on small or portrait windows.
- Existing event claims and campaign saves remain valid. M36.4 adds no campaign save-schema change.

Read docs/PLAYTEST_M36_4.md for the added event families, repeat-claim protection and full source/packaged Windows verification.

---

# Primalbound World M36.3

- Melee, ranged and magic impacts now each have a distinct sound cue. Raising shield guard, releasing a ranged shot and casting a spell also have their own cues.
- The cues use the existing Effects volume and mute settings. Sound captions identify each hit and ability, including when audio is muted.
- M36.3 keeps schema-330 campaign progress, local profiles, recovery points, M35 preferences, offline play and gated cloud sync. It does not migrate or reset existing saves.

Read docs/PLAYTEST_M36_3.md for combat-cue checks and full source/packaged Windows verification.

---

# Primalbound World M36.2

- The Low graphics startup check now applies the actual Low preset before Mosswatch loads.
- Exported Windows verification samples the running game's process working set while the world is loaded. An unavailable or zero memory reading can no longer pass the 512 MiB check.
- M36.2 changes no campaign progress or player settings; existing schema-330 saves and recovery data stay intact.

Read docs/PLAYTEST_M36_2.md for the Low-preset memory check and full source/packaged Windows verification.

---

# Primalbound World M36.1

- The Explorer Field Guide now lists each owned companion’s current growth, next growth milestone, Prime eligibility or awakening, and training XP. A species page filters that list to the matching creature.
- The Mosswatch Lodge now displays route trophies only after mastery is earned, with visible Rank I, II or III crests. Collecting the mission that reaches a rank updates the Lodge display immediately.
- M36.1 keeps the existing schema-330 campaign, local profiles, recovery points, offline play and gated cloud sync. No existing save is migrated or reset by this update.

Read docs/PLAYTEST_M36_1.md for the Field Guide, mastery displays and source/packaged Windows checks.

---

# Primalbound World M36

- Keep up to eight separate local profiles with individual campaign saves. M36 wraps the existing schema-330 campaign in a verified profile envelope and imports older progress without changing its source save.
- Recover damaged local progress from the verified backup or one of the ten retained save points. Export a standalone JSON backup, or validate an imported backup into a new profile so an existing profile stays intact.
- Keep playing offline without an account. Cloud sync stays gated because the configured account service does not yet advertise M36 World-save support; local saves remain on this device.
- Open and manage local profiles without replacing another profile. Earlier schema-330 progress can be imported as a separate local profile, and JSON backups can be exported or imported safely.
- M36 adds no campaign gameplay schema. Existing schema-330 progress, M35 settings, the optional updater and all earlier World content remain available.

Read docs/PLAYTEST_M36.md for profile separation, migration, local recovery, cloud availability and source/packaged Windows checks.

---

# Primalbound World M35

- Set Low, Balanced or High graphics, choose display size and window mode, and set a frame cap. Shadow, effect and model quality can be tuned separately for slower or faster Windows PCs.
- Adjust HUD and text size, sound cue captions, camera shake, damage flash and screen effect intensity. M35 settings live in their own local preferences file and do not modify campaign saves.
- Open the Explorer Journal to reach Creatures, Regions, Guardians, Fossils, Expeditions, Lineages, Research and Trophies. New optional returns and rewards produce a quiet review notice; nothing is claimed automatically.
- Load imported raptor and tyrannosaur models in the background while procedural fallbacks remain visible. Build larger management screens and creature previews only when opened; generate region layouts only for visited maps.
- Reuse common magic and ranged projectiles and floating combat text through bounded pools; Low effects reduces nonessential projectile visuals.
- Play Current Version now opens the current milestone scene. M35 keeps campaign progress at schema 330 and retains M34 audio, M33 models and fossil collections, and all earlier World content.

Read docs/PLAYTEST_M35.md for display settings, the Journal, performance controls, separate preference reload and packaged Windows verification.

---

# Primalbound World M34

- Keep the original Sanctuary, exploration and combat music, now layered with eight generated ambience loops for settlements and biome families: forest, wetland, coast, volcanic, ice/crystal, ruins/bones and rift.
- Adjust Master, Music, Ambience, Effects and Interface volume and mute independently. Existing M24 music and SFX preferences migrate automatically; audio settings stay separate from campaign progress.
- Hear original offline cues for Workshop completions, egg hatches, expedition returns, Prime awakenings, Guardian telegraphs, special attacks and mutant phases. Visual Guardian warnings remain available when sound is muted.
- M34 adds no campaign save schema. Existing schema-330 progress, species models, palaeontology collection, and all inherited world content remain intact.

Read docs/PLAYTEST_M34.md for ambience mapping, event cues, preference migration and source/packaged Windows checks.

---

# Primalbound World M33

- See species-specific 3D models for the Field Guide roster, six hybrids and six Mutant Guardians. Deinosuchus keeps a crocodilian silhouette and Triceratops keeps its ceratopsian frill and horns; stable species IDs still drive every saved creature.
- Excavate named fossil sites to add deterministic, species-linked specimens to the permanent collection. Build the physical Mosswatch Fossil Archive, then study two duplicate specimens to add a palaeontology record while keeping one specimen for display.
- Open the Palaeontology Index anywhere to review collection progress, research and trophy milestones. The Archive displays collected creature models and trophies; research actions require the physical Archive and do not spend Bones or add combat power.
- Inspect 3D creature models from the Field Guide atlas and Sanctuary roster. Visual profiles include preferred model, fallback family, scale, collision and mount-anchor data; unavailable optional models use their registered fallback while saves keep species IDs.
- M33 stores collection records in schema 330 at `user://m33_progress.json`. It safely imports verified M32 progress without changing the source save and keeps palaeontology progress when starting a new campaign.
- M32 regional events and Expedition Operations, M31 explorer identity and controls, M30 facilities and shared stockpile, and all earlier content remain available. The verified launcher and self-updater remain in place.

Read docs/PLAYTEST_M33.md for model coverage, fossil collection, Archive research, trophies, migration and packaged Windows checks.

---

# Primalbound World M32

- Discover optional, biome- and tier-shaped regional events across visited maps. Rare herd sightings connect stable species IDs and track evidence to the Living Bestiary; event rewards are deterministic, claims are atomic and permanent, and events never expire or rotate with the calendar.
- The Lodge and Sanctuary now explain the first Bones route and reserve-crew setup: make one starter a reserve at the Companion Armoury, then collect 40 Bones from Fernwood Foraging after 15 minutes.
- Dispatch active-play Expedition Operations at Mosswatch’s physical Expedition Board. Choose a visited map, objective, saved companion pack and reviewed supplies; operation seeds, costs and base/deep rewards are saved at dispatch.
- Travel to the marked field objectives, resolve local encounters and choose to extract after three steps or continue for two more. Retreat gives no reward, while the optional five-step Trailblazer route awards a permanent clear/depth record and no currency.
- Open the Field Events & Readiness index from the Journal or pause menu anywhere. It quietly counts event opportunities, Lodge returns, ready eggs, completed Workbench orders, claimable Field Contracts and Journey rewards.
- M32 stores progress in schema 320 at `user://m32_progress.json`. It imports valid M31 progress without changing the source save; event claims, active operation snapshots and challenge records persist through reloads and a new campaign.
- M31 explorer identity, owned-item class loadouts, remappable controls, companion roster, M30 facilities and shared stockpile, and the existing verified launcher/self-updater remain available.

Read docs/PLAYTEST_M32.md for events, Lodge dispatch, field operations, challenge records, readiness indexing, migration and packaged Windows checks.

---

# Primalbound World M31

- Edit a saved explorer profile with visible body, head, hair and color choices.
- Save Melee, Ranged and Magic equipment-ID presets. Applying a preset uses only equipment already owned; missing pieces stay missing and stale reviews are rejected.
- Remap movement, interaction, equipment, journal, companion commands and shield guard. Escape remains the pause key, duplicate bindings are refused, settings reload correctly, and the Squad screen uses the mapped Assist/Passive control.
- Search the Sanctuary companion roster by name or species and filter Active, Reserve and Away/Ready records. Review growth, health and equipment, with missing-member warnings for saved packs.
- Stop soundtrack playback before a saved quit or window close; release music streams during shutdown.
- M31 stores new profile and class-preset data in schema 310 at `user://m31_progress.json`. It safely migrates M30.1 progress, leaves that source save unchanged, and keeps the verified launcher and self-updater.

Read docs/PLAYTEST_M31.md for profile, loadout, key-remapping, roster, migration and packaged Windows checks.

---

# Primalbound World M30.1

- Research local plants at the Herbalist Hut to unlock Refined and Prime Tonics. Craft batches of 1, 5 or 10; advanced tonics restore more explorer and companion health, but cannot revive a downed companion.
- Upgrade the Fossil Archive, Genetics Wing, Nursery, Lodge, Herbalist and Training Yard to reveal new physical details: researched fossils and plants, specimen racks, incubator spaces, Lodge trophies, practice dummies and the Prime dais.
- M30.1 stores its new research and tonic stock in schema 301 at `user://m30_1_progress.json`. It imports a valid M30 save into the new file and leaves the M30 save untouched; M30 and earlier progression remains available.

Read docs/PLAYTEST_M30_1.md for plant research, tonic recipes, facility displays, migration and packaged Windows checks.

---

# Primalbound World M30

- Upgrade six global Mosswatch facilities at their physical stations: Expedition Lodge, Nursery Shelter, Training Yard, Fossil Archive, Herbalist Hut and Genetics Research Wing. Facility levels and costs use existing Expedition Coins and materials; no construction currency is added.
- The Lodge facility guide now shows the quick Bones routes: Fernwood Foraging (40 Bones / 15 minutes) and Fossil Recovery (120 Bones / 30 minutes), plus their frontier gates and collection point.
- Nursery Level II and III add third and fourth incubator spaces. Nursery levels speed up only newly created eggs; saved hatch times do not change after an upgrade.
- Research recovered Ancient Fragments at the Fossil Archive for up to +15% Fossil Excavation yield. Craft 1, 5 or 10 Herbal Tonics at a time from River Reed and Mosswood Fibre; tonics heal the explorer and living active companions but cannot revive a downed companion.
- Run a paid Training Yard Growth Drill for the current active party. Practice sessions and Prime awakening remain available; facility levels change future actions only.
- Existing Lodge route durations and mission slot thresholds remain unchanged. Mission rewards, crew and finish times stay frozen after dispatch.
- M30 uses schema 300 in `user://m30_progress.json`, imports validated M29 progress into its own save and leaves the source file unchanged. Starting a new expedition preserves M29 Journey records and M30 facility progress.

Read docs/PLAYTEST_M30.md for facility upgrades, incubation, research, tonics, drills, migration and packaged Windows checks.

---

# Primalbound World M29

- Take on six timestamped weekly Field Contracts across Campaign, Gathering, Crafting, Sanctuary, Exploration and Mutant Hunts. Claim one reward or Claim All at the physical Mosswatch board; rewards use the existing World economy and commit atomically.
- Protected week tracking prevents a backwards system clock from reopening or erasing a completed week. Older offline Workshop work does not count toward the new week simply because the game was opened.
- Follow permanent Journey milestones, claim earned rewards and pin one goal to the Field Guide. The Journey Journal is available anywhere; weekly rewards remain a Mosswatch board activity.
- M29 uses schema 290 in `user://m29_progress.json`, imports a validated M28 save without changing it, and keeps weekly event records, reward claims and Journey progress through a fresh expedition.

Read docs/PLAYTEST_M29.md for weekly contracts, clock protection, Journey rewards, save migration and packaged Windows checks.

---

# Primalbound World M28

- Build the existing Foraging, Woodcraft, Quarrying, Crafting and Combat skills to level 50, and develop Fossil Excavation. Personal field and crafting mastery advances at 50 / 250 / 1,000 successful actions; workers do not count toward mastery.
- Practised, Skilled and Master ranks improve gathering yield by 10% / 20% / 30% and Workshop output by 5% / 10% / 15%. Fractional carry preserves small bonuses until they produce an extra item.
- Explore physical, skill-gated Fossil Quarries, Amber Bonebeds, Titan Graveyards, advanced reedbeds, Deep Ash Ore Seams and relic excavation sites. Use the matching field tools without durability chores.
- Homestead workers produce while away for up to eight hours per offline period, subject to the linked shared stockpile capacity.
- Pause-menu screens now replace the pause panel and return to it when closed. Mosswatch’s Growth & Prime Focus now sits inside the service area.
- Species with distinct body plans use matching models: Deinosuchus has a crocodilian silhouette, Triceratops and Diabloceratops are horned ceratopsians, Stegosaurus has back plates and a spiked tail, Pteranodon has wings, and Deinocheirus has long arms. Prime status keeps the creature’s species model.
- M28 stores progress in schema 280 at user://m28_progress.json. It imports valid M27-or-earlier progress into its own save and leaves the source save intact.

Read docs/PLAYTEST_M28.md for mastery, gated sites, offline production, menus, models, migration and packaged Windows checks.

---

# Primalbound World M27

- Visit the physical Training Grounds in Mosswatch to run a Practice Session or an Assessment sample against campaign encounters you have reached, unlocked Guardians, and discovered Mutant Guardians.
- Trials use the current combat rules, party and equipment in a disposable sandbox. Bones, Coins, materials, ammunition, Aether, gear, campaign progress, first clears, DNA, set rewards and real companion health are restored when the trial ends.
- Press Escape during a live trial to open the general menu, pause, and stop the session safely.
- Escape opens the regular pause menu, including during training. The distinct Quick Gear Guide explains campaign-tier companion gear, the Mosswatch Armoury, Auto-Equip Best and Mutant Guardian set rewards; opening the physical Growth & Prime Focus replaces the guide window.
- The pause menu separates Music & Sound Settings from the SFX mute shortcut.
- Companion Armoury recipes are grouped behind a T1–T10 tier selector; locked tiers are marked and show the campaign clear needed to unlock them.
- Mosswatch’s service buildings are spread out with distinct Armoury, Growth Focus, Lodge and Training Grounds landmarks, joined by clear paths.
- Workshop crafting can queue 1, 5, or a queue-filling batch where the Workbench level allows it: Level 1 offers up to 3 orders, Level 2 up to 6, and Level 3 up to 10. Orders reserve materials together and use the queue’s existing capacity.
- Review each session’s result, time, explorer and companion damage, healing, downs, abilities and simulated ammunition/Aether use. Assessment results are samples for comparing builds, not win odds or guaranteed outcomes; reports remain session-only.
- M27 continues the schema-260 `user://m26_progress.json` save. It creates no M27 save and does not write practice results into campaign progress.

Read docs/PLAYTEST_M27.md for target-unlock, sandbox, report and save-isolation checks.

---

# Primalbound World M26

- Grow each Sanctuary companion through twelve catalogued milestones. Earn individual growth training from active-party combat, Guardian wins, Mutant wins and returned Lodge missions; derived attack and health bonuses do not rewrite base stats or lineage.
- Review Bones growth orders at the physical Growth & Prime Focus in Mosswatch. Each percent costs the current growth value × 110 Bones. Single-creature +1%/+10% orders and atomic Upgrade All reviews reject stale quotes and avoid partial spending.
- Awaken an eligible creature at 75% growth for 10 Prime Essence. Prime is recorded per creature and adds +15% attack/+20% health; genes, mutations and lineage stay intact.
- Body visuals scale within safe size classes while collision dimensions remain unchanged. Juvenile, adolescent, adult, mature/Prime-capable and fully grown status is shown in the Sanctuary review.
- M26 uses its own schema-260 save at `user://m26_progress.json`, imports M25 progress without modifying the M25 source save, and stores training XP per owned creature. The existing optional verified updater and separate save directory remain in use.

Read docs/PLAYTEST_M26.md for growth, Bones review, Prime awakening, migration and updater checks.

---

# Primalbound World M25

- Challenge six data-driven Mutant Guardians from separate physical lairs beside their home-region landmarks. The ordinary landmark survey remains available; each lair has its own frontier and earned-tier gate.
- Learn each Guardian’s readable special attacks: the Tyrant’s twin cones, the Chimera’s veil and pounce, Abyss pools, Ironjaw’s armour cycle and slam, Void rifts and rapid strikes, and Frosthowl’s fracture and frost zones. Arena warnings and hazard markers appear at their correct positions.
- Earn the corresponding hybrid DNA once per Guardian across all tiers, plus one Prime Essence on that first clear. Replay victories grant no DNA or Prime Essence; resets and duplicate victory claims grant nothing.
- Win tier-scaled Bones, Mutation Shards and Ancient Fragments, with exactly one guaranteed Fang, Carapace or Talisman set piece per victory. Set pieces use standard companion gear slots and require storage space before a hunt.
- Collect Twinfang, Ironhide, Venomheart and Lifebloom pieces. Their item premiums, mixed-tier two-piece stats and three-piece combat effects apply through the existing companion equipment and party systems.
- Find mutant sightings, victories, recovered DNA and set sources in the existing Field Guide; DNA continues into the existing Genetics Lab and hybrid forge.
- M25 uses a separate schema-250 save and imports M24 or earlier progress without changing source saves. The launcher keeps updates optional and verified; saves and audio preferences remain outside installed files.

Read docs/PLAYTEST_M25.md for lair, combat, reward, set, Field Guide, migration and updater checks.

---

# Primalbound World M24

- Research six Web-parity hybrid blueprints at the physical Genetics Lab beside Mosswatch Sanctuary. Each preview shows its Guardian source, campaign unlock, role, base profile, ability and exact DNA, Mutation Shard and Bones costs.
- Forge a hybrid into a normal owned companion record at 25% growth, with full health and standard companion gear support. Hybrids cannot enter ordinary Nursery breeding, and each species can be owned once.
- M24 progress uses a separate schema-240 save. Import M23 or earlier progress without changing its source. Migrated profiles start with zero mutant DNA; each forge stays locked until its matching Mutant Guardian DNA is recovered in M25.
- Use the six hybrid abilities in combat: Twin Fang Barrage, Predator Veil, Venom Tide, Iron Carapace, Rift Frenzy and Shattering Howl. Their cooldowns, damage and status effects use visible gameplay feedback.
- Hear original Sanctuary, exploration and combat music with smooth context crossfades. Set independent music and sound-effects volumes or mute either channel; preferences persist across restarts and verified updates.
- The verified launcher keeps updates optional, verifies downloads before staging them and keeps M24 saves and audio preferences outside the installed game files.

Read docs/PLAYTEST_M24.md for Genetics Lab, hybrid, migration and music checks.

---

# Primalbound World M23.1

- M23.1 simplifies the Nursery shelter's stone props for reliable packaged Windows rendering and shutdown.
- Visit the new physical Nursery beside Mosswatch Sanctuary to review compatible breeding pairs, reserve UUID child identities, breed eggs, hatch ready eggs and build its three gated facility levels.
- Breeding requires two same-diet creatures at 25% growth, 1,400 Bones and 3 River Reed. Each parent rests for six hours; the Nursery holds up to two eggs and 20 bred companions.
- Egg species, two inherited genes, a possible mutation and the hatch timestamp are frozen when breeding is confirmed. Nursery levels unlock at campaign stages 51 / 151 / 351 and Foraging 5 / 15 / 30; upgrades speed new eggs only and never retime eggs already incubating.
- Open the Journal anywhere to check Nursery level, egg timers and lineage. Parent, child, sibling and grandparent pairs are blocked by stable creature IDs, even after a creature is renamed.
- M23 progress uses a separate schema-230 save. Import M22 or earlier progress without changing its source save. The M22 party, tier-cleared gear and stamina encounter repeats remain available.

Read docs/PLAYTEST_M23.md for Nursery, breeding, lineage and migration checks.

---

# Primalbound World M22

- Form a party of up to three companions, arrange them in five named presets, and keep Ember, Cinder and Tide as individual records with their own growth, health and gear.
- Companions can be downed in combat. They recover at the Sanctuary or a Resting Fire, with a 60-second recovery period.
- Craft 30 Fang, Carapace and Talisman gear pieces across ten tiers. A gear tier unlocks after its campaign tier is cleared. Gear stays with its owner, and Auto-Equip only uses unclaimed items.
- At a route marker, replay the latest cleared stage on that route ×2, ×5 or ×10. Each repeat spends one stamina, stamina restores by one every five minutes up to 100, and World replay coin rewards still apply.
- M22 progress is stored in its own schema-220 save. Import M21 or schema-202 progress into M22 while preserving the source save.
- The verified launcher and M21 offline homestead production remain available.

Read docs/PLAYTEST_M22.md for party, gear, encounter sweep and save migration checks.

# Primalbound World M20.3 — Launcher & Auto-Updater

- Add PrimalboundLauncher.exe as the normal Windows entry point. Extract once, run the launcher, and future verified Stable builds can update without manually downloading/replacing ZIPs.
- Check a stable public update.json automatically at startup. New verified builds are offered through UPDATE & PLAY rather than being forced; PLAY CURRENT VERSION remains available. If GitHub is unavailable, the installed build remains untouched and offline play still works.
- When the player chooses UPDATE & PLAY, download the verified Windows build into the separate Primalbound user-data updater folder, show progress, and verify expected file size, SHA-256 and exact package contents before installation.
- Stage updates completely before touching the live install. A post-exit Windows helper waits for Primalbound to close, backs up the current application files, installs the staged build, verifies BUILD_COMMIT.txt, and starts the newly updated game.
- Roll back to the previous working application files automatically if installation fails. Files that did not exist in the previous build are removed during rollback.
- Keep gameplay saves outside the installation in the existing PrimalboundWorldPrototype user-data folder. The updater never replaces save files, and M20.3 keeps M20.2 gameplay schema 202.
- Treat a newer milestone or same-version verified hotfix commit as an update, while refusing downgrades and update manifests/URLs that fail strict validation.
- Preserve M20.2 resources, gathering fixes, Magic/Ranged HUD, companion polish and the complete earlier World stack under the inherited regression suite.

Read docs/PLAYTEST_M20_3.md for launcher, offline, update and rollback verification.

---

# Primalbound World M20.2

- Find River Reed beside real water edges and Ash Ore in mineral-rich biomes, replacing the two generic deposits previously placed on every map.
- Explore additional deterministic biome gathering sites and physical Reed Beds, Ash Veins, Old Growth Groves, Ancient Quarries and Fossil Beds. Hotspots contain several harvestable nodes; fossil sites use existing materials, with full excavation reserved for a later milestone.
- Recognise reeds by tall stalks, ore by dark mineral-bearing rocks, and relics and fossil sites by distinct models. Gathering prompts name the material and gathering skill.
- Gathered nodes now disappear cleanly instead of shrinking/popping during regrowth. Their interaction collision and floating label are disabled while depleted, and they stay depleted through travel/reload. Mosswood, Mosswood Fibre and Flint regrow after 30 seconds; River Reed and Ash Ore after 60 seconds; Ancient Fragment after 180 seconds.
- Resource labels only appear when the explorer is within 9 metres (or actively gathering), preventing distant billboard labels from jittering across the screen while the camera moves.
- Record gathered materials and discovered hotspots for the current map in the existing Explorer Field Guide (J).
- Resources now belong to the active zone and disappear with it when travelling, preventing leftover nodes and interaction targets from earlier maps.
- Import M20.1 progress from the pause menu into a separate M20.2 checkpoint (schema 202). The original M20.1 save stays untouched; companion preferences, crafting and map-local settlement stocks carry forward.
- Magic still uses Aether and Ward. No Rune Pouch, consumable spell runes or unused new materials are added.

Human playtest remains required for subjective resource readability, hotspot appearance, density and the outstanding M20.1 compact HUD check.

# Primalbound World M20.1 — Field Clarity

M20.1 is a focused quality-of-life pass on verified M20 Living Bestiary.

- Companion summon placement now samples safer positions behind/alongside the explorer instead of using one fixed offset.
- Exploration following is wider and interaction-aware so the active dinosaur is less likely to crowd Workbenches, resources and other interactables; combat still tightens the follow behaviour.
- Summoned/dismissed preference now persists in a separate schema-201 M20.1 checkpoint; M20 saves remain untouched and can be imported explicitly.
- Magic combat HUD now identifies Aether, Ward and all four equipped spells with live ready/cooldown/low-Aether state.
- Spellbook entries now explain the actual runtime effect, Aether cost, cooldown, school and range/radius/ward/heal/movement values for all 50 spells, including current regional modifiers.
- Ranged combat HUD now identifies the equipped weapon and its exact matching ammunition family/count, with Low and No Ammo states.
- Companion skill feedback now exposes the actual ability description and readiness reason while preserving Pack Rally, Breaker Bite and Hamstring behaviour.
- M20 Living Bestiary, M19 Field Guide, M18 Workshop and the complete earlier World stack remain inherited and regression-tested.

Read docs/PLAYTEST_M20_1.md for save migration, companion, Magic and Ranged verification rules.

---

# Primalbound World M20 — Living Bestiary

M20 turns M19's Field Guide into live field research.

- Two roaming stable-ID research creatures on every outdoor expedition map.
- Automatic Sighted research at roughly 16 metres.
- Attacking records Fought; defeating records Defeated.
- Field specimen defeats never advance campaign stages or duplicate campaign rewards.
- M19 tracks/nests, stable Web IDs, Field Guide Journal, Workshops, Magic, Ranged, Melee and companion summon/dismiss are retained.
- Separate M20 checkpoint with explicit safe M19 import.

Read docs/PLAYTEST_M20.md for encounter and migration rules.

---

# Primalbound World M19 — Explorer Field Guide

M19 builds on M18 Workshop Orders and turns the existing Expedition Journal into a persistent creature-research system.

- 21 stable species IDs mirrored from the existing Web registry.
- MISSING / SIGHTED / STUDIED / FOUGHT / DEFEATED / RECRUITED / HATCHED / MASTERED research progression.
- Physical tracks and nests on every outdoor expedition map.
- J opens the travel-accessible Field Guide tab; full species entries open from the Journal.
- Diet, role, social style, original World ability reference, normal/hybrid flag and research evidence.
- Owned/discovered/missing state plus best companion level and growth.
- Honest World-only/unmapped companion section instead of inventing conflicting Web IDs.
- Separate M19 saves with safe M18 import.
- M18 G summon/dismiss companion QoL remains intact.

Read docs/PLAYTEST_M19.md for Field Guide rules, shared-ID behavior and migration details.

---

# Primalbound World M18 — Workshop Orders

M18 builds on verified M17 Aetherbound and turns player crafting into physical, timed settlement production.

- Physical Workbench/work-order board at every town Outfitter.
- Immediate material reservation when a job is accepted.
- Active and waiting jobs with visible progress.
- Safe completed-item collection tray.
- Three Workbench levels increasing queue capacity, speed and concurrent jobs.
- Melee, Ranged, ammunition, Magic and Field Dressing recipes share one queue.
- Map-local Workshop progression across all 200 homesteads; active-play only, no offline crafting.
- Separate M18 saves with safe M17 import.
- G summons/dismisses the active companion; dismissed companions are non-colliding and summoned companions trail farther behind/right.
- M19 Explorer Field Guide / Creature Codex is queued next.

Read docs/PLAYTEST_M18.md for exact Workshop rules and migration details.

---

# Primalbound World M17 — Aetherbound

M17 continues verified M16 commit `336687832bb20533169d52aa534f2d6ea30b04a6` on `ai/primalbound-world-m17`.

- Full Magic combat class with Aether, Magic XP, four-slot Spellbook and spell mastery.
- 120 original ten-tier caster items and 50 original spells across six schools.
- Projectile, AoE/control, ward, healing and movement spell paths.
- Regional school resistances/weaknesses and telegraphing Aether Raiders.
- Per-homestead Arcanist workshops producing Aetherglass, Ember Resin, Storm Core and Rift Dust.
- Separate M17 saves with explicit safe M16 import; Melee, Ranged and every older system are retained.
- M18 Workshop/Crafting Queue and M19 Explorer Field Guide/Creature Codex are the next queued milestones.

Read [the M17 playtest guide](docs/PLAYTEST_M17.md) for controls, migration and system details.

Use Godot 4.7.2 stable. Run `python scripts/verify_m17.py --godot <Godot console executable>` for source verification. After source verification, `python scripts/package_m17.py --godot <Godot console executable> --templates <templates directory>` exports Windows. Run `python scripts/verify_m17.py --packaged --godot <build/PrimalboundWorld.exe>` and then `python scripts/package_m17.py --finalize` for final release archives.

---

# Primalbound World M16 — Farshot Frontier

M16 continues verified M15 commit `8362c60d1b3bb22742a0d9155a9fef53cf9ab692` on `ai/primalbound-world-m16`.

- Seven original ranged families, 70 weapons, matching ammunition, projectile collision and targeting.
- Ranged XP, class-aware equipment UI, visible ranged gear and quivers.
- Telegraphing ranged raiders alongside the retained settlement defence system.
- Separate M16 saves, strict M15 import, backup recovery, and retained 200-map progression.

Read [the M16 playtest guide](docs/PLAYTEST_M16.md) for controls, migration and limits.

Use Godot 4.7.2 stable. Run `python scripts/verify_m16.py --godot <Godot console executable>` for all source suites. After committing, run `python scripts/package_m16.py --godot <Godot console executable>` (Windows may use `--templates <extracted templates directory>`). Run the same verifier with `--packaged --godot <build/PrimalboundWorld.exe>`, then `python scripts/package_m16.py --finalize` to package source, Windows and verification archives. Test profiles live under ignored `build/` directories. Build artifacts live in `build/`.

---

## M15 Strongholds & Style

Current desktop milestone adds map-local walls/watchtowers/repair crews plus ten-tier melee weapons and armour. See docs/PLAYTEST_M15.md.

# Primalbound World â€” M14 / Siege & Supply

Standalone Godot 4.7.2 desktop RPG prototype. The browser Primalbound game is separate and unchanged.

M14 retains all 200 independent M12/M13 homesteads, caravans, specialists, reputation and regional
settlement identity. It adds paid map-local stockpile expansion, crafting that draws from village
stock before your pack, assignable guards, and physical settlement raids with bounded material risk.

Core controls remain: WASD camera-relative movement, click-to-move, F companion/mount interaction,
V stance, Q companion skill, X recall, E equipment, B homestead, J journal, L loot and Tab atlas.

M14 uses `user://m14_progress.json`. Esc > Import M13 progress safely copies the complete M13
network while leaving the original M13 file untouched.

See `docs/PLAYTEST_M14.md` for exact rules, raid behavior, storage prices and verification scope.

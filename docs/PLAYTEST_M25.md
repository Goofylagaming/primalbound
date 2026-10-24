# Primalbound World M25 playtest

## Migration and save isolation

- Launch M25 with a valid M24 save. Confirm `m25_progress.json` is created separately and carries M24 progress without changing `m24_progress.json` or its backup.
- Confirm M24 DNA and first-clear history are not invented during migration. A Guardian’s DNA and Prime Essence are awarded once, only after its victory is finalized.
- Confirm corrupt M25 data and backup block automatic overwrite and keep earlier saves unchanged.
- Complete a first clear, close the game, and reopen it. Confirm the Guardian ledger, DNA claim, wallet, victory count, set piece UID and existing creature records load.
- Move the system clock backwards. Confirm mission and homestead timers retain the effective-clock floor.

## Physical lairs and Guardian fights

- Visit each home region and confirm its lair is physically separate from the existing Special landmark interaction. Surveying the landmark still works normally.
- Confirm each lair shows its own frontier requirement, current tier, threat scalar, mechanic, research and first-clear details. Locked tiers, unearned tiers and full gear storage cannot start hunts.
- Confirm the six special attacks show warning markers with time to react: twin cones, veil/pounce, visible Abyss pools, Ironjaw armour/exposure and slam, Void rift strikes, and the Frosthowl ring and frost zones.
- Confirm Ironjaw’s armour reduces incoming damage by 70%, then exposes it; late phases use the frozen shorter cycle. Confirm Void’s two attack-speed thresholds and final chained teleports.
- Leave the arena beyond its boundary or disengage for 10 seconds. Confirm the encounter resets without rewards. Player defeat uses the normal recovery flow and pays no hunt reward.
- Confirm defeat commits only once; a reset, stale claim token, or repeated reward event cannot grant currency, DNA or gear.

## Rewards, gear and Field Guide

- Confirm first-clear DNA equals its existing hybrid recipe, is claimed once globally across tiers, and flows into the existing Genetics Lab forge. Replays award no DNA or Prime Essence.
- Confirm each win awards `floor(500 × tier × boss bonus)` Bones, `4 + tier` Mutation Shards, `1 + floor(tier/3)` Ancient Fragments and exactly one tier-matched set piece.
- Confirm set source odds, slot odds and premium stats. Confirm one free gear slot is required before the fight and that a set piece remains a normal UID companion gear record.
- Equip mixed-tier pieces on one companion. Confirm two-piece stats and all four three-piece effects; Lifebloom never revives or overheals and observes its four-second cooldown. Damage-over-time cannot trigger direct-hit effects.
- Confirm mutant sightings, fights, wins, DNA and discovered set sources appear in the existing Field Guide.
- Confirm 120-slot capacity, valid gear round-trips, and M24’s existing forge, party, Nursery, Lodge, storage and combat regressions.

## Launcher and update

- Start from a verified M24 installation. Confirm M25 appears as an optional verified update.
- Install through the launcher’s verified update flow, then confirm it opens the M25 game and offers the public M25 notes.
- Confirm `m25_progress.json`, all earlier milestone saves and `audio_preferences.ini` remain outside installed game files and are unchanged by replacing the build.

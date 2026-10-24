# Primalbound World M24 playtest

## Migration and save isolation

- Launch M24 with a valid M23 save. Confirm a separate `m24_progress.json` is created with all six DNA balances at zero and an empty first-clear ledger.
- Compare the M23 save before and after import. Its file and backup must remain unchanged.
- Confirm M22 or earlier progress can still pass through the M23 migration path into M24.
- Confirm a corrupt M24 save and backup block automatic overwrite and keep earlier saves untouched.
- Forge a hybrid in a synthetic test profile, close the game, and reopen it. Confirm the same creature ID, species ownership, wallet spend and DNA balance load.

## Genetics Lab

- Visit the physical Genetics Lab beside Mosswatch Sanctuary at Tier 1 / region 0. Confirm the panel opens there and forge remains unavailable elsewhere and during combat.
- Review all six blueprints. Confirm Guardian source, role, stage gate, base stats, active ability and exact DNA / Mutation Shards / Bones costs.
- With zero DNA, confirm every forge remains locked and says to recover DNA from the corresponding Mutant Guardian.
- Use synthetic test DNA and currency to confirm stage gates and stale confirmation tokens reject without changing inventory or allocating a creature.
- Forge a test hybrid. Confirm it starts at 25% growth, full health, no parents, generation 0, standard gear support and no ordinary Nursery breeding eligibility.
- Confirm a second copy of the same hybrid species is rejected.

## Hybrid abilities

- Exercise Twin Fang Barrage and confirm its two 0.75× strikes land 0.25 seconds apart.
- Exercise Predator Veil and Rift Frenzy in a clear arena. Confirm safe repositioning, visible feedback, the next-hit bonus window and three separate 0.55× strikes.
- Exercise Venom Tide. Confirm a visible 4 metre field ticks 8% Attack per second for 5 seconds and slows enemies by 25% without stacking.
- Exercise Iron Carapace. Confirm its visible shield and 50% enemy-attack damage reduction last 5 seconds.
- Exercise Shattering Howl. Confirm enemies within 6 metres deal 20% less damage and move 30% slower for 6 seconds.
- Confirm downed, dismissed, passive, out-of-range and cooling-down hybrids cannot activate; cooldowns continue on simulation time.

## Music and sound effects

- Start in Mosswatch and confirm the Sanctuary theme. Travel to an outdoor region and begin/finish combat; confirm smooth transitions among Sanctuary, exploration and combat music.
- Move between ordinary maps while the context stays the same. Confirm the current track does not restart.
- Change music and sound-effects volume separately. Mute and unmute each channel, restart the app, and confirm both settings persist.
- Confirm the game remains playable when either audio channel is muted and combat warnings remain visible.

## Updater

- Start the launcher from a verified M23.1 installation. Confirm M24 appears as an optional verified update.
- Install through UPDATE & PLAY. Confirm the staged download verifies before installation, then relaunches M24.
- Confirm the `m24_progress.json` save and `audio_preferences.ini` are unchanged after the update.

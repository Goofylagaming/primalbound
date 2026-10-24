# Primalbound World M27 playtest

## Training Grounds access and targets

- Load the M26 save and visit Tier 1, region 0 in Mosswatch. Find the physical Training Grounds beside the existing Outpost services.
- Open the board from the Grounds. Confirm it cannot open from elsewhere, during combat, in another region/tier or while inside a dungeon.
- Check that only reached campaign encounters and Guardians appear. A Final Guardian must have been reached. Mutant Guardians appear only after their Field Guide discovery or fight.
- Try a current active party and each valid saved party preset. A missing, duplicate, away or downed member must be rejected with no cost.

## Practice and assessment sandbox

- Start Practice against a reached regular encounter. Confirm the live enemy uses its real combat behavior and the party can fight normally.
- Stop the trial from the pause menu. Repeat with an Assessment sample, then clear one target if practical.
- Compare the report with what happened: result, elapsed time, explorer and companion damage dealt/received, healing, downs and ability use.
- Check simulated ammunition and Aether consumption when those resources apply. Assessment results describe a sample run and never claim a guaranteed win probability.
- Before and after each trial, compare Bones, Coins, materials, equipment, ammunition, Aether, campaign frontier, first-clear records, Mutant DNA, set drops and the real party’s health. They must remain unchanged.
- Confirm defeated and rescued companions return to their real pre-trial state. Repeat a trial and verify it awards no campaign loot or growth XP.
- Use the Training Grounds pause-menu shortcut during a trial to stop safely. Confirm regular combat resumes normally after the report is closed.
- During a live trial panel, press Escape once. Confirm the regular pause menu opens and pauses the session; press Escape again to return to combat.
- Open the pause menu’s Quick Gear Guide and confirm it explains tier-cleared companion recipes and Mutant Guardian set-piece sources. Open the physical Growth & Prime Focus and confirm it replaces the guide in the same window.
- Open Music & Sound Settings. Confirm music and sound effects have separate volume/mute controls and the music changes context between Mosswatch, exploration and combat.
- Open the Sanctuary’s Companion Armoury. Confirm the T1–T10 selector groups recipes by tier, marks locked tiers and explains the required campaign clear.
- Walk the Mosswatch service paths. Confirm the Lodge, Armoury, Growth Focus and Training Grounds are visually distinct, spaced apart and not blocked by generated scenery.
- At the Workshop, confirm Level 1 offers 1 and 3 work-order batches, Level 2 offers 1, 5 and 6, and Level 3 offers 1, 5 and 10. Fill part of the queue and confirm choices larger than the remaining capacity are disabled.
- Queue a batch with enough materials and confirm it creates one order per item and reserves the full recipe cost. Repeat without enough materials or queue space and confirm no materials or partial orders are consumed.

## Save isolation and inherited behavior

- Confirm practice and assessment reports disappear after restarting the game.
- Confirm M27 continues the schema-260 `user://m26_progress.json` save without replacing an M25 source save, and creates no persistent M27 progress file.
- Run the launcher, updater, and the inherited M20.3–M26 regression suites. M27 keeps the verified updater and existing separate user-data directory.

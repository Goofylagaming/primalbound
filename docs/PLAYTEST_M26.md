# M26 Growth & Prime playtest

## Launch and Sanctuary focus

- Start a clean M26 profile and confirm the launcher still offers optional verified updates.
- Load the game in Tier 1, region 0. Find the physical Growth & Prime Focus beside Mosswatch's Sanctuary services.
- Confirm the focus cannot be used during combat or while away from the physical point.
- Open the focus and check owned creatures show growth, training XP, growth band, earned milestone bonuses and Prime eligibility.

## Growth orders

- Review +1% and +10% on a creature. Confirm the quote shows the exact next growth and total Bones cost using `current growth × 110` for each step.
- Change the stockpile or creature growth after opening a quote. Confirm the stale quote is rejected and the review must be reopened.
- Confirm insufficient Bones leaves both growth and wallet unchanged.
- Review Upgrade All with several eligible creatures. Confirm the total is shown before spending and all changes commit together or none do.
- Check the twelve milestone names and their cumulative attack/health bonuses at 10, 20, 25, 35, 45, 50, 60, 70, 75, 85, 95 and 100 percent.

## Training and Prime

- Use active-party companions in ordinary combat, a Guardian fight, a Mutant hunt and a returned Lodge mission. Confirm the corresponding companion records gain training XP.
- Confirm training XP advances growth through the shared Growth Catalog curve and resets only when growth reaches 100% or a Bones order changes that creature's growth.
- At 74%, confirm Prime is locked. At 75%, review the Prime cost and confirm awakening spends exactly 10 Prime Essence.
- Confirm Prime changes only that creature's Prime flag, displays the +15% attack/+20% health uplift and preserves genes, mutations, origin and lineage.
- Confirm visuals scale safely through growth; collision dimensions, navigation and mount/camera clearances remain usable.

## Save, migration and inherited play

- On a separate profile, load M25 data into M26. Confirm `user://m26_progress.json` is created at schema 260 and the M25 source file remains byte-for-byte unchanged.
- Restart the game and confirm growth, training XP and Prime state reload correctly from the M26 save.
- Reject malformed or inconsistent M26 save data without replacing the valid save or backup.
- Recheck Lodge timers, creature party and gear, Nursery eggs and lineage, Genetics Lab and hybrid abilities, Mutant Guardians and set gear, combat, campaign routes, updater and save import flows.

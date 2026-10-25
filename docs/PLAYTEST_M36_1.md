# M36.1 Field Guide and Lodge mastery playtest

## Release contract

- Start from verified M36 commit `f0598e0c1db2024d9e991a1800ba508da777cd26`.
- M36.1 adds no campaign schema change. Existing schema-330 data stays inside the M36 local-profile envelope; profiles, recovery history, offline play and gated cloud sync remain unchanged.
- The Field Guide reads companion growth, milestone, Prime and training XP directly from the active campaign records.
- Lodge trophies reflect mastery ranks earned at 5, 15 and 30 route completions. A successful collection refreshes the physical display immediately.
- Source and packaged Windows verification include the M36.1 checks and all inherited M36 and earlier World suites.

## Field Guide

1. Open the Explorer Field Guide and confirm each owned companion shows its growth percentage, next milestone, Prime state and current training XP.
2. Open a species page and confirm only owned companions with that stable species ID are listed.
3. Confirm reading the Field Guide does not change campaign progress.

## Lodge trophies

1. Confirm an ordinary route completion does not create a mastery trophy.
2. Complete route runs 5, 15 and 30. Confirm the physical Lodge shows the matching Rank I, II or III crest, up to its facility display capacity.
3. Collect the mission that reaches a rank and confirm the display refreshes without leaving Mosswatch.

## Automated verification

Run `python scripts/verify_m36_1.py --godot <Godot 4.7.2 console executable>` for source verification. After committing, export with `python scripts/package_m36_1.py --godot <Godot console executable> --templates <extracted templates directory>`, run `python scripts/verify_m36_1.py --packaged --godot build/PrimalboundWorld.exe`, then finalize with `python scripts/package_m36_1.py --finalize`.

Test profiles use isolated directories under ignored `build/` paths. Do not use a player profile for verification.

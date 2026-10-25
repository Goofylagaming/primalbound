# Primalbound World M36.4 playtest

M36.4 completes three regional-event families from the retained World design: Rare Nest / Track Chain, Severe Storm and Rare Bestiary Sighting. All ten M32 event families are now reachable across the 2,000-map catalog. Event claims remain deterministic, optional, non-expiring and one-time; rewards use the existing Bones and physical-material economy. This update does not change campaign schema 330.

## Regional events

1. Visit a map and review its field-event marker. Confirm its event identity and exact Bones/material preview are shown before claiming.
2. Search the visited map catalog for each of the ten event IDs. Confirm every family appears at a deterministic map, event names map one-to-one with IDs, and repeated reads of a map return the same definition.
3. Resolve a Rare Nest / Track Chain and a Rare Bestiary Sighting. Confirm each records the correct species evidence in the Living Bestiary.
4. Resolve a Severe Storm. Confirm it uses only existing materials and does not award species research.
5. Reopen a completed event and try its old review token. Confirm a second claim is rejected and Bones, cargo and research do not change.
6. Confirm the first Mosswatch migration event remains unchanged and all M32 event claims remain one-time after importing an existing save.

## Pause menu layout

1. Open the Expedition Paused menu at a short or portrait window size. Confirm the panel stays inside the screen margins.
2. Scroll through the menu and open the final options, including Account & Save Recovery. Confirm no lower buttons extend behind the screen edge.

## Save and regression checks

1. The separate-process fixture claims a new event, writes a schema-320 M32 save, then loads it in another process. Confirm the completion record and Bones survive and the event cannot pay twice.
2. Run `python scripts/verify_m36_4.py --godot <Godot 4.7.2 console executable>` for source verification. After committing, package with `python scripts/package_m36_4.py --godot <Godot console executable> --templates <extracted templates directory>`, run `python scripts/verify_m36_4.py --packaged --godot build/PrimalboundWorld.exe`, then finalize with `python scripts/package_m36_4.py --finalize`.
3. Confirm the M36.4 pause-menu bounds and scroll checks pass, then run all inherited M36.3 and M20–M35 source and packaged Windows suites on the exact M36.4 commit.

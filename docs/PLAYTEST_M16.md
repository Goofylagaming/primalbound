# Primalbound World M16 — Farshot Frontier

Extract the Windows ZIP into a new folder, then run PrimalboundWorld.exe.

## Start playing ranged

Press E and equip the Mossbound Reedrunner from your gear bag. A new expedition starts with 90 matching Flight Shafts, while the original melee equipment stays equipped until you choose to switch. Click an enemy to approach to weapon range, aim and fire automatically. WASD or a ground click cancels the wind-up. Already released shots continue travelling. Targets can dodge, and solid world geometry blocks shots. There is no mounted combat.

At the town Outfitter choose **Ranged weapons & ammunition**. Craft from local village stock first, then your material pack, or buy with coins. Your town bank is never automatically spent. Each released shot consumes one charge, including thrown weapons. The equipped throwing set remains in your gear bag; ammunition is not recovered. Each matching tier/type stack holds up to 999 charges. Bows use Flight Shafts, crossbows use Latch Darts, and each thrown family has its own charges. Higher-tier ammunition does not fit lower-tier weapons.

| Original family | Role | Range | Interval | Hands |
|---|---|---:|---:|---|
| Reedrunner | Shortbow, quick volleys | 11 m | 0.68 s | Two |
| Horizon Arc | Longbow, longer reach | 14 m | 1.12 s | Two |
| Latchcaster | Crossbow, shield compatible | 12 m | 1.04 s | One |
| Cragspanner | Heavy crossbow, slow powerful shots | 13 m | 1.62 s | Two |
| Whisper Shards | Thrown knives, rapid attacks | 8 m | 0.43 s | One |
| Gale Talons | Thrown axes, balanced throws | 9 m | 0.88 s | One |
| Skyspines | Javelins, deliberate heavy throws | 12 m | 1.34 s | One |

Each family has ten tiers using Primalbound's existing material progression. Tier 1 is available immediately; tiers 2–10 unlock after stages 1,000–9,000. Visiting higher-tier maps does not skip campaign gates. Ranged XP grows on successful player projectile hits and adds a bounded damage bonus. Equipment determines your active combat class; existing melee Combat progression remains unchanged. Magic is reserved for a later milestone.

Every third raid attacker is a Cragspanner Raider. It displays an aiming warning for 0.8 seconds and shoots toward your position at the start of that warning. Move aside or take cover. A one-handed ranged weapon can retain a shield; Space uses the existing directional guard rules.

## M15 import and saves

Esc → **Import M15 progress...** asks before replacing M16 progress. It validates M15, copies it into M16, preserves existing equipment and all village, stronghold, caravan, mount and campaign fields, and adds a Reedrunner plus 90 shafts. If the gear bag is full the starter weapon waits in reward mail. If both bag and reward mail are completely full, import preserves every existing item and omits the bonus weapon; craft or buy it after making room. The original M15 file is never written. Import is explicit and can be repeated to restart from M15; it replaces M16 rather than merging it.

M16 saves to `%APPDATA%/PrimalboundWorldPrototype/m16_progress.json`. M15 remains at `m15_progress.json` in the same folder. Saves are validated, written to a temporary file, read back, and backed up before replacement. Corrupt primary saves recover from a valid `.bak`. If both are invalid, automatic saving is blocked until an explicit reset/import; keep the files for recovery. Saving and equipment changes are blocked during combat, raids, transitions and projectile flight.

## Retained controls

WASD / ground click: move. Right drag: camera. Wheel: zoom. E: equipment. Space: shield guard. B: homestead, stock, caravans, specialists, defence and strongholds. Tab: atlas and all 200 maps. F: companion menu / dismount. V: Assist/Passive. Q: companion skill. X: recall. H: heal. J: journal. L: loot. F5/F9: save/load. Esc: pause.

## Verification and limits

The release verification runs the M16 suite and every retained M15 suite on source and again in the packaged Windows executable, including separate-process persistence. Tests use isolated profile directories and never touch player saves. Model and outfitter screenshots are included in verification output.

The visuals are original procedural weapon meshes attached to the existing licensed character rig. Animation uses available rig clips; this milestone does not include bespoke motion capture. Ranged enemy groundwork currently applies to settlement raids. Projectiles target the selected actor; they are blocked by world geometry, but do not implement friendly fire or interception by unrelated actors. This is an unsigned offline prototype, and headless verification is not a graphical-performance benchmark.

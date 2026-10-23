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

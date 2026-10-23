# Primalbound World M20.1 — Field Clarity playtest

M20.1 is a focused polish milestone on top of verified M20 Living Bestiary.

## Save compatibility

- M20.1 uses `user://m20_1_progress.json` with internal schema 201.
- Esc > Import M20 progress copies a valid M20 checkpoint into M20.1.
- The original M20 save and backup are never modified.
- A migrated M20 save starts with the companion dismissed, matching M20's prior reload behaviour.
- After M20.1, the player's explicit summoned/dismissed preference is saved.

## Companion checks

1. Load into Mosswatch with the companion dismissed.
2. Press **G** in a clear area. The companion should appear behind/alongside the explorer, not on top of them or inside a nearby interactable.
3. Walk to the Workbench, Sanctuary, resource nodes and other interaction points. The companion should trail farther back rather than crowd the click target.
4. Enter combat. The companion should tighten toward the target normally.
5. Press **G** outside combat to dismiss. The companion must disappear and become non-colliding.
6. Save while summoned, restart, and verify the companion returns summoned when a safe spawn position exists.
7. Save while dismissed, restart, and verify it stays dismissed.
8. Press **X** while dismissed. Recall should summon safely and switch to Passive as before.

If no safe summon location exists, M20.1 should refuse the summon with a clear message rather than place the dinosaur inside geometry.

## Magic HUD and Spellbook

Equip Magic gear.

- The combat HUD should show Aether, Ward, Magic level and all four equipped spell slots.
- Each slot should show Ready, cooldown, Low Aether or Locked as appropriate.
- Press **M** for the Spellbook.
- Every spell entry should explain its actual effect using runtime data:
  - projectile damage/range,
  - area damage/radius,
  - Ward amount,
  - heal amount,
  - movement range,
  - current Aether cost after mastery,
  - cooldown and school.
- Regional school bonuses/resistances should be identified when the current biome changes the spell multiplier.
- There is intentionally **no Rune count** in M20.1 because the current World Magic system does not have consumable runes.

## Ranged HUD

Equip each Ranged family and verify the HUD identifies the correct ammunition:

- Shortbow / Longbow → Flight Shafts
- Crossbow / Heavy Crossbow → Latch Darts
- Thrown knives → Whisper Charges
- Thrown axes → Talon Charges
- Javelins → Skyspine Charges

The count must decrease once per released shot. At 10 or fewer it should identify Low ammunition; at zero it should say No Ammo.

There is intentionally no magazine/loaded count yet because current Ranged combat consumes one held charge per shot and has no reload/chamber mechanic.

## Companion ability clarity

With a summoned companion:

- Q tooltip/detail uses the actual SquadCatalog ability description.
- The HUD should distinguish Ready, Cooldown, Passive, Dismissed and Select Target states.
- Existing Pack Rally, Breaker Bite and Hamstring behaviour is unchanged.

## Regression expectations

M20 Living Bestiary, M19 Field Guide, M18 Workshop, M17 Magic, M16 Ranged and every earlier verified World feature remain covered by the inherited automated regression suites.

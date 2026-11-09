# W64 — Gear Forge

Open **Armoury → Gear Forge**. Select a mode, choose exact owned items, review the price and result, then confirm. Choosing an item, reviewing and cancelling never spend resources or change equipment. The forge does not start battles or enable automation. Web and World saves remain separate.

## Upgrade levels

Choose any valid item and a target level above its current level, up to level 10. The total cost is exactly the sum of existing single-level costs: for each current level L, 120 × L Bones and 3 × L Stone. Going from level 1 to level 5 costs 1,200 Bones and 30 Stone. No surcharge or discount is added. Locked or saved-build items may be upgraded; their identities and protections remain. The review shows individual item stats and, when worn, the wearer's equipment contribution. Those values are not a predicted win chance.

## Use duplicate

Choose a set piece below level 10, then the exact spare to consume. The spare must be level 1, the same set, tier and equipment slot, unlocked, unequipped and absent from saved equipment builds. Clear the set tier's unlock stage first. The target gains one level at the normal Bones cost, without spending Stone. The spare is permanently removed only after acknowledgement and confirmation. The target UID and obtained date are preserved.

## Reforge set slot

An unused level-one set piece can be converted to another slot in the **same set and tier**. The outcome is chosen, not random. Reforging costs **600 Bones and 15 Stone per tier**: for example, a Tier 2 piece costs 1,200 Bones and 30 Stone. The relevant unlock stage must already be cleared. A Tier 2 piece cannot become Tier 3 or change sets.

The item retains its UID, obtained date and level 1, and occupies the same inventory space. Upgraded gear, standard non-set equipment and Ancient relics cannot be reforged. Locked, worn and saved-build pieces are blocked. This does not add affixes, random rerolls, paid chance rewards or a new save schema.

## Salvage spares

Select exact items, review their individual identities and the combined returns, acknowledge permanent consumption and confirm. Returns use the existing rarity/level salvage values. Quick selection includes only eligible level-one Common gear; selecting upgraded or higher-rarity items must be deliberate. Search and paging do not clear selections; the selected count includes all pages.

Equipped, locked and saved-build items are protected, including in the existing Bulk breakdown and duplicate-upgrade tools. To consume an item referenced by a saved build, replace or remove that saved preset first. Merely selecting or removing a preset never deletes equipment.

## Safety and save compatibility

The new forge rechecks the current state when committing. Missing, upgraded, newly protected or otherwise changed selected items invalidate the old review. Resource earnings do not invalidate a review and are not overwritten, but insufficient funds abort the entire action. No partial upgrades, partial salvage or duplicate rewards occur on a rejected action.

Close current/preparing battles and resolve or cancel prepared Offline Journeys first. Upgrading worn gear is blocked when its wearer belongs to an affected mission, operation, dungeon, Ancient Hunt or Rift assignment. Unrelated reserve work remains intact. Cancel returns without changes; Escape also cancels the focused review. Desktop and narrow mobile controls have the same confirmation rules.

No account API, campaign rewards, boss balance, Web save-version bump or World-save conversion is introduced. Existing presets and item identities remain compatible. These instructions describe the W64 implementation; deployment and test results must be verified from the exact release commit before claiming it is live.

# W61.2 — Buildcraft Comparisons

This batch connects the existing read-only combat-profile engine to the player-facing saved-build review. Release only after its exact commit passes full Web/cloud regression, build-budget/notes verification, and built-game browser acceptance.

## Player guide

Open **Armoury → Saved equipment builds → Manage equipment loadouts**. Select an existing saved build, then **Review gear + battle party**.

The **Combat build comparison** shows Starting Attack and Starting Health for the current battle party and the proposed saved build, plus signed changes. These values use the existing campaign battle constructor rather than an independent power formula. They are not predicted damage or a win chance. Team effects, formation effects and conditional bonuses are described separately; do not add every listed effect to the displayed totals.

The current and saved sides list the actual companion order. Expand **Companions, abilities and set effects** on either side for role, behaviour, ability, position bonus and active set descriptions. The comparison uses current companion stats, not an ongoing Rift or expedition snapshot. The saved build still does not store or switch talents, behaviours, abilities or Auto Journey rules.

Reviewing changes nothing. Use the existing confirmation to apply the combined equipment/party/formation switch, or cancel/Escape to leave it untouched. Gear-only applying remains separate and does not display a party-switch comparison. Missing gear, changed reviews, retired companions, battles and affected assignments retain the W61.1 safety checks.

The comparison engine loads on demand. If loading fails, the page says so without inventing stats, and existing gear-review/cancel controls remain usable. Cancel and reload to retry. No login, cloud write or new save field is needed to view a comparison.

## Implementation and verification

`equipmentBuildComparison` validates and derives the proposed save through the exact pure `applyEquipmentBuild` transition, then runs both profiles through the existing `createBattle` constructor. It never calls a controller or save setter. The component calculates against its current props after the dynamic module loads, rather than a captured old save. The startup bundle stays protected by the existing module-graph and budget tests.

Focused regression covers canonical parity, immutable inputs, stale/forged records, reservation/battle locks, wallet preservation, restore, and current-stat changes. Browser acceptance covers desktop Chromium, mobile WebKit, exact displayed totals, cancellation/confirmation, separate gear-only controls and failed module loading. Presence of these tests is not evidence of a pass; use the exact CI results.

Web and World progression remain separate. No damage formula, ability, reward, equipment cost, account API or save version is changed.

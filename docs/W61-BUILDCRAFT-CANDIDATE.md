# W61.1 — Buildcraft Foundations

Implementation branch: `feature/web-w61-buildcraft-loadout-activation`, PR #136.
Base: W60 `73db44a88f5473c5914a1ed305f383e982cdfdc9`.

## Scope

The five existing equipment-build slots can activate exact gear, recorded companions and Frontline/Centre/Rear order in one reviewed state change. Gear-only apply remains separate. Presets reuse version 1; no new save schema, currency charge, item generation or talent reset.

Both incoming and outgoing crews are checked against battles/preparation, missions and frozen assignments. A prepared Offline Journey must be resolved or cancelled before gear or battle-build changes, so its fingerprint is not invalidated. An affected Ancient Rift crew must bank/finish first. Unrelated Rift crews remain untouched. Saving/removing preset metadata remains safe and available.

Confirmation recalculates the canonical review against current state and now returns the final committed result rather than preliminary success. Relevant changes reject the whole action; wallet-only ticks preserve current earnings. The UI has a synchronous duplicate-confirm guard, before/after comparison and Escape-to-cancel.

## Player instructions

Armoury → Saved equipment builds → Manage equipment loadouts.

Save the currently displayed pack and its equipment in displayed Frontline/Centre/Rear order. Saving does not change your party. Choose “Review applying loadout” for gear only, or “Review gear + battle party” for the combined switch. Review formation and equipment, then confirm. Empty saved slots unequip items without deleting them. Old presets work without recreation.

Talents, ability behaviour and Auto Journey stop rules remain unchanged. Lock gear separately to protect it from breakdown. A failed review explains the assignment or item that must be resolved first.

## Verification and release gates

The original candidate's full game tests and Vite/budget step passed, but its normal release build failed because its notes fingerprint was deliberately null. That was an unfinished release step, not a request for owner approval.

The follow-up adds regression cases for Offline Journey/Rift preservation and commit-time feedback, plus real built-game browser acceptance on desktop Chromium and mobile WebKit. CI results, not this document, determine pass/fail. The additional acceptance workflow produces a reviewed notes fingerprint in its private evidence artifact but cannot commit, merge or deploy. The normal development workflow continues to require a committed fingerprint and full unmodified Web/server validation.

Release only after the final commit passes those checks and browser acceptance; publish matching wiki guidance, merge through the existing web branch, then verify Render, gateway assets and the single HerbyBot announcement. No new owner approval is needed merely to continue this already requested work.

## Remaining W61 roadmap

This is the first completed loadout-focused slice, not all of W61. Ability/automation profile switching, resistances/status combinations, encounter modifiers, build metrics and combat summaries remain separate tested work. Keep Web and World saves separate.

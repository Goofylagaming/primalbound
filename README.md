# Primalbound World M36.7

## SC01–SC06 private development batch — not a public release

- Give each active-party companion an individual Assist, Guard or Follow-only order through Pause -> Companion Tactics or the existing Milestone Planner. Guard engages only your selected, already-engaged target within six metres of you; it does not acquire enemies independently. Existing global Passive/Recall overrides every order.
- Changing an order cancels pending attacks and unfinished casts without refunding cooldowns. Delayed hybrid strikes cannot resume after an order is changed back. Existing deployed ground effects finish normally. Stale UI commands and orders during travel/practice, while mounted or downed, or for non-active creatures are rejected.
- Tactical orders are runtime-only and reset to Assist when a companion is reconfigured/rebuilt or reloaded. They do not change the active party, saved creature records, progression, prices or rewards.
- Keep the original Rex/raptor rigs and species-specific stylised dinosaur models. A leftover detailed-model preview flag cannot switch gameplay back to the realistic QA models. Distinct horns, frills, sails, tails and proportions remain intact.
- Pin a companion's next milestone and follow remaining XP while playing. The tracker distinguishes active/reserve companions, suspends during practice and hides behind menus. Reaching the target grants no extra reward. Tracking is optional and session-only.
- Browse the pinned 49-creature base Web reference inside World's Field Guide, with search and a reviewed-mappings filter. There are 21 explicit Field Guide identity links. Unmapped entries, expanded species and hybrids are not new playable creatures, and browsing grants no abilities or research.
- Inspect existing milestone bonuses and earned-XP activity estimates. At the physical Growth & Prime Focus, review an optional Bones order using existing prices and the atomic save transaction. Partial-XP reset is disclosed; stale/duplicate confirmation, insufficient Bones, remote use and save-failure safeguards remain in place.
- Keyboard-focused controls scroll into view. Shared panels wrap within measured 1280x720 and 960x600 layouts, and Escape/Back/Cancel preserve the correct pause/gameplay state.
- Training Grounds remain no-reward practice. Prime awakening stays separate. Campaign schema 330, local profiles and Web progression stay independent; there is no save migration or shared currency.
- Source, graphical and packaged Windows acceptance now include individual tactical orders alongside the full original-model roster, real encounter factories, growth/Prime/mount variants, companion goals and prior feature checks. Tests use fixed internal modes and disposable profiles.
- Tactical acceptance now verifies that its World, companions, UI and test runner are released before reporting completion. Remaining engine shutdown errors still fail the build; a gameplay assertion marker alone cannot certify a release.

This is a private candidate, not a new stable build. Test definitions are not test results: consult the exact commit's Shared Core, Candidate and Visual Review runs. No live Web deployment, public Windows download, stable updater or announcement is changed by this branch.

Read [SC06 tactical orders](docs/SHARED_WORLD_SC06.md), [SC06 cleanup verification](docs/SHARED_WORLD_SC06_CLEANUP.md), [SC05 original-style and live-goal scope](docs/SHARED_WORLD_SC05.md), [SC04 packaged/keyboard verification](docs/SHARED_WORLD_SC04_VERIFICATION.md), [SC02/SC03 scope](docs/SHARED_WORLD_SC02_SC03.md) and [SC01 provenance](docs/SHARED_CORE_SC01.md). The player-facing version remains 0.36.7 until a numbered release batch is prepared and verified afresh.

---

## Existing World release documentation

The complete pre-SC01 README is preserved unchanged in [the release-history archive](docs/history/README_BEFORE_SC01.md).

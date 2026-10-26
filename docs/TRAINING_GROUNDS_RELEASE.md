# Training Grounds — 22 October 2026 (Brisbane)

Base: Saved Packs release `e69965ada7a3fb36805dd31e5b9df914c78e4e27` on `ai/primalbound-independent-web`. The separate human-and-companions RPG is not changed.

## Player features

A new Training Grounds activity rehearses campaign encounters with the current pack or a named saved pack. Compare the current party and up to five presets in one session. Each valid formation runs 20 deterministic sample fights through the existing `createBattle` / `advanceBattle` engine. Equipment sets, role/diet synergies, growth, genes, talents, Prime, camp upgrades and the saved expedition ascension use the same calculations and roster order as real campaign fights.

The encounter selector covers all 10,000 stages, with expedition/biome controls and shortcuts to the current frontier, next guardian and next mutant. Existing encounter panels link directly into practice. Opening an encounter in Expedition is navigation only; locked-stage eligibility and actual battle controls are unchanged.

Reports show sample wins, defeats and unresolved fights, average winning-round count, actual enemy Health removed (excluding overkill), damage received, healing and remaining pack Health. Each formation retains one example replay with round scrubbing, play/pause, individual companion Health, enemy Health, phases, guardian warnings and round event text. Threat notes describe the six current mutant mechanics and existing guardian behaviour. Set-loot labels distinguish real rewards from practice.

## Safety and interpretation

Practice spends no stamina and awards no currency, loot, DNA, XP, stage progression, daily/weekly credit or Journey rewards. It does not activate a saved pack or move equipment. The page receives no save setter and uses isolated battle snapshots. Missing members fail the whole affected formation instead of silently using a smaller pack; other valid packs can still be compared.

Every pack receives the same fixed seed schedule. Results repeat for unchanged inputs; 20 samples are not calibrated live win probabilities or guaranteed outcomes. Fights start at full battle Health and stop after 120 rounds. A round limit is neither a victory nor a confirmed defeat. Higher-tier previews use current ascension, not a hypothetical future boost. W34.0 adds full-route dungeon attrition practice under Dungeon runs; see DUNGEON_PRACTICE_RELEASE.md. Practice never awards dungeon rewards. Titan stat-only checks are not simulated.

Work yields between samples, can be cancelled and is aborted when the selected encounter, pack or combat-relevant save state changes, or the activity closes. Cancelled callbacks cannot repopulate reports. Reports are temporary and not stored in saves. Existing save fields, economy, live combat code, account/database settings and service configuration are unchanged.

## Performance and validation

The screen is the eleventh on-demand activity module. Existing startup limits remain 450,000 raw JavaScript bytes and 148,000 gzip bytes. Local built startup JavaScript: 430,448 bytes, 141,586 gzip bytes; startup CSS: 136,221 bytes. Practice code/styles remain outside the startup graph.

296 game/domain tests passed locally (266 existing plus 30 practice tests), along with seven account-core tests and the Vite production build/size budget. Tests cover immutable snapshots, exact campaign-engine equivalence, same-seed comparisons, no reward/save changes, all ten tiers and six mutant behaviours, roster ordering, missing members, cancellation, finite workloads, round limits, replay wording and stale-data keys. The pipeline additionally installs the existing server dependencies and runs the complete server suite before publication.

Chromium checked 17 activities at 1440, 820, 390 and 360 pixels (68 navigation/layout checks), plus comparisons, sample replay, campaign shortcuts, locked-stage gating, cancellation, selection-change abort and individual saved-pack runs. The test save stayed byte-for-byte unchanged after practice and navigation. No runtime page errors or horizontal document overflow remained.

Browser navigation is blocked by environment policy, so UI checks used the compiled production modules in an isolated document with an import map, test storage/account responses, all emitted CSS preloaded, and external font/art unavailable. URL-based Vite preload hints were omitted only in the harness. A harness font-import stripping error was corrected and checks rerun with global-style assertions; it was not a production stylesheet change. Build manifests and public asset checks separately verify code splitting. These are not signed-in player cloud-save tests. Screenshots show a synthetic save with fallback portraits.

No additional portraits, balance changes, multiplayer/clans or desktop-RPG conversion are included.

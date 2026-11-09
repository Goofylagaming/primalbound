# SC01 — Web-to-World shared catalogue (private candidate)

## What is implemented

A versioned, read-only catalogue of the 49 base creature rows from Web commit
`c4a89d4a28fec23e1686b035491414f6b0655f77`, `web/src/game.js`, with the original
IDs, species names, companion names, diets, Web roles, ability IDs/names and rarities.
The JSON contract has schema version 1 and content version 0.1.0. An exact normalized
source-row SHA-256 and immutable source commit identify the snapshot.

The native Godot launcher gains **WEB CREATURE CATALOGUE**. The panel supports text
search, selection, an empty-results message, version/provenance display and Close/Escape.
The standalone `scenes/shared_core_preview.tscn` opens the same preview directly.
This is a reference catalogue, not playable new classes, abilities or creatures.
The external Windows C++ launcher and its Play World action are not modified by SC01.

Expanded species and hybrid rows concatenated by Web are intentionally excluded in this
first adapter. The panel says so. Source `hp`, `atk` and `unlock` numbers are deliberately
not copied into the shared data. No World models are remapped and no balances are changed.

## Safety boundary

The adapter and panel have no file-writing, save-service, cloud, HTTP, wallet, reward or
process-launching APIs. The catalogue is bundled in a generated GDScript string resource
so the existing Windows resource export does not silently omit an unimported JSON file.
CI compares that resource byte-for-byte with the canonical JSON. Loading and filtering
return independent data; the panel never writes to either game. World schema 330, Web
progression, accounts, profiles, currency and inventories are not migrated or synchronized.

Unknown schema versions, extra fields, unapproved columns, malformed tuples, duplicates,
unpinned provenance, control characters, empty/oversized metadata and invalid data fail
closed. A failed catalogue load leaves the launcher playable with an error message.
Web source is parsed as a JSON array; it is never imported, evaluated or executed.

## Updating after a Web release

From a repository checkout that has the reviewed Web commit:

```sh
git fetch origin ai/primalbound-independent-web
node tools/shared_core.mjs import <FULL_REVIEWED_WEB_COMMIT_SHA> 0.1.1
node tools/shared_core.mjs check --verify-source
node --test tests/shared_core.test.mjs
python tools/shared_core_smoke.py --godot <PATH_TO_PINNED_GODOT>
```

Review the generated diff and the source commit's release status. The importer accepts
only a full SHA, not a moving branch. It stages files locally; it does not fetch arbitrary
URLs, commit, merge, deploy, announce, modify live Web or synchronize player accounts.
`generate` rebuilds the bundled payload after a reviewed JSON edit; `check` detects drift.
`check --verify-source` additionally compares against the actual pinned Git object.
Future source layout changes require an adapter review rather than executing new code.

## Verification

Local verification during implementation: 37 Node tests passed; `check` passed; Python
runner compiled. Godot is unavailable in the implementation environment, so native UI,
engine parsing, full World regression and packaged Windows tests have NOT been certified.
The new isolated CI job verifies the exact Web source from Git and runs 20 native checks
using the same pinned 4.7.2 engine archive/hash as the current World workflow.
It has no publisher, deployment or announcement step.

The Python runner builds a temporary Godot project without production autoloads and with
a unique user directory. It requires both exit code zero and the full success marker;
a missing executable, parse error, timeout or missing marker cannot count as a pass.

Manual development preview:

```sh
godot --path . res://scenes/shared_core_preview.tscn
```

Check 1280x720 and a smaller window. Search `kentro`, `DEATH ROLL` and an unmatched phrase.
Close with the button and Escape; reopen and verify the filter resets. In the Godot
launcher, confirm Play Current Version and the existing updater still work. Capture a
real native screenshot during that run; no screenshot is claimed from a mock-up.

Before public release: require provenance CI and native smoke to pass, run the existing
full source/packaged World verification against this exact commit, verify the embedded
catalogue in the Windows export, and connect/review the desired entry point in the
external C++ launcher or in-world menu. Assign the next patch version and prepare that
exact release's README notes; use the existing verified publisher and cadence.
Do not replace the current public executable with this unverified development candidate.

## Next bounded slices (not implemented in SC01)

1. Audit Web IDs against the existing World creature/field-guide catalogue. Add explicit
   mappings and tests; do not infer a model or unlock just because an ID matches.
2. Extend the content contract to reviewed mastery/sanctuary/genetics definitions, reusing
   existing World services. Keep earning rules and balances World-native.
3. Implement one native gameplay adoption end-to-end with separate-save regression tests,
   then package a verified Windows batch. Audit each later Web wave for shared/adapted/
   Web-only content rather than treating the earlier hypothetical W61–W100 mapping as fact.

Rollback: revert the SC01 commit. The launcher scene loses only its added catalogue child;
no data migration or save restoration is required because this slice never touches saves.

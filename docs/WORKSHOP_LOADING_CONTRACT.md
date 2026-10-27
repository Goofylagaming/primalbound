# W40.2 — Optional Workshop checks outside the initial download

Parent: source/CI-verified W40.1 04714dbf96568f5b0fba42e450adfe2f62a02570. Private development only; preserve the daily release batch and six-hour absolute minimum. This is preparation for further companion systems under the unchanged download limits.

## Contract

- Keep Workshop identity, recipe definitions and exact held-order validation available during save loading. Move queue/review/quote helpers behind the existing Workshop and optional tracked-goal views. Preserve the old `craftingState.js` export API through the same canonical underlying implementation, not a copied rules engine.
- A clean Outpost with no goal, and an Outpost showing a held order, must not statically import detailed quote logic. A tracked goal may load its real quote checker on demand. Pending checks show `Checking supplies…`; only the canonical result may say `Ready to craft`.
- If that optional view cannot load, show the saved goal and a truthful `Goal tracked · open Workshop to review` label. Keep the rest of the Outpost and its navigation usable. The fallback never authorizes crafting or changes a save. A page reload can retry a failed optional module.
- Held orders take priority over goals exactly as before. Preserve names, quantities, original deadlines, ready boundaries, costs, reserved outputs, recipe descriptions, queue slots, fingerprints and review tokens. No save schema change, wallet change, reward, rescheduling, recipe gate adjustment or automatic collection.
- Retain 450000 raw / 148000 gzip startup limits and all cloud/publisher safeguards. This changes initial JavaScript, not a claim of measured network/wall-clock speed on every device.

## Evidence

Captured eight SHA-256 digests from the exact verified parent before changing its code. Each hashes complete normalized state, queue views, full quotes (including recipe objects) and review tokens for every 27 recipes × 3 quantities × 2 clock offsets: 1296 quote views across fresh, at-gate, past-gate, mastered, full-queue, legacy-order, mismatched-alias and full-storage scenarios. The candidate matches all outputs exactly.

Six focused tests cover legacy-export identity, this full-output matrix, pure pending summaries, held-order priority/restore/ready boundaries, optional-load failure and an actual production module-graph assertion. All 782 gameplay tests, 33 cloud tests and the full production build pass locally. Startup measurement falls from 446578 / 147226 to 443949 / 146070 raw/gzip bytes, with unchanged startup CSS. An actual built-module graph confirms `craftingState.js` and `CraftingGoalSummary.jsx` are outside the static startup graph while `workshopState.js` remains available for immediate held-save validation.

Readiness also requires full build, reviewed/stamped combined notes, cloud tests, real browser goal/order reload checks and exact-head CI. Nothing here claims deployment or HerbyBot publication.

Real browser verification reused the isolated W40 campaign at localhost:4183 (original three 1% Growth companions, previously earned 816 Bones and 3 Stone; no fixture import). With no goal, the Outpost showed the 27-recipe summary. Tracking one Razor Claws first displayed the pending check and then Goal tracked because 3 Stone was below its 5-Stone cost. Collecting 38 normally accrued offline Stone raised stock to 41 and the same goal became Ready to craft. A real reviewed 45-second order reserved exactly 220 Bones / 5 Stone, leaving 596 / 36. Cold reload retained its timer (44 seconds), and a later reload retained Ready to collect. Manual collection granted the ordinary Razor Claws camp upgrade and the Outpost returned to Ready to craft for the still-tracked goal. No console errors were recorded. Future tests reusing this origin must account for that one collected camp upgrade.

Public baseline was checked on 27 Oct at 13:45 UTC: W38 cd879109f7be66d6d600a16d5ed01cecf16b1974, with W39/W40/W40.1 PRs still private drafts. Candidate notes therefore retain the unpublished parent batch and add only the actual loading improvement; Pack Bonds remains design work.

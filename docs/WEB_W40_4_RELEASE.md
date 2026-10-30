# Web W40.4 release evidence

Published at [the permanent play address](https://primalboundgame.com/web/). This is the combined W39–W40.4 batch, not six separate public updates. Pack Bonds, behaviour traits and the broader development goal remain unfinished.

- Verified implementation: `8c81c7f2537e32cebeaad82106629c5444259992`; source CI run `40583983760` passed 813 gameplay tests, 37 cloud tests and the production build.
- Public merge: PR #99, `58d490df606de617a52736fc41a1be250693b887`. Its tree `2c1efc791eacff1f2e381f2ac35c719dc2e6c7d7` is identical to the verified implementation tree. The merged-source verification job also passed.
- Both Render services are live at the public merge. Static deploy: `dep-dbghd395efls73djk1t0`; cloud deploy: `dep-dbghie9srm7s73f3g9a0`.
- Reviewed gameplay manifest: `e87818bf0da5c6fa7ccef495dc09149ac09ee9a11d0004552fb4885356b45550`. All 104 JavaScript/CSS assets were compared byte-for-byte with the tested build on the official address, both Render addresses and the legacy Hollow Valley address. All report the same public release commit.
- Release-note identity: `9fa8151942e18adbe986caa7c8c24ce646620552`, 31 actual combined notes. HerbyBot fetched and verified their saved visible content in web channel `1563299603863052381`: messages `1564755262798299258`, `1564755270884790416`, `1564755274743418933`, parts 1–3. Its final log at `2026-10-27T21:38:49Z` confirms the public build and all 31 bullets. Existing pagination allows the opt-in role only on the first message; edits stay silent. No manual duplicate announcement was sent. The play link remains `https://primalboundgame.com/web`.
- Accounts and cloud saves are enabled on all applicable addresses, with persistent PostgreSQL storage and the existing three-day recovery window. Startup JavaScript remains 448061 raw / 147537 gzip bytes; CSS 122414 bytes. The 250000-byte cloud guard remains unchanged.
- Public browser inspection loaded the game and the 166-species fossil catalog, confirmed its uncleared-stage/Biology locks and found no browser errors. No campaign encounter, reward collection, account switch or fixture import was performed on the public site.

The cloud was staged first at the verified implementation. A later synchronization to the merged commit was necessary because the announcement guard requires identical release IDs across hosts even when their gameplay assets are already identical. Normal On Commit deployment was restored; no plan, security, database or announcement rule was weakened.

## Deployment-check maintenance

The merged workflow's source verification passed, but its older deployment-check job rejected the legitimate 104-file manifest using an obsolete 80-file ceiling. The independent exact-byte verification passed. A private follow-up replaces that heuristic with the reviewed manifest fingerprint and exact notes identity, retains the existing asset/portrait/feature/account checks, adds the official play address and waits for matching release IDs. Its repaired checker passed against all four live addresses. A test-clock fix also removes a millisecond-dependent comparison in the compact-save regression; it does not change gameplay.

Keep the maintenance change private for the next meaningful release batch. Do not publish another small update merely to change CI status. The public release's source test count is 813; additional checker tests in the follow-up are not new delivered gameplay. Preserve the daily cadence and minimum six-hour interval, measured from this release, while continuing the roadmap privately.

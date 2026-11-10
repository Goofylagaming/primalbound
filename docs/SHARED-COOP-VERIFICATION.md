# Shared Dungeons & Clan Lodge — verification record

## Integrated baseline

Run **42788825218** successfully tested and published actual integrated source **299ef6a002850f892fec2baeeb00d3831bdc3470**. This is committed code, not an unconnected design or generator-only promise.

Observed: **1,714/1,714 Web tests**, **164/164 server tests**, **8/8 real PostgreSQL integration cases**, **175/175 native browser cases**, normal unmodified production build and the original asset budgets. There were no failed or skipped cases. The server total includes 35 new shared-dungeon/HTTP cases. The browser total includes 12 new shared-dungeon cases and all 163 retained W61–W80 cases; thirteen JSON result files were inspected individually. Focused subsets are not additive full-suite totals.

Artifact **13749999488** was downloaded and inspected. SHA-256: `9e47081c4a8e881a4fd54bf7f61f9405614e51c2ca602a05d8235cea2865c195`. Its tested SHA, Web/server/PostgreSQL logs, 34 ordered notes and release metadata agree. Baseline manifest: `d42c0c92701f8acdd57033b9ca8c93fac145f1acc566bd2da4b4646bf57e1471`; notes identity: `8a1d8113aacefd7cd09d12f7a51331f7a6cf3a0e`.

The native tests use the real built UI, current HTTPS cookie sessions and transactional SQLite. Two users register named companions, explicitly ready, fight the same encounter state, disconnect/reopen, receive exact rewards once, build the first Workshop using only actual dungeon proceeds, craft provisions, donate and withdraw verified items, then reload. Original solo saves and revisions are compared unchanged. PostgreSQL independently covers concurrent settlement, double spending, rollback and privacy alongside the four retained community integration cases.

Desktop and 320px-phone screenshots were visually inspected. The new panels remain readable and do not horizontally overflow. The full-page application has its existing fixed header; captured panels are scrolled views, not promotional mockups.

## Final account-screen correction and repeatable acceptance

Review found two edge cases: the default selected companion could refer to a retired/unavailable starter, and account changes should remount the dungeon workspace rather than retain an old pending screen state. The final UI picks an actually available companion and keys its state by authenticated account. A native test in each viewport adds retired-starter registration, a session changing between review/confirmation, rejection without either account being mutated, and successful recovery after reopening the original account. This extends native coverage from 175 to **178 intended cases**; final outcomes must be read from the new run, not assumed from baseline success.

Current rebuilt manifest: `33644798351d93e0f5348a93961910bfe92972714e5e87c2cf074517acb3ab98`. Startup **445,403 raw / 147,467 gzip bytes**, below unchanged **450,000 / 148,000** limits. The same 34 accurate combined player notes remain bound to the newly built assets. No server reward, permission or combat rule changed in this UI correction.

The one-off source-transfer files and writable integration workflow are removed. The permanent acceptance workflow is read-only and cannot generate source, stamp notes, push or deploy. It runs the actual database and browser suites against the committed head; ordinary Development Validation independently runs the full unmodified production Web/server checks. PostgreSQL suite files execute serially to avoid table-creation races; their explicit concurrent membership and spending tests remain intact.

## Release boundary

This is a private development candidate stacked on W80 PR #150 and earlier W71–W75 dependencies. No production merge, deployment, feature flag, moderator configuration, player-data write, season schedule, paid product or public source release has occurred for this work. Premium remains deferred. Web format 33, the 250 KB cloud cap, existing backup gating and separate World saves remain unchanged.

One shared dungeon and two functional lodge facilities are delivered; extra maps, mid-run route voting, loans, repeat queues and the other conceptual buildings are not claimed. Use `SHARED-DUNGEONS-AND-LODGE.md` for exact player rules. Before release: verify the final head, back up all community records, coordinate the compatible game/server dependencies, verify moderation/feature configuration on isolated accounts, publish the matching full guide and confirm the normal single HerbyBot announcement. These tests are not a load, anti-bot or independent security certification.

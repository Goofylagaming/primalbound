# Dungeon Practice & Pack Comparisons — W34.0

Base: verified W33.0 merge `13ac62b3f70f9e28bc0a42e336935c2b0cdad0f8` on `ai/primalbound-independent-web`. This milestone extends Training Grounds; it does not change dungeon balance or growth limits.

## Player flow

Each of the 30 dungeon cards links to free full-route practice, including locked previews. Training Grounds separates Campaign & Prime Trials from Dungeon runs. Dungeon routes are grouped by expedition tier. Compare the current formation with up to five saved presets; each pack uses its own currently worn equipment, current growth, genes, talents, Prime, hatchling bonuses, Titan bonuses, camp upgrades and current expedition ascension.

Twenty deterministic samples per pack use the same per-route, per-sample, per-floor seed schedule. Full-clear counts are sample results, not calibrated live win probabilities. Reports identify the most frequent stopping floor, average cleared floors, floor reach/clear counts, Health before rest and actual recovered HP. Conditional floor averages include only samples that reached that floor. One complete example run per pack retains reached-floor round replays, individual Health, guardian/mutant warnings and event text. Every fight has the existing 120-round practice cap; reaching it stops that sample as unresolved, not as a victory or a confirmed defeat.

## Exact combat and isolation

Practice calls the live dungeon encounter builder, crew snapshot, battle initialization and result transition. Health carries between floors, surviving companions recover 20% of maximum Health with the live rounding/cap rules, and downed companions stay down. Synergies are recomputed for living crew by the live initializer. Practice always starts from floor 1 with full Health and current loadouts; it does not resume or alter a live frozen expedition.

Preparation clones all crew, equipment and encounter data. Simulation applies the live transition to disposable state only. It never calls entry, stamina, reward, collection or save-update actions and does not consume global random numbers. It grants no currency, XP, equipment, DNA, contracts, Journey credit or dungeon records. Away companions can be rehearsed without recall, with a visible warning that real entry still requires their return. Existing save format 15 and all real-run eligibility rules remain unchanged.

Missing/unowned/duplicate members and non-finite battle stats reject the affected pack. Work yields between floors, supports cancellation and aborts on selection changes, combat-state changes or unmount. Reports are hidden immediately when their selection fingerprint no longer matches; old callbacks cannot repopulate a changed selection. Formation order and normalized mission-away IDs now invalidate both dungeon and campaign reports. Resource accrual alone does not.

## Verification scope

Focused tests cover exact live-engine parity on every reached floor, Health/recovery/downed carryover, all 30 routes across 20 prepared seeded runs each, immutable source snapshots and full save preservation, independent saved formations, locked/zero-stamina previews, active real runs, away companions, missing/malformed inputs, cancellation, fixed round caps, six-pack workloads, progress bounds and report denominators. Prepared route fixtures use existing eligible gear and growth limits; they do not imply that every arbitrary pack will win.

Campaign practice was moved into a separate lazy screen, with shared pack preview UI. Dungeon practice and campaign practice remain outside startup. The unchanged bundle guard checks the built import graph and 450,000-byte startup JavaScript / 148,000-byte gzip limits. Full web/cloud regression, browser flow checks, exact-commit CI, public deployment and HerbyBot verification are required before this release is marked delivered.

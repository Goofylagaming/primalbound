# W41.9 — Current-state hatching and naming

Parent: verified W41.8, `71bc1eefe2d40d3af07994d1a3b265499600cef3`. Private candidate in the combined W41 batch; retain the daily release cadence. This is a correction to existing actions, with no new save fields or schema change (29 remains current).

## Problem and resulting behaviour

Previously App checked a captured save after an asynchronous import, generated a preliminary hatchling, then independently applied a second hatch to the latest state. Success text came from the preliminary result even when the final updater rejected it; naming similarly reported success from an old read. The two hatch calls could generate different identities.

Hatchery clicks now carry the displayed egg's frozen token: ID, both parents, species, start/ready times, ordered genes, inherited mutation and generation. Rename captures the exact individual, original name, species and birth/family identity when the editor opens. Training, resources and unrelated progress are deliberately excluded from the name token.

Optional controllers load their tools, read current state and recheck the token inside the synchronous functional save update. Only the returned final result controls success text. Missing/replaced/changed targets, lost ownership, insufficient nursery space and invalid or backwards readiness clocks fail without changing progress. Rename retains its existing name rules and does not require a clock or add combat restrictions.

The first accepted hatch reserves its generated child identity and actual confirmation time. Updater replay reuses them, checks current capacity and preserves the latest state. Reserved IDs cannot collide with an existing companion. The existing hatch engine still constructs all species/stats/genes/mutations and removes the egg; weekly credit is applied to that same accepted result at confirmation time. Duplicate requests find no egg. No egg outcomes are rolled by reviewing or hatching, and no new breeding cost, Growth cap, stat bonus or battle deployment is introduced.

The page shows pending labels, locks overlapping Hatchery clicks, retains invalid-name drafts and returns focus after success, failure or cancellation. A successful hatch scrolls/focuses the actual created companion; saving/cancelling a name returns focus to its Rename button. Targetless failures can focus the inline error. Hatching/naming tools remain outside the initial production graph.

## Verification

Eleven focused tests cover all egg token fields, deferred-load target changes, final-updater conflicts, full capacity, invalid/backwards clocks, same-identity/time replay, preserving latest counters/resources, duplicate rejection, stale names/ownership/birth records, invalid-name and tool-failure retries, save encoding/restore, collision rejection and weekly rollover. Forty-eight frozen hatching cases were independently captured by running the exact W41.8 breeding source obtained through git show. Canonical IDs exclude random UUIDs from comparisons; original-input immutability and all unrelated save/roster/hatchery fields are checked directly rather than hashing evolving default save fields. The fixture records the verified parent and source SHA-256. Frozen generation-20 cases test retained egg terms, not an acquisition path.

The normal reviewed precommit build passed 923 gameplay tests, with zero failures/skips. Startup JavaScript is 447725 bytes / 147500 gzip, CSS122414, with 61 lazy activity chunks. Final exact-commit build, cloud suite and CI remain required before calling this private candidate verified.

Browser verification used the existing naturally earned localhost guest, with no injected/imported fixture. It hatched the earned Tyrannosaurus egg once as `bred-d177af2c-a267-49c0-8096-85ac4c93d015`, observed the HATCHING pending label, and focused the actual new record. Invalid name X kept the draft and original name with feedback; River Guardian saved successfully and returned focus. Cancelling a later draft retained River Guardian. The child kept two Apex Instinct genes (+16% inherited attack), generation 1 and Ragnar/Swift lineage. Reload retained one offspring, zero eggs and all three pair plans. The visible A New Bloodline contract showed 1/1, unclaimed; Bones11924/Herbs5 stayed unchanged, and the original party remained full. No browser errors. Screenshot: `.release-evidence/w41-9-hatchery.png`. Automated delayed-loader/updater tests cover races; no browser race injection is claimed.

The captured full-page screenshot includes the existing sticky header over part of the lineage panel; a clearer capture can be made from the page top. Mobile and broader lineage scrolling remain follow-up checks. Desktop, public hosting, HerbyBot and Notion were not changed. Prepared endgame evidence continues to support the existing 200% total Growth cap; this correction supplies no evidence for extra Prime tiers.

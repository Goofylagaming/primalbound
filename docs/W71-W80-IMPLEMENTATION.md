# W71–W80 — Exploration and community implementation sequence

Prerequisite satisfied: the full W66–W70 scope is LIVE as W70 `5ebfccaaad8d0751e16c1d1b61d1664836732999`. Acceptance passed (1,587 Web / 61 cloud / 100 native browser cases). Public game assets, five wiki chapters, fourteen ordered notes and HerbyBot's saved announcement were verified; final public guide/archive check **42714891627 passed**. Source remains private, player data and World saves isolated.

| Milestone | Intended outcome | Current implementation status |
|---|---|---|
| W71 Expeditions II | Procedurally generated routes with useful decisions and honest danger/reward previews. | First slice built and native-tested: four canonical generated-route comparisons and prepare-to-dispatch integration. Further route variety and mid-run branching remain. |
| W72 Biome System | Environmental effects, hazards and biome bonuses. | First slice built and native-tested: five optional encounter hazard profiles across all 20 regions, role/kit counters, canonical threat/reward scaling and frozen save validation. Further environmental mechanics remain. |
| W73 World Events | Random timed map encounters with bounded availability and safe held rewards. | Implemented in the W73–W75 candidate: seeded six-hour discoveries, server-clock review and durable post-expiry extraction. |
| W74 Relic Hunts | Rare relic chains, treasure hunts and discoveries with atomic one-time claims. | Three ordered collection relic chains and explicit one-time claims implemented in the W73–W75 candidate; not equipment. |
| W75 Expedition Season Zero | Structured repeatable expedition season, optional participation and permanent core saves. | One explicitly scheduled 28-day pilot, opt-in enrollment, capped points and permanent reward claims implemented; not launched and not a multi-season admin platform. |
| W76 Profiles II | Opt-in public profiles, showcases and achievements with controlled visibility. | Planned, not implemented. |
| W77 Clans/Packs | Persistent player organisations with authenticated membership, invitations and roles. | Planned, not implemented. |
| W78 Co-op Expeditions | Asynchronous group contributions with server validation and replay protection. | Planned, not implemented. |
| W79 Clan Objectives | Shared goals, progression and rankings with validated credit and departure rules. | Planned, not implemented. |
| W80 Community Hub | Showcase builds, dinosaurs, achievements and discoveries with moderation and privacy. | Planned, not implemented. |

Combined W71.1/W72.1 implementation was verified in native run **42737356355**: 1,654 Web tests, 61 cloud tests and 118 browser cases. See `W71-W72-VERIFICATION.md`; this is not a production deployment or a claim that all ten milestones are complete.

Deliver and verify the W71–W75 exploration block before server-backed W76–W80 community features. Cloud storage alone cannot verify the current browser-authoritative economy: identity, authorization, membership, contribution and idempotency checks are prerequisites for co-op and rankings.

Every release requires accurate build-bound notes, matching full player guides, unchanged loading/cloud budgets, old/fresh save acceptance and native desktop/mobile checks. Merge only a meaningful verified batch through the existing production flow, then verify actual deployments and HerbyBot's single saved opt-in announcement. No paid service/store spending, public source release or Web/World save merge is authorized by this roadmap.

## W73–W75 candidate boundary

See `W73-W75-DISCOVERIES.md` for the implemented controls, exact rewards and server scheduling requirements. W76–W80 remain unimplemented. Verification results must come from this candidate’s actual checks; earlier W71/W72 counts are not reused as proof.


## W76–W77 development update

A separate candidate adds private-by-default account profiles, deliberately selected species/Journey showcases, non-cacheable shared pages, authenticated invite-only packs, role/ownership management, and basic reporting/moderation. It is guarded by an explicit server rollout switch and configured moderators, adds separate community tables, and leaves Web format 33 and World saves unchanged. See `W76-W77-PROFILES-PACKS.md`.

W78 co-operative expeditions, W79 shared goals/rankings and the W80 community feed remain unimplemented. No browser-reported progression is treated as trusted cooperative contribution credit. Existing W71–W75 candidates are dependencies, not evidence of a new production release.

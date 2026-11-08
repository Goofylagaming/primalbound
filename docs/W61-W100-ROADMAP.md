# Primalbound Web — W61–W100 working roadmap

These are development milestones, not calendar weeks or forty already-completed releases. Routine work is batched privately under AGENTS.md; release only meaningful, verified batches. W100 is a 1.0 readiness target, not an automatic launch deadline.

Verified base: W60 `73db44a88f5473c5914a1ed305f383e982cdfdc9`. Its notes already include Auto Journey loadout/stop rules, Offline Journey, training projects, equipment set guidance and duplicate-based gear upgrades. W61–W100 extend existing systems rather than rebuilding them under new names. Audit each milestone against current code before implementation.

| Milestone | Theme | Intended deliverable / acceptance boundary |
|---|---|---|
| W61 | Buildcraft 2.0 | First candidate: reviewed atomic gear + crew + formation activation. Remaining combat changes require separate balance and save tests. |
| W62 | Automation 2.0 | Extend existing Journey rules with explainable presets and safe stops; no duplicate rewards, gear loss or hidden spending. |
| W63 | Bosses 2.0 | Extend existing Guardian signatures with readable phases and counterplay; deterministic rehearsal cases. |
| W64 | Gear Forge | Extend current upgrade/salvage/duplicate-upgrade systems; preview costs, protect locked gear and prevent stale transactions. |
| W65 | Difficulty ladder | Opt-in difficulty and transparent rewards; preserve existing campaign completion. |
| W66 | Legacy progression | Audit existing talents/legacy bonuses first; capped, understandable account progression. |
| W67 | Species Mastery II | Build specialisation choices on current mastery; define respec behaviour before adding branches. |
| W68 | Sanctuary II | Extend habitats and assignments with visible costs/caps and safe reassignment. |
| W69 | Genetics II | Explain inheritance probabilities; preserve existing offspring and lineage data. |
| W70 | Collection journal | Consolidate existing Chronicle/codex milestones and claim rewards exactly once. |
| W71 | Expeditions II | Seeded, replayable route variety built on current World Map operations. |
| W72 | Biomes | Preview hazards and counters before spending supplies or dispatching crews. |
| W73 | World events | Fair expiry and server-time rules; no lost rewards at event boundaries. |
| W74 | Relic hunts | Clear discovery chains and deterministic claim protection. |
| W75 | Expedition season zero | Optional pilot on proven event infrastructure; no forced core-progression wipe. |
| W76 | Profiles II | Extend existing profile/Chronicle sharing with privacy and visibility controls. |
| W77 | Packs / clans | Server-authoritative membership, invitations, roles and moderation. |
| W78 | Co-op expeditions | Asynchronous contributions with idempotency and abuse protection; no real-time scope promise. |
| W79 | Clan objectives | Fair shared credit, departure rules and validated rankings. |
| W80 | Community hub | Build/achievement sharing with reporting and safe content handling. |
| W81 | Season framework | Versioned start/end configuration and safe close-out. |
| W82 | Season challenges | Extend current daily/weekly systems; handle timezone and rollover correctly. |
| W83 | Live-event controls | Authenticated admin scheduling, preview, audit log and rollback. |
| W84 | Season rewards | Deterministic cosmetic/title rewards; no paid random power. |
| W85 | Season catch-up | Transparent caps and catch-up without pressure to log in daily. |
| W86 | Desktop / Steam shell | Audit the existing unified launcher; reuse it where suitable, preserve browser access. |
| W87 | Controller access | Keyboard/controller paths, readable focus and supported screen sizes. |
| W88 | Cross-device saves | Explicit conflict handling and account linking; no automatic merge with World saves. |
| W89 | Steam integration | Platform capability audit, achievements/identity plan and tested adapter isolation. |
| W90 | Demo candidate | A complete representative loop; offline/account behaviour and store requirements verified. |
| W91 | Endgame regions | Distinct encounter decisions rather than stat inflation alone. |
| W92 | Ancient Rift II | Extend W60 routes/signatures; verify depth scaling and bank/claim safety. |
| W93 | Endless trials | Seeded challenge rules, bounded numerical scaling and trustworthy score validation. |
| W94 | Legendary evolution | Explicit requirements and protected long-term investments; no invalidated existing creatures. |
| W95 | Endgame economy | Simulated sources/sinks and time-to-goal before changing costs. |
| W96 | Performance | Profile startup, memory and low-end device behaviour against measured budgets. |
| W97 | Onboarding | Test a fresh account through a clear first-session loop. |
| W98 | Persistence hardening | Expanded migration, recovery and corruption/conflict testing; safety work is continuous before this milestone. |
| W99 | Release candidate | Content freeze, complete regression, browser/desktop acceptance and rollback rehearsal. |
| W100 | 1.0 readiness | Release only when verified; Steam publication is conditional on platform, commercial and acceptance gates. |

## Continuous definition of done

Actual feature diff → focused and full regression tests → previous/older/fresh save coverage → desktop/mobile acceptance → accurate patch notes bound to built assets → matching wiki → reviewed release batch → deployment and announcement verification.

Save safety, startup budget, abuse protection and accessible controls apply to every milestone. They are not postponed until the late roadmap. No dates, paid services, public launches or store spending are authorised merely by this plan.

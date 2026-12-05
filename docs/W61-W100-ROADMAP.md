# Primalbound Web — W61–W100 working roadmap

These are development milestones, not calendar weeks or forty already-completed releases. Routine work is batched privately under AGENTS.md; release only meaningful, verified batches. W100 is a 1.0 readiness target, not an automatic launch deadline.

Verified base: W60 `73db44a88f5473c5914a1ed305f383e982cdfdc9`. Its notes already include Auto Journey loadout/stop rules, Offline Journey, training projects, equipment set guidance and duplicate-based gear upgrades. W61–W100 extend existing systems rather than rebuilding them under new names. Audit each milestone against current code before implementation.

## Delivery position — 30 November 2026

The numbered roadmap has **W84**, **W85**, **W86**, **W87**, **W88** and **W89** merged on `ai/primalbound-independent-web`, together with compact gear saves (PR #179), campaign racks (PR #177) and expedition trail summaries (PR #194). W87 controller access merged in PR #183. The control hint and Controller settings stay under the header. W88 merged at `7f74df65`. PR #187 merged at `cd8d70d` and applies the W88 column upgrade when the server boots. W89 offline progress merged in PR #189 at `4a3790ad`. Save format stays 37. Steam store requirements, Steamworks and store pages remain deferred. **W90** is the Verdant Expanse demo on this branch, still capped at stage 10, and it is a separate build. The earlier W81.1 community safety update remains included. The last production deployment recorded below is still the W82 release. This status note does not deploy W90, does not run the W88 database migration against production, does not publish a demo, and does not schedule Season Zero.

| Milestones | Verified delivery | Remaining boundary |
|---|---|---|
| W61–W65 | PRs #136, #137, #140, #141 and #143 merged. Buildcraft, automation/boss tactics, Forge and difficulty ladder. | Further scope must be assessed against the delivered slices. |
| W66–W70 | PR #145 merged. Legacy, species mastery, habitat care, bloodlines and collection work. | No outstanding release blocker from this batch was found in this audit. |
| W71.1–W72.1 | PR #148 merged. Initial expedition itinerary and biome adaptation slices. | Broader route variety, mid-run branching and environmental mechanics remain; do not label the entire expanded scope complete. |
| W73–W80 | PR #154 merged. Exploration/community integration, shared dungeons and clan lodge. | PR #151 is an older draft alternative, not the release path. PR #160 subsequently ported useful safety features into the live community system. |
| W81 | PR #159 merged. Versioned Season Zero configuration and safe close-out. | Framework delivery does not schedule or launch a season. The last production release verification recorded it as unscheduled. |
| W82 | PR #169 merged and deployed to both Web/account-server services at `22fca6ae` on 18 November 2026. See [W82 guide and verification](W82-SEASON-CHALLENGES.md). | Candidate `7421c475` passed 1,762 Web tests, 226 server tests, 199 browser cases and 5 PostgreSQL tests. The live release has the identical source tree. No season dates were set. |
| W83 | PR #175 merged on 20 November 2026 at `230212106371c9716d59b1d83df89b9ea797ebd0`. Authenticated Season Zero schedule controls. See [W83 guide](W83-LIVE-EVENT-CONTROLS.md). | Merging the controls does not schedule or launch a season. |
| W84 | PR #176 merged on 21 November 2026 at `710d291ea4fac1b83b0bdcf5284702f56dba73e1`. Deterministic titles for the three existing Season Zero milestones. See [W84 guide](W84-SEASON-TITLES.md). | Merging titles does not schedule a season, add borders or artwork, or change combat power. |
| W85 | PR #181 merged on 27 November 2026 at `c68a820e`. Season catch-up. See [W85 guide](W85-SEASON-CATCH-UP.md). | No season dates, paid pass or public launch. |
| W86 | PR #180 merged on 27 November 2026 at `89e3f9705ca8c32f0df2d2d03c14d1b5642a594c`. Desktop shell plan for the existing Web build. See [W86 desktop shell](W86-DESKTOP-SHELL.md). | Merging the plan does not deploy a launcher or change the live World updater. The shell follows save format 37 and does not bump it. |
| W87 | PR #183 merged. Keyboard paths, readable focus and standard gamepads. The control hint and Controller settings stay under the header. See [W87 guide](W87-CONTROLLER-ACCESS.md). | Merged. No deployment and no save-format bump. |
| W88 | PR #184 merged on 27 November 2026 at `7f74df65`. Cross-device save choices. PR #187 merged at `cd8d70d` and applies the idempotent column upgrade at boot. See [W88 guide](W88-CROSS-DEVICE-SAVES.md). | No production deployment and no automatic merge with World saves. |
| W89 | PR #189 merged at `4a3790ad`. Offline progress: gathering and an armed Offline Journey share one stage-scaled away cap. Save format stays 37. Steam was skipped. See [W89 offline progress](W89-OFFLINE-PROGRESS.md). | No deployment from this note, no server-settled claims and no save-format bump. |
| W90 | Verdant Expanse demo candidate through stage 10. See [W90 guide](W90-DEMO-CANDIDATE.md). | Separate demo build. Stage 10 stays capped. Save format stays 37. No store page and no production deploy. |
| W91–W100 | Endgame, then performance, onboarding, persistence and conditional 1.0 readiness. Steam publication stays a W100 gate. | Planned, not implemented or scheduled by this status update. |

The approved **Stone & Wild** design is live through PRs #171 and #172 at `bf4603ded2eb09a3733cdaf84dd1f0ebfd3cfc7e`. The first pass covers the shared theme/navigation, Sanctuary gallery and individual dossiers, DNA Lab, seven approved portraits and selected encounter artwork. The W82.2 batch continues with Operations, Armoury, Journey milestones/settings and Sanctuary habitats; see [fieldwork UI scope and gates](STONE-WILD-FIELDWORK-UI.md). These interface passes do not advance the numbered seasonal roadmap or launch a season. Further activity layouts and artwork remain ongoing.

## Milestone scope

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
| W86 | Desktop / Steam shell | Audit the existing unified launcher; reuse it where suitable, preserve browser access. See [W86 desktop shell](W86-DESKTOP-SHELL.md). |
| W87 | Controller access | Keyboard and controller paths, readable focus and supported screen sizes. The hint stays under the header. See [W87 guide](W87-CONTROLLER-ACCESS.md). |
| W88 | Cross-device saves | Explicit conflict handling and account linking; no automatic merge with World saves. The boot migration from PR #187 is in the base. Merged at `7f74df65`. See [W88 guide](W88-CROSS-DEVICE-SAVES.md). |
| W89 | Offline progress | One shared away cap for gathering and an armed Offline Journey. It grows with campaign stage and is never paid. Steam was skipped. Save format stays 37. See [W89 offline progress](W89-OFFLINE-PROGRESS.md). |
| W90 | Demo candidate | Separate build: one Verdant Expanse trail through stage 10, with guest play, sign-in and the existing save choice. Offline Journey cannot be armed, settled or collected in the demo. Save format stays 37. See [W90 guide](W90-DEMO-CANDIDATE.md). |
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

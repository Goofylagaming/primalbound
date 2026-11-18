# W82.2 — Stone & Wild fieldwork, gear and habitats

This second interface pass builds directly on the live Web release `bf4603ded2eb09a3733cdaf84dd1f0ebfd3cfc7e`. The first Stone & Wild pass is live through PRs #171 and #172. The numbered feature roadmap remains at W82; W83 authenticated event administration is a separate future batch. No season is scheduled or launched by these interface changes.

## Included screens

### Operations

The eight existing sections remain available through the field journal and phone section picker. The planning screen adds a portrait crew browser, explicit route/crew/review steps and a dispatch sheet showing the actual supplies, balances, formation, encounters and rare-specimen chance. It retains 24-item browsing, search, filters, crew ordering and all route/research locks.

An active operation displays the crew recorded at dispatch, its route progress and held cargo. Ready and interrupted routes keep their existing extraction rules. A visible return action leads back to the active operation from the other sections. Reading or configuring the page does not dispatch a crew or award cargo.

### Armoury

The five existing workspaces remain: Loadout & Inventory, Set Field Guide, Saved equipment builds, Gear Forge and Bulk breakdown. The selected companion's larger portrait sits beside their real equipment contribution and visible individual record ID. The displayed pack and other-companion search retain exact individual selection. The loadout, inventory and item-comparison areas have in-page links, focusable targets and phone layouts.

Existing equipment filtering, sorting, 24-item pagination, item protection, set-loss confirmation, upgrades, breakdown, saved builds and forge reviews use the original callbacks. Choosing a displayed pack does not switch the active battle party. No equipment costs or stats change in this pass.

### Journey

Open Expedition Journal, then Journey milestones. The view now presents earned progress, ready/in-progress/claimed totals, current or pinned goal, chapter counts and clearer reward cards. On phones, a labelled chapter picker provides all ten chapters. Show this milestone reveals the matching goal, scrolls to it and moves keyboard focus. All 45 existing goals, individual and bulk claims, pinning and activity links remain available.

Under Expedition → Journey settings, profile preview, live progression rules, pack/supply stops, saved setups and Offline Journey controls are distinct sections. Profile previews do not mutate saves; applying them retains the existing rules. Prepared runs still lock their rules. The elapsed time display is an allowance capped at 20 fights, not a promise of victories; stop rules and results determine completion. Optional equipment and paid Growth automation remains a separate opt-in section.

### Sanctuary habitats

Open Sanctuary → Habitats. All five habitats and the Unassigned group show available resident counts. Portrait cards preserve family grouping and display exact individual IDs; assignment controls reference those IDs for screen readers. Search matches names, species and individual records. A bounded browser displays up to 24 residents per page, including families split across pages without omitting members.

Available reserves retain the original eligibility rules. Assignments stay saved while companions deploy, travel or retire. Three available residents unlock each existing decoration permanently; the display distinguishes current residents from decorations already earned. Successful moves announce the result and return keyboard focus to the remaining resident list. Failed actions keep the original saved state and report the failure.

## Implementation boundaries

Changes are limited to the existing activity components and four scoped lazy-loaded stylesheets. There are no new dependencies, generated paintings, routes, gameplay rules, economy changes or save-format changes. Save format 34 and the existing account/cloud-save flow remain in place. Artwork reuses the previously approved seven paintings and catalog fallbacks, using `speciesId || id`; actions use the owned companion's `id`.

## Verification and release

The native Stone & Wild suite includes seven new scenarios on desktop Chromium and 390px/320px WebKit, alongside the eight first-pass scenarios: 45 cases in total. New scenarios cover exact crew identity and dispatch costs, ready/interrupted cargo extraction once, same-name Armoury actions and upgrade costs, one-time Journey claims and focus, profile/offline locks, and habitat search/pagination/family/decoration persistence. Guest fixtures are isolated and the server is mounted under `/web/`. Browser requests to other origins are blocked.

The full Web and server regression suites, production Vite build, unchanged 450,000 raw / 148,000 gzip startup JavaScript limits, reviewed note fingerprint, retained W61–W82/community browser suite and isolated PostgreSQL gate remain required. Production availability checks retain every previous feature marker and add this pass's semantic markers. Exact tested commits, logs and screenshots belong to the private candidate PR and CI artifacts.

The release targets `ai/primalbound-independent-web` directly. Both game services deploy automatically from that branch. Player notes and the public guide must match the verified batch; the normal HerbyBot publisher performs its existing availability and duplicate checks. Release completion requires matching published builds and a saved visible announcement receipt.

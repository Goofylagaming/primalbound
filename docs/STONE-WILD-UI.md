# Stone & Wild — first game integration

This first integration brings the approved painted field-journal interface into Primalbound Web. W82 Season Challenges shipped separately on 18 November 2026 at `22fca6ae6ae9a8a9755440d2c7949ad4ae209e1c`. The UI initially landed on a private branch through PR #170; PR #171 promoted it to the actual Web release branch. PR #172 aligned production verification with the new interface. Both game services and all four public game addresses were verified at `bf4603ded2eb09a3733cdaf84dd1f0ebfd3cfc7e`, with one five-bullet UI announcement saved by the normal HerbyBot publisher. W82 and this UI have separate notes. The next pass is documented in [W82.2 fieldwork, gear and habitats](STONE-WILD-FIELDWORK-UI.md).

## Included in this pass

- Shared forest, bone, parchment, amber and teal palette; Georgia headings and Trebuchet body text; carved panel styling and visible keyboard focus.
- An immediate 74px desktop primary rail, responsive phone navigation, and a complete activity drawer. All 23 canonical route IDs, accessible names and readiness badges remain available. The secondary drawer's content is lazy loaded; its close control, keyboard handling and recoverable loading/error states render immediately.
- Sanctuary portrait cards and larger owned-companion dossiers. Search, filters, sorting, 24-creature pagination, mission and habitat views, favourite, rename, growth, training, talents, family, behaviour, bonds, history and retirement retain their existing state and callbacks.
- DNA Lab blueprint browser, large artwork, canonical lineage, base stats, signature ability, real DNA/material requirements and evolution controls. All six blueprints remain available; full-size artwork opens in a keyboard-accessible dialog.
- Selected encounter art and mutant battle art use a dedicated hybrid portrait when available. Existing composite artwork remains available for the other hybrids.

## Approved artwork

The seven WebP files are copied byte-for-byte from the approved preview's optimized artwork. `web/public/art/stone-wild/manifest.json` records their size and SHA-256. They total 437,246 bytes and are served from relative local asset paths, including under `/web/`.

| Asset | Canonical species ID | Matching mutant ID |
|---|---|---|
| raptor.webp | raptor | — |
| trike.webp | tri | — |
| anky.webp | anky | — |
| veilstalker.webp | hybrid-apex-chimera | apex-chimera |
| tidefang.webp | hybrid-abyss-splicer | abyss-splicer |
| ironhide.webp | hybrid-ironjaw | ironjaw |
| bicephalon.webp | hybrid-twin-rex | twin-rex |

Nightfall and Frostbane keep their existing composite artwork. Preview-only sample names, stats, costs, routes and countdowns are not game data. The game catalog remains authoritative, including Bicephalon's Apex role.

## State and accessibility boundaries

An owned companion's `dino.id` remains the selection and mutation target; `speciesId || id` selects art. Multiple offspring with the same species or name remain separate individuals. UI rendering does not change resources, progression, save schemas or economy rules. W82's existing save format 34 is retained.

The activity drawer hides and makes the primary rail inert, makes the main content inert, traps focus while open, restores the invoking control on close, and preserves Escape/backdrop dismissal. Its immediate fallback remains dismissible when the secondary chunk cannot load. DNA artwork uses a native modal dialog. Navigation and artwork close when an account or battle modal opens, preventing competing focus/scroll managers. Existing hidden workspace and history sections remain hidden. Motion is reduced when the user requests it.

## Verification gates

The review candidate runs the normal full Web/server regression and production build, unchanged 450,000 raw / 148,000 gzip startup JavaScript limits, and reviewed patch-note fingerprint verification. Focused tests cover dedicated artwork mappings, binary integrity, hybrid fallbacks and encounter selection.

`web/scripts/stone-wild-browser-acceptance.mjs` exercises disposable guest saves against the mounted server on native desktop Chromium and 390px/320px WebKit. It checks actual loaded images, real evolution deductions, owned-instance selection, bounded collection browsing, modal/navigation keyboard behavior, viewport containment and screenshots.

The retained W61–W82/community acceptance workflow also runs against this exact source, including real isolated PostgreSQL integration. CI has read-only repository permissions and uses isolated local services; it does not deploy or alter production accounts. Current results, tested commit and private screenshot evidence are recorded in the candidate PR.

## Remaining design work

This is the first integration pass. The other activities inherit shared styling and the new navigation but retain their existing page structure. The W82.2 batch applies this direction to Operations, Journey milestones/settings, equipment and habitats; see [second-pass scope](STONE-WILD-FIELDWORK-UI.md). Other activity layouts and additional artwork remain future work. Additional species and hybrid paintings remain separate asset work. Production release follows the normal verified batch, matching guide, coordinated server rollout and availability/announcement checks in `AGENTS.md`.

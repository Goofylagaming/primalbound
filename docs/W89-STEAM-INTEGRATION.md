Steam integration was skipped. W89 on the roadmap is now offline progress. See [W89 offline progress](W89-OFFLINE-PROGRESS.md). This note remains the achievement catalogue.

# W89 candidate — Steam integration

Private draft. This milestone audits what Steam can honestly do for a web-technology game in a Windows shell, defines achievement and identity plans from data the game already stores, and isolates a desktop adapter so the browser build never loads it.

It does not pay the Steam Direct fee, create a Steamworks account, add an App ID or publisher key, change gameplay, pay rewards, deploy, or publish. Save format stays **37**. The browser gameplay bundle is unchanged, so player patch notes are not restamped.

W86 has since merged onto this branch. Its shell contract is `web/src/desktopShell.js`: the existing PB-U01 WebView2 menu, with Electron and Tauri rejected. That contract sets `nativeBridge: false` and `steam: false`, and it refuses `steam-login`. W88 owns cross-device save conflicts. W100 still treats Steam publication as conditional on platform, commercial and acceptance gates.

## What the current game already is

Primalbound Web is a Vite and React game. Accounts are a username and a password of at least 12 characters. The account server stores `pb_users`, `pb_sessions` and revisioned `pb_saves`. A stale write returns HTTP 409. There is no email address and no Steam column. The server readme already says this preview does not link Steam.

The same repository also contains the native Unreal project described in the root readme. That is a separate World save. This milestone does not read it, write it, or merge it into an account save.

The web tree still has no Electron or Tauri project. W86 records the Windows host on the World launcher line and keeps this web build as the page that host opens. Weather labels such as "Steam Drift" and "Steam Rain" are regional-condition names. They are not Steamworks references, and the production-bundle check allows them.

## Capability audit

Steamworks is a native Windows library. A normal browser page cannot call it. Anything below works only after W86 hosts the existing web build in a desktop process with Steam running. When Steam is absent, the game keeps the current browser behaviour.

| Feature | Fit for this game | This draft |
|---|---|---|
| Achievements | A good fit for the Windows shell. Unlock rules can be derived from Journey, the collection and the companion chronicle. The Steam overlay popup is optional; the client still records an achievement if the overlay fails. API names become permanent once they are registered in Steamworks. | 56 ids, evaluated locally. Nothing is registered. |
| Steam Cloud | A poor fit beside the account save. Auto-Cloud copies files for one Steam user. Primalbound already has the device save, the revisioned account save, local backups and on-server history. A third writer can overwrite a newer account revision. | Leave Steam Cloud off. Do not point it at the account save or a World save. |
| Overlay | Unreliable for a web view. Electron's Chromium and Tauri's WebView2 have both missed the overlay hook, stolen focus, or broken input. Play must not depend on it. | Best-effort only. No gameplay UI in the overlay. |
| Identity and auth tickets | A Steam session ticket can be checked by our server with the Steam Web API. That can link a SteamID64 to an existing Primalbound account. The ticket expires, and the id claimed by the client is not proof. The publisher web API key must never ship in the client. | Policy only. No ticket endpoint, key, App ID, or database column. |
| Rich presence | Cosmetic status text in the Steam client. It needs approved copy and must not include account or save details. | Stub accepts a short string and does not read the save. Leave it unused until copy is approved. |

### Shell choice after W86

W86 rejected Electron and Tauri, so `steamworks.js`, `greenworks` and a Tauri Rust crate are not the path for this shell. The remaining place for Steamworks is the existing Windows launcher process, beside the WebView2 view, using the Steamworks redistributable. The page itself stays a normal browser build.

`web/src/desktopShell.js` does not import the adapter. It has no native bridge, and it refuses a Steam sign-in. A later launcher change can pass a bridge into `createDesktopPlatform` from that process. The bridge shape is `ready`, `setAchievements`, `setPresence` and `currentUser`. No method receives the save, an App ID, or a key. Until that launcher change exists, the adapter stays unwired and Steam-absent behaviour is the one under test.

### Risks carried forward

- The US$100 Steam Direct fee is unpaid. There is no App ID. Publishing remains a W100 decision.
- Achievement API names should be treated as permanent.
- A native store failure must not reject a save or stop the page. The adapter boundary catches those failures.
- Steam Cloud plus the account save is a double-write. Leave Steam Cloud off unless Josh chooses otherwise.
- A client-supplied Steam id must not sign a player in.
- Linking Steam must not copy an account save or merge a World save. W88 still decides a cross-device conflict.

## Adapter design

`createPlatform()` in `web/src/platform/index.js` returns the web no-op adapter. The desktop stub is loaded only when the caller passes `platform: 'steam'` or the build flag `VITE_PRIMALBOUND_PLATFORM=steam`, and also passes `loadAdapter`. With no loader, a steam flag still returns the web adapter. `web/src/main.jsx` does not import this module. The browser entry graph contains no `src/platform/` file, so `vite build` does not ship it.

`web/src/platform/desktopHook.js` is the only module that imports the steam stub. The Windows launcher, not the web page and not `desktopShell.js`, is the caller:

```js
import {createDesktopPlatform} from './platform/desktopHook.js';
const platform = await createDesktopPlatform(bridge);
```

That import stays out of `main.jsx`, `App.jsx`, `vite.config.js` and `desktopShell.js`. The browser production build stays `index.html`. The production web build scans `dist/` and fails if a store marker or `src/platform/` path appears. `npm run build` runs that scan after the bundle budget check, then the release-note fingerprint, then the W86 shell packager.

The public methods are `ready`, `syncAchievements(save)`, `setPresence(text)` and `currentIdentity()`. `syncAchievements` derives ids first, then passes only that id list to the inner adapter. A throw becomes `{ok:false, delivered:false}` and still returns the local unlock list. The save object is not passed through and is not modified. `currentIdentity()` always returns `linked: false` in this milestone. A bridge that claims the account is linked cannot make that true. The stub throws if it is given an App ID, and the selector then falls back to the web adapter. With no bridge, `ready()` is false and nothing is delivered.

A second successful sync sends only ids that this adapter instance has not already handed to the bridge. Steam unlocks are themselves idempotent, so a new shell process may send the full set again.

## Achievement plan

There are **56** proposed API ids: **38** Journey milestones, **7** collection goals and **11** companion-chronicle accolades. Thresholds are the existing Journey rules and `ACCOLADES`. Evaluating a save does not call `observeJourney` or `claimJourney`, and it does not pay Bones, Prime Essence or Shards.

An id unlocks when either condition is true:

1. The current `journeyStats` value for that metric is at least the existing target.
2. `journey.earned` or `journey.claimed` already contains the Journey id. A goal that was earned and later drops below its stat stays unlocked. This matches the current Journey ledger.

Chronicle ids do not use the Journey ledger. They unlock when any `companionChronicle.records` entry meets the existing accolade, using the same safe-integer count as `earnedAccolades`. A string or fractional count does not qualify. The chronicle is not written.

Cleared campaign stages are `stage - 1`, never below 0, capped at 10,000. That is the same value Journey already uses. The other metrics are the existing Journey stats: victories, distinct owned species, distinct owned hybrids, full growth, hatchling ids, gathering actions, Outpost skill level, crafted items, equipment level, gear locks, dungeon clears, biomes with a titan clear, full three-piece sets, Ancient Rift depth, mastery-win counts, habitat decorations, hatchery total and bred generation.

The same display name can be two records. `pb_milestone_titan_slayer` is a biome titan clear. `pb_chronicle_titan_slayer` is one companion's titan deeds. `pb_chronicle_pathfinder` is the companion accolade. It is not the Season Zero title `season-zero-pathfinder`.

The trophy hall is not copied into this list. It already displays 10 campaign banners, 30 dungeon seals, 20 biome titans, 5 ancient crests, 5 Prime Trials, 5 frontier marks, 5 challenge medals and the 11 companion honours. Adding one Steam achievement per exhibit would freeze a much larger set of permanent names. Those exhibits can be added later without a save migration, because they read fields the save already has. They are listed under the decisions below.

### Milestones

| API id | In-game name | Unlock |
|---|---|---|
| `pb_milestone_first_trail` | First Trail | Cleared stages ≥ 10, or Journey `first-trail` |
| `pb_milestone_beyond_canopy` | Beyond the Canopy | Cleared stages ≥ 50, or Journey `beyond-canopy` |
| `pb_milestone_long_road` | The Long Road | Cleared stages ≥ 250, or Journey `long-road` |
| `pb_milestone_expedition_veteran` | Expedition Veteran | Cleared stages ≥ 1,000, or Journey `expedition-veteran` |
| `pb_milestone_horizon_seeker` | Horizon Seeker | Cleared stages ≥ 5,000, or Journey `horizon-seeker` |
| `pb_milestone_wildlands_legend` | Wildlands Legend | Cleared stages ≥ 10,000, or Journey `wildlands-legend` |
| `pb_milestone_fully_grown` | Room to Grow | Full-growth companions ≥ 1, or Journey `fully-grown` |
| `pb_milestone_grown_pack` | A Grown Pack | Full-growth companions ≥ 3, or Journey `grown-pack` |
| `pb_milestone_first_hatchling` | A New Beginning | Owned hatchlings ≥ 1, or Journey `first-hatchling` |
| `pb_milestone_field_apprentice` | Field Apprentice | Gathering actions ≥ 50, or Journey `field-apprentice` |
| `pb_milestone_steady_hands` | Steady Hands | Gathering actions ≥ 250, or Journey `steady-hands` |
| `pb_milestone_seasoned_gatherer` | Seasoned Gatherer | Gathering actions ≥ 1,000, or Journey `seasoned-gatherer` |
| `pb_milestone_skill_ten` | Know Your Craft | Highest Outpost skill ≥ 10, or Journey `skill-ten` |
| `pb_milestone_skill_twenty_five` | Outpost Specialist | Highest Outpost skill ≥ 25, or Journey `skill-twenty-five` |
| `pb_milestone_skill_fifty` | Master of the Outpost | Highest Outpost skill ≥ 50, or Journey `skill-fifty` |
| `pb_milestone_first_order` | Made by Hand | Crafted items ≥ 1, or Journey `first-order` |
| `pb_milestone_working_workshop` | A Working Workshop | Crafted items ≥ 10, or Journey `working-workshop` |
| `pb_milestone_outpost_supplier` | Outpost Supplier | Crafted items ≥ 50, or Journey `outpost-supplier` |
| `pb_milestone_honed_gear` | A Sharper Edge | Equipment level ≥ 5, or Journey `honed-gear` |
| `pb_milestone_masterwork` | Masterwork | Equipment level ≥ 10, or Journey `masterwork` |
| `pb_milestone_careful_keeper` | Careful Keeper | Locked equipment ≥ 3, or Journey `careful-keeper` |
| `pb_milestone_battle_tested` | Battle Tested | Campaign victories ≥ 100, or Journey `battle-tested` |
| `pb_milestone_dungeon_delver` | Dungeon Delver | Dungeon clears ≥ 5, or Journey `dungeon-delver` |
| `pb_milestone_titan_slayer` | Titan Slayer | Biomes with a titan clear ≥ 1, or Journey `titan-slayer` |
| `pb_milestone_titan_tracker` | Titan Tracker | Biomes with a titan clear ≥ 5, or Journey `titan-tracker` |
| `pb_milestone_complete_set` | The Whole Set | Full three-piece sets ≥ 1, or Journey `complete-set` |
| `pb_milestone_legacy_two_expeditions` | Beyond Two Horizons | Cleared stages ≥ 2,000, or Journey `legacy-two-expeditions` |
| `pb_milestone_legacy_thousand_wins` | A Thousand Victories | Campaign victories ≥ 1,000, or Journey `legacy-thousand-wins` |
| `pb_milestone_legacy_rift_ten` | Rift Wayfinder | Ancient Rift best depth ≥ 10, or Journey `legacy-rift-ten` |
| `pb_milestone_mastery_first_tracker` | Know a Companion | Species with 10 mastery wins ≥ 1, or Journey `mastery-first-tracker` |
| `pb_milestone_mastery_three_veterans` | Veteran Variety | Species with 50 mastery wins ≥ 3, or Journey `mastery-three-veterans` |
| `pb_milestone_mastery_first_legend` | One Species, One Legend | Species with 250 mastery wins ≥ 1, or Journey `mastery-first-legend` |
| `pb_milestone_habitat_first_decoration` | Make a Home | Decorated habitats ≥ 1, or Journey `habitat-first-decoration` |
| `pb_milestone_habitat_three_decorations` | A Welcoming Sanctuary | Decorated habitats ≥ 3, or Journey `habitat-three-decorations` |
| `pb_milestone_habitat_all_decorations` | Five Habitats, One Home | Decorated habitats ≥ 5, or Journey `habitat-all-decorations` |
| `pb_milestone_lineage_five_hatches` | A Growing Family | Recorded hatchlings ≥ 5, or Journey `lineage-five-hatches` |
| `pb_milestone_lineage_third_generation` | The Third Generation | Bred generation ≥ 3, or Journey `lineage-third-generation` |
| `pb_milestone_lineage_twenty_hatches` | Experienced Breeder | Recorded hatchlings ≥ 20, or Journey `lineage-twenty-hatches` |

### Collection

These seven Journey goals are the collection. Species counts treat duplicates as one. Hybrids are owned ids that start with `hybrid-`.

| API id | In-game name | Unlock |
|---|---|---|
| `pb_collection_new_faces` | New Faces | Distinct owned species ≥ 5, or Journey `new-faces` |
| `pb_collection_sanctuary_keeper` | Sanctuary Keeper | Distinct owned species ≥ 15, or Journey `sanctuary-keeper` |
| `pb_collection_living_collection` | A Living Collection | Distinct owned species ≥ 30, or Journey `living-collection` |
| `pb_collection_anomaly_ally` | An Unlikely Ally | Distinct owned hybrids ≥ 1, or Journey `anomaly-ally` |
| `pb_collection_collection_fifty_species` | Fifty Discoveries | Distinct owned species ≥ 50, or Journey `collection-fifty-species` |
| `pb_collection_collection_hundred_species` | A Hundred Discoveries | Distinct owned species ≥ 100, or Journey `collection-hundred-species` |
| `pb_collection_collection_six_hybrids` | Anomaly Archivist | Distinct owned hybrids ≥ 6, or Journey `collection-six-hybrids` |

### Chronicle

| API id | Accolade | Unlock |
|---|---|---|
| `pb_chronicle_trail_companion` | Trail Companion | A companion record has `campaign` ≥ 1 |
| `pb_chronicle_trailblazer` | Trailblazer | A companion record has `campaign` ≥ 50 |
| `pb_chronicle_guardian_veteran` | Guardian Veteran | A companion record has `guardians` ≥ 10 |
| `pb_chronicle_seasoned_scout` | Seasoned Scout | A companion record has `sweeps` ≥ 100 |
| `pb_chronicle_pathfinder` | Pathfinder | A companion record has `missions` ≥ 5 |
| `pb_chronicle_field_researcher` | Field Researcher | A companion record has `routes` ≥ 5 |
| `pb_chronicle_delver` | Delver | A companion record has `dungeons` ≥ 5 |
| `pb_chronicle_ancient_witness` | Ancient Witness | A companion record has `ancients` ≥ 1 |
| `pb_chronicle_prime_challenger` | Prime Challenger | A companion record has `trials` ≥ 1 |
| `pb_chronicle_frontier_pioneer` | Frontier Pioneer | A companion record has `frontier` ≥ 1 |
| `pb_chronicle_titan_slayer` | Titan Slayer | A companion record has `titans` ≥ 1 |

The catalogue in `web/src/platform/achievements.js` is the source of truth. The same save always returns the same ids, in this order. A broken stat read does not discard a valid Journey ledger entry, and it does not throw into the game.

## Identity plan

Linking is an explicit account action between one signed-in Primalbound user and one Steam user. It is not a sign-in replacement, and it is not a save migration.

1. Steam absent, or the id is not a 17-digit string: do nothing. Numeric ids are rejected so a rounded value cannot be stored. The existing username and password session continues.
2. A Steam id with no signed-in account: refuse. Do not create an account from Steam and do not attach the device save to a new user.
3. The account is already linked to a different Steam id: refuse. This milestone has no unlink flow.
4. The account is already linked to this same Steam id: leave the link as it is. Do not copy either save.
5. Otherwise the signed-in player may confirm the link. World saves and account saves stay where they are.

`reviewSteamLink` encodes that policy. Every result has `copySaves: false`, `mergeWorld: false` and `worldSave: 'unchanged'`, including when the caller asks for a merge. A future server is the only place that may store the link, and only after it has verified a Steam session ticket with the publisher web API. That key stays on the server. No endpoint or schema change is included here.

W88 remains responsible for showing a conflict when two device copies disagree. A Steam link must not pick a winner, and it must not merge the Unreal World save into the web account save.

## Where W86 plugs the adapter in

W86's web contract is already on this branch. `desktopShellPlan()` reports `steamIntegrated: false`, and `webLauncherEntry()` sets `nativeBridge: false` and `steam: false`. The plug-in is the Windows launcher that hosts WebView2, described in `docs/W86-DESKTOP-SHELL.md`. It is not an import inside the page.

1. Leave `web/src/main.jsx`, `web/vite.config.js` and `web/src/desktopShell.js` free of `desktopHook.js` and `steamAdapter.js`. An import there fails the entry-graph test and the production bundle scan.
2. In the launcher process, after the WebView2 window exists, build the bridge. Do not put an App ID or a publisher key on it.
3. Call `createDesktopPlatform(bridge)` from `web/src/platform/desktopHook.js` in that process only.
4. If `ready()` is false, skip store calls. The page keeps playing.
5. After a save transition the game already performs, call `platform.syncAchievements(save)`. Discard the result. Do not write it into the save and do not claim Journey rewards.
6. Keep rich presence unused until its copy is approved.
7. Do not enable Steam Auto-Cloud in the shell packaging. W86 already keeps World saves and the World updater outside this package.

## Verification

`web/tests/achievements.test.mjs` checks the 56 ids against Journey and the chronicle, then evaluates the fixture saves in `web/tests/fixtures/w89-achievement-saves.json` plus a live starter save. Each run is repeated. The save bytes and Bones stay put. Format 36 fixture saves stay on format 36, and the live starter stays on format 37.

`web/tests/platformAdapter.test.mjs` checks the web default, a steam flag with no loader, Steam absent, a refused App ID, bridge throws, idempotent delivery, and a bridge that cannot mark the account linked. It also checks that `reviewSteamLink` never copies or merges saves.

`web/tests/steamBundle.test.mjs` walks the browser module graph from `web/index.html` and asserts it never reaches `src/platform/`. The bundle scanner rejects store markers and accepts the existing "Steam Drift" and "Steam Rain" weather labels. `npm run build` runs `node scripts/assert-no-steam-bundle.mjs` on `dist/` after the bundle budget check.

No production account, database, Render service, Steamworks login, or fee is used.

## Decisions for Josh

1. When, if ever, to pay the US$100 Steam Direct fee. This draft does not pay it. W100 still needs the platform, commercial and acceptance gates before publication.
2. Steam Cloud. The recommendation is off: keep Primalbound account saves as the cross-device copy, and keep World saves separate. W88 still owns the conflict screen.
3. W86 has chosen the PB-U01 WebView2 launcher and rejected Electron and Tauri. The remaining choice is whether a later launcher build adds a bridge that calls `createDesktopPlatform`, or Steam stays outside the shell. `steamworks.js` and the Tauri crate are no longer candidates for this host.
4. Whether all 56 API ids are the public set, or a shorter one. Registered names should be treated as permanent.
5. Whether any trophy-hall exhibits should be added before names are registered. They are not in the 56.
6. The overlay is best-effort and never required for play. Confirm that this stays the rule.
7. Rich presence stays off until the status lines are written.
8. Identity stays an explicit, server-verified link from one Steam user to one existing account. No client-trusted Steam id, no automatic save copy, and no merge with World saves. Confirm that before any database column is added.
9. No real App ID or publisher key is added to the repository.

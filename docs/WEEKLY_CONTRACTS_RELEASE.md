# Weekly Field Contracts — 21 October 2026

Built on Equipment Sets release `79d36894d18dab41ddf98d89e3189c3c9e2e7355`, not either superseded Skills implementation. No existing game or account system is replaced.

## Gameplay

A new Field Contracts activity combines the three existing daily missions with six weekly objectives: 30 campaign victories, six campaign guardians, 180 gathered actions, ten collected crafted items or upgrade tiers, two hatched companions, and three mutant guardians. Successful campaign replays and stamina sweeps count as victories; boss and mutant tags also count toward their respective objectives. Dungeons/Titans do not count as campaign wins. Anomaly Patrol needs Tier 2 access; the bonus cache can be earned without it or breeding.

Each weekly contract has an explicit Bones, Prime Essence and Mutation Shard reward. Rewards scale linearly by Expedition Tier 1–10, frozen when the week is initialised. Claim any four different weekly contracts to unlock one extra supply cache. Claiming the cache does not consume inventory space. Regular claims support an atomic Claim ready action. Neither claim operation pays twice; stale confirmations from a different week are rejected.

Weeks reset Monday at 00:00 UTC. The board shows the date range, countdown, progress bars, ready/claimed filters, activity shortcuts, reward amounts and the previous saved week's summary. The Outpost includes a weekly progress shortcut; the navigation badge includes ready daily/weekly rewards and a ready cache.

Progress starts with this update, not with existing lifetime wins or resource balances. Gathering and crafting retain normal output and skill XP. Weekly gathering credit uses the actual completion time of each cycle within the existing eight-hour offline window, including saved partial cycles; earlier-week cycles do not count toward the new week. Crafting credits only successfully collected outputs and uses each unit's completion time, so leaving an old completed order uncollected cannot move its weekly credit into a later week. Cancelled or capacity-blocked orders grant no weekly credit. Eggs count when successfully hatched, not when breeding starts.

## Save compatibility and safeguards

One optional `weeklyContracts` field is added to existing version-7 saves. The current `campSkills` / `workshop` fields, recipes, jobs, tonic cooldowns, equipment, set effects, gear locks, dinosaurs, campaign stage and account settings are preserved. No database migration, credentials change, new service or direct edit to a player's save is required.

The most recent saved week never rewinds after an ordinary backward clock adjustment, preserving claim receipts. This is client-side single-player logic and not protection against manually modified saves or server-authoritative multiplayer anti-cheat. Unclaimed weekly rewards expire at rollover; awarded resources remain in the player's balance. Cloud compatibility is covered by the existing save validator and JSON round-trip tests, not by signing into a real player's account.

## Validation

199 game/domain tests pass (175 existing plus 24 weekly regression tests). The new tests cover UTC/year boundaries, migration, fixed-tier rewards, atomic and repeat claims, cache prerequisites, week rollover, stale confirmations, clock rollback, resource overflow, campaign sweeps, full inventories, offline cycle attribution, cancelled/completed orders, hatching and cloud-validator acceptance. Seven account-core tests pass locally. The full server suite and production deployment checks run in CI/Render before promotion is reported complete.

Production Vite build passes. Browser checks use the compiled JS/CSS and synthetic saves; external fonts and artwork are unavailable locally. No production user's save is used. Chromium checked the compiled application at 1440, 820, 390 and 360 pixel widths, with no document overflow or runtime page errors. Interaction checks covered single claims, atomic bulk claims, the cache, filters, locked/early objectives, reload persistence and mobile navigation. All claim controls use the real game reducers; storage and account responses were test doubles. Live deployment results are reported separately.

## Not in this release

No human-character conversion, new portrait batch, breeding rework, rotating weekly rule modifiers, multiplayer clans or paid services. The existing Floot application migration remains paused.

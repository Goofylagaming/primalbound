# Sanctuary Missions v2, Lineage Tools & Guardian Balance — 24 October 2026

Base: Crafting Queue / Creature Codex release `fa75008c9c6f5917541bf651fbe1e7521011b04e`.

## Sanctuary Missions v2

Four long expedition routes join the original four assignments:

- Amber Trail Survey — 4 hours, stage 2,001, 10 completed missions.
- Ancient Quarry Expedition — 8 hours, stage 4,001, 20 completed missions.
- Riftwatch Patrol — 4 hours, stage 6,001, 35 completed missions.
- Prime Frontier Expedition — 8 hours, stage 8,001, 50 completed missions.

Existing four routes keep their durations and base rewards. Route mastery records successful collections per route. Five, fifteen and thirty collections unlock +5%, +10% and +15% future supply returns. Mastery is included only when a new assignment is dispatched; an active mission's reward remains fixed. No automatic repeats, permanent dinosaur loss, boss DNA, exclusive set loot or skill XP are introduced.

Old mission saves gain zero route mastery and keep active assignment IDs, timestamps and fixed bonuses.

## Hatchery lineage tools

The Hatchery now supports up to 12 favorite breeding dinosaurs. Favorites are a selection convenience only: no stat, gene, mutation or breeding odds change.

Hatched dinosaurs can open a family record showing saved parents, grandparents, siblings and offspring. Lineage is reconstructed from the stable parent IDs already stored on offspring, so renaming a dinosaur does not break its family tree. Legacy hatcheries gain an empty favorites list and keep eggs, cooldowns and total-hatched counters unchanged.

## Portrait batch 5

Ten additional original self-hosted field-guide portraits are added: Monolophosaurus, Duneback Ceratops, Pegomastax, Dodo, Moschops, Titanoboa, Megalania, Carbonemys, Sarcosuchus and Kaprosuchus.

## First campaign balance pass

Tier 1 is unchanged. In Expedition Tiers 2–10, non-mutant guardian gates now receive a deliberate power premium instead of inheriting the roughly one-percent boss bump produced by the previous high-tier formula. Standard guardians receive +18% power with +12% Bones and +10% Prime; non-mutant biome finals receive +28% power with +22% Bones and +15% Prime. Mutant guardian threat/reward multipliers are unchanged.

Training Grounds automatically uses the tuned encounter definitions, so the adjusted guardians can be rehearsed without spending stamina.

## Primalbound World parity list

**Must match**
- Reserve-companion expeditions with short and long routes.
- Route-specific mastery/proficiency from repeated successful expeditions.
- Favorite breeding stock.
- Stable lineage IDs with parents, siblings and descendants.
- Guardian encounters that feel materially stronger than normal fights and pay correspondingly better rewards.

**Good to add**
- Physical mission board at the Sanctuary/outpost.
- Companion expedition animations or return notifications.
- Family-tree journal screen with creature portraits.
- Long-range expedition unlocks tied to story regions.
- World guardian arenas using the same normal / guardian / mutant difficulty ladder.

**Web-only for now**
- Client-save mission timers and offline completion.
- The exact browser-side route mastery payout calculation.

No Primalbound World repository files are modified by this release.

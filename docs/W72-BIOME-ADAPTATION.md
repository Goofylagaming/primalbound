# W72.1 — Optional biome adaptation

Development candidate only; not a claim that W71–W80 is finished or live.

## Player flow

Open **Expedition Operations → Operations**. Choose a region, crew and supplies.
Either select **Biome adaptation · optional hazard** in Route condition, or open
**Compare generated routes → Prepare Adapted Trail**. The latter prepares an
Explore operation. Preparing never spends resources or reserves an expedition.

The displayed hazard adds a threat modifier and a Bones modifier. One companion
with the displayed species role reduces the hazard by **four percentage points**;
the matching supply kit reduces it by another four. Duplicate matching roles do
not stack. Type modifiers and the full field kit's existing 6% reduction apply
separately. Review the exact final encounter threat and all costs before dispatch.

| Hazard | Base threat | Bones modifier | Extra Herbs / Stone | Role counter | Kit counter |
|---|---:|---:|---:|---|---|
| Dense Cover | +16% | +10% | 1 / 0 | Scout | Survey |
| Scorching Ground | +20% | +12% | 1 / 1 | Support | Ration |
| Flooded Trail | +18% | +10% | 0 / 1 | Tank | Survey |
| Unstable Footing | +18% | +12% | 0 / 1 | Tank | Full field |
| Rift Interference | +20% | +14% | 1 / 1 | Debuffer | Full field |

These hazard costs are additional to the existing kit price and craftsmanship
discounts. A Full field kit still requires Craftsmanship I. No biome recipe,
research level or new paid currency is introduced.

The explicit twenty-region mapping is in `web/src/biomeAdaptation.js`. Forest,
Amber Temple and Ironroot use Dense Cover; Ashen, Obsidian, Sunfire, Bonegrave and
Sulfur use Scorching Ground; Delta, Coast, Mangroves, Abyss and Archipelago use
Flooded Trail; Frostfang, Caverns, Thunderhead and Celestial use Unstable Footing;
Eternal Prime Rift, Lunar Basin and Primordial Throne use Rift Interference.

## Frozen and compatible operation terms

**Dispatch Crew** uses the existing canonical review and deducts the displayed
resources once. It freezes encounters, bonuses, counters, kit and cargo. Later
crew levels, supplies, research and frontier changes do not rewrite that run.
Only cleared cargo pays out at extraction; retreat with no clears pays nothing.
An interrupted encounter cannot be replayed after loading. Earned cargo survives
and can be extracted once through the usual flow.

The optional version-1 biome receipt fits the existing operation record and is
retained by raw/compact format-32 saves and JSONB-style key reordering. No save
format bump, database migration, forced wipe or World-save change is needed.
Ordinary existing operations have no biome marker and retain their rules.

Battle start, result settlement, extraction and cloud validation reject missing
or inconsistent biome receipts and frozen cargo. The checksum is an integrity
check, **not** a secret signature or server-authoritative anti-cheat guarantee.
The existing browser-authoritative economy remains unsuitable as a trusted
source for future co-op or competitive contribution credits.

## Scope and acceptance

Native combined run **42737356355** passed **1,654 Web tests, 61 cloud tests and
118 browser cases** on source `7b1ba6235ef4690e62d8015c4502d7faf89a3d09`. It includes
20 itinerary, 39 biome and eight actual-combat/race tests; the normal production
build and original size budgets passed. Desktop Chromium and WebKit at 390px and
320px cover live counters, exact resource deduction, frozen terms after reload,
interrupted cargo, one-time extraction and narrow-screen layout. All 100 earlier
W61–W70 browser cases passed too. See `W71-W72-VERIFICATION.md` for evidence and
the remaining final-head/release gates.

This slice implements optional encounter threat/reward hazards and counters. It
does not add damage-over-time weather, positional terrain, mid-run path choices,
new seasonal events, shared accounts, clans or multiplayer.

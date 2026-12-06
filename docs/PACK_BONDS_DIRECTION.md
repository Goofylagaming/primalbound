# Next Companion Identity direction — Pack Bonds

Original design direction. A private W41 implementation is now under verification; see [PACK_BONDS_IMPLEMENTATION.md](PACK_BONDS_IMPLEMENTATION.md). It is not published. Source direction: [Future Feature Design Backlog, Arc 2](https://www.notion.so/40202d9e2f9d81f58177cd94acc78bae), plus the user's instruction to continue the Web roadmap and revisit late-game power needs. Names/history/talent builds and equipment loadouts already have separate verified candidates; they do not complete Pack Bonds.

## Why this direction

The earned-source all-stage audit found 200000/200000 prepared campaign wins without more natural/Prime Growth. It does not prove every formation or grind duration. Keep the existing caps and investigate actual counterexamples before adding more compulsory combat power. Bonds can make individual teams matter through shared field experience and optional discovery, without raising campaign enemy stats or making breeding a mandatory min-max exercise.

## Proposed player contract

- Record relationships between exact individual IDs, including distinct hatchlings. No inherited bond score, species-wide merging, paid shortcut, decay, real-time window, daily login requirement or retroactive inference from old wins/history.
- Each genuinely shared first campaign clear, successful full operation, full dungeon return or victorious Ancient collection may add one shared venture to each pair in the original participating crew. Include downed participants. Practice, sweeps, repeat campaign farming, empty/partial/failed operations, uncollected cargo and idle Sanctuary timers grant none. Single-member crews create no pairs.
- Proposed ranks: Familiar at 3 ventures, Trusted at 10, Bonded at 25. Cap stored ventures at 63. Existing bonds persist through Prime awakening, gear changes and talent respecs. Changing the active party never transfers or deletes relationships.
- Proposed benefit: the strongest eligible pair in a newly dispatched ordinary operation adds 1/2/3 rare-specimen percentage points at those ranks. Do not stack all three pairs; preserve the existing 42% final ceiling. Exclude Challenge and Prime Territory bonuses. No additional Attack, Health, Bones, DNA, exclusive gear or mandatory Ancient/Prime requirement.
- Explain the effect before confirmation and freeze the exact contributing pair/rank/benefit with new jobs. Old held jobs gain no benefit. Later bonding cannot reprice held jobs. Credit new shared ventures in the same successful collection transaction as rewards; rejected, duplicate or overflowing settlement changes neither.
- Show partners and next-rank progress within the existing companion profile, with a compact current-pack summary in the existing formation controls. Keep individual names/species readable and distinguish active partners from reserve relationships. Do not add a separate sidebar destination or hide records in an unbounded partner list.

## Bounded representation to validate

An unbounded pair-object map is unsuitable for the fixed cloud cap. Prototype a versioned member-ID table and one ASCII character per unordered pair, using a strict 64-character alphabet for 0–63 shared ventures. Index `(higher * (higher - 1) / 2 + lower)` preserves existing rows when new members append. Reject malformed alphabet, dimensions or duplicate member IDs as a whole; never reinterpret a reordered roster as different partners. Validate IDs against the current real roster. Normalization must be pure and preserve valid old relationships when roster ordering changes.

The earlier individual-ledger/Unicode-loadout prototype had 192 owned members and 182599 JSON bytes; adding a complete pair table measured 204441 bytes. That limited fixture is superseded by the broader W40.4 capacity probe in [PACK_BONDS_CAPACITY.md](PACK_BONDS_CAPACITY.md). Full inventory, fossil records, names and held jobs exceed the unchanged cloud cap with the original proposal. Do not treat the earlier measurement as readiness evidence. Save encoding and full persistence verification must precede production Bonds.

## Implementation and acceptance sequence

1. Freeze the contract against actual transaction paths and extend capacity tests before adding a schema. Preserve old saves, names, talents, gear loadouts, research and held snapshots; infer no prior bonds.
2. Add pure pair state/ranks and credit only from actual domain transactions. Distinguish a genuine first campaign clear using the pre-battle frontier, not a cosmetic field-history counter. Preserve stale/duplicate/clock/restore guards.
3. Add canonical, capped quote benefits and immutable snapshots without changing legacy unbonded route goldens. Prove that bonds earned by another crew or after dispatch cannot change held terms.
4. Add existing-profile/formation/quote UI, real beginning-pack play, distinct-offspring checks, exact reward rejection tests, actual battle/collection integration, separate-process clock reloads, full regression/build budgets and exact-commit CI. Write actual delivered notes and respect the release batch.

Unresolved readiness evidence must remain incomplete; this proposal does not mark the broader Companion Identity roadmap complete.

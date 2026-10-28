# Collection price-scale review

Prices were read from verified private game parent `6ccabe58846b0bda1e06bd5a87242935e3df19a3`, alongside its twenty earned full-campaign reports. The W41.12 recruitment fix changes transaction checks, not these prices. This is a catalog-price comparison, not a newly executed collection route.

The catalog has 172 creatures. A full 1→100 natural Growth schedule costs 544,500 Bones; 0→100 Prime Growth costs another 1,644,500 Bones, using the existing price functions. Prime awakening also needs 10 Essence and Prime Growth retains its Trial gates.

| Defined spending scenario | Bones |
| --- | ---: |
| Recruit every non-hybrid catalog creature except the three granted starters | 6,308,150 |
| Forge each of the six hybrids once | 43,680,000 |
| Train every catalog creature through natural and Prime Growth to 200% | 376,508,000 |
| Buy every facility tier | 24,700 |
| Breed one cohort of twenty offspring | 28,000 |
| Price twenty additional offspring Growth schedules from 1% to 200% | 43,780,000 |
| Upgrade one full 180-item maximum-storage inventory from +1 to +10 | 972,000 |
| Deliberately overcount every mutation on every catalog creature | 1,530,800 |
| Total scenario | 472,831,650 |

The earned campaign routes retain 136,146,535,193–136,147,343,178 Bones. The entire defined scenario is about **0.3473%** of the lowest remaining balance. It does not credit the three already trained starters, existing gear or compatible mutation limits; its mutation line overcounts mutually incompatible choices and the three-slot limit. This makes it a deliberately generous price-scale comparison, not an optimal shopping list or the maximum possible lifetime spend.

Repeatable breeding, replacement equipment and other repeated spending are unbounded and excluded. DNA is species/boss-specific; Shards, Essence, Herbs, Stone, skills, research, breeding compatibility, incubation/recovery and Prime Trial clears still have to be acquired or satisfied. The comparison does not grant them or establish their availability. It therefore cannot be presented as an immediately purchasable full collection.

The result confirms that Bones cease to be a strong gate for the specified completed-campaign route. It does not by itself prove that the wider economy is broken or justify a reward reduction, price increase, new currency or mandatory sink. Next economy work should examine when non-Bone gates constrain collection and whether optional endgame goals provide worthwhile decisions. Existing rewards, prices and Growth caps remain unchanged.

The local evidence is `.release-evidence/catalog-cost-review.json` beside the archived collection analysis, with per-species recruitment, hybrid DNA/Shard costs and facility tier data. The source functions are `recruitCost`, `growthCost`, `primeGrowthCost`, `hybridCost`, the facility/mutation catalogs, breeding constants, `gearUpgradeCost` and `MAX_GEAR_CAPACITY`. No player save was read or modified.

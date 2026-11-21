# Campaign racks capacity

Campaign racks add equipment slots from cleared campaign stages. Cleared stages are `save.stage - 1`. The first milestone is 100 cleared stages (`save.stage >= 101`), then every further 100 cleared stages. The tier is the expedition tier of that cleared stage, using the same 1,000-stage bands as `expeditionTier()`. Clearing stage 1,000 stays in tier 1. Stage 1,100 is tier 2.

```
grant(tier) = 100 + round(50 * (tier - 1) / 9)
```

That is 100 slots in tier 1, then 106, 111, 117, 122, 128, 133, 139, 144, and 150 in tier 10. The stored save does not record a slot count. Capacity is `120 + 20 * storehouse level + rack bonus`. Format 36 stores each packed gear row in about 21 bytes. The 250,000-byte cloud limit and the 260,000-byte request limit are unchanged.

## Measured dense save

The fixture is the format 36 dense save: held jobs, the full bond table, a retired roster, favourite slots, three breeding plans, and a Season Zero record, filled with level-10 locked copies of `set-venomheart-10-relic` and UUID ids. Encoding is `saveEncoding: 4`. The headroom target is 10,240 bytes, so the save must stay at or under 239,760 bytes.

| Bag | Encoded bytes | Remaining |
| ---: | ---: | ---: |
| 180 (storehouse only) | 222,749 | 27,251 |
| 880 (seven full milestones) | 238,331 | 11,669 |
| 947 (cap) | 239,760 | 10,240 |
| 948 | 239,781 | 10,219 |
| 980 (eight full milestones) | 240,464 | 9,536 |

Without the Season Zero record the same roster fits 966 items at 239,755 bytes. The season record is part of this stack, so 947 is the binding size. One more stored item costs 21 bytes. A second slot past 947 still fits under 250,000 bytes, but it drops the remainder below 10 KB.

## Chosen cap

`CAMPAIGN_RACK_CAP` is **767 extra slots**. Seven milestones pay their full 100 slots (700). The eighth milestone is still expedition tier 1 and would grant another 100, for 800 extra slots and a 980-item bag. That bag crosses the 10 KB line, so the eighth grant is clamped to **67** slots and later milestones add nothing.

A full Armoury Storehouse plus the cap is **947 slots**. The measured worst case at that size is **239,760 bytes**, exactly 10,240 bytes under 250,000. Cloud validation rejects a larger item count with the same derived cap.

## Older clients

Format 36 is required for the packed gear table. A build that only understands format 35 refuses the save and leaves it in place. It does not truncate the bag. The format backup and the cloud history row from before the upgrade are the recovery copies.

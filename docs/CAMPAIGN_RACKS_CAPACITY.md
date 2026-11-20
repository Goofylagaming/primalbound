# Campaign racks capacity

Campaign racks add equipment slots from cleared campaign stages. Cleared stages are `save.stage - 1`. The first milestone is 100 cleared stages (`save.stage >= 101`), then every further 100 cleared stages. The tier is the expedition tier of that cleared stage, using the same 1,000-stage bands as `expeditionTier()` (`game.js`). Clearing stage 1,000 stays in tier 1; stage 1,100 is tier 2.

```
grant(tier) = 100 + round(50 * (tier - 1) / 9)
```

That is 100 slots in tier 1, 106, 111, 117, 122, 128, 133, 139, 144, and 150 in tier 10. One hundred milestones would total 12,500 slots before the cap. The stored save does not record a slot count. Capacity stays `120 + 20 * storehouse level + min(sum of grants, CAMPAIGN_RACK_CAP)`.

## Measured cloud size

The cloud save limit is 250,000 bytes (`MAX_SAVE_BYTES`). The request body limit is 260,000 bytes and is not the binding check. Items below are level 10, locked, and use a 36-character id. The longest catalogue id, `set-venomheart-10-relic`, is larger than rotating the longest id of each slot. Extra items up to the 192nd companion also add an equip reference.

| Fixture | Items | Encoding | Encoded bytes | Remaining |
| --- | ---: | ---: | ---: | ---: |
| Stacked identity + full bond table | 180 | 1 | 242,365 | 7,635 |
| Stacked identity + full bond table | 200 | 1 | 246,113 | 3,887 |
| That save plus a Season Zero record | 200 | 1 | 246,523 | 3,477 |
| Bonds + retired roster | 180 | 2 | 248,492 | 1,508 |
| Bonds + retired roster | 200 | 2 | 252,241 | over by 2,241 |
| Cloud-dense roster (bonds, retirement, specialisations, favourites) | 180 | 2 | 249,118 | 882 |
| Cloud-dense roster | 200 | 2 | 252,866 | over by 2,866 |
| Cloud-dense roster + Season Zero record | 180 | 2 | 249,529 | 471 |
| Cloud-dense roster + Season Zero record | 181 | 2 | 249,752 | 248 |
| Cloud-dense roster + Season Zero record | 182 | 2 | 249,975 | 25 |
| Cloud-dense roster + Season Zero record | 183 | 2 | 250,198 | over by 198 |
| Cloud-dense + season + peak Prime Ascent | 180 | 3 | 249,081 | 919 |
| Cloud-dense + season + peak Prime Ascent | 181 | 3 | 249,262 | 738 |

An equipped object item costs 223 bytes (134 for the item and 89 for the equip reference). During an Ascent the same item is stored as a tuple and costs 178 bytes. The uncapped +100 tier-1 grant is about 13 KB to 22 KB and does not fit any of these fixtures.

## Chosen cap

`CAMPAIGN_RACK_CAP` is **1 extra slot** (a maximum total bonus, not one full milestone). It is the only whole-slot bonus that stays inside the limit on the binding fixture: the cloud-dense roster plus a Season Zero record, filled to 181 longest locked items. Measured on its own, that save is 249,752 bytes, **248 bytes** under 250,000. A second slot leaves 25 bytes. A shared crafting counter can change the encoded length by one byte after other tests have run, so the automated check accepts 200 to 400 bytes of remainder and still rejects a 183-item bag as over 250,000 bytes. The 248-byte remainder is thin because that fixture already had only 471 bytes free at 180 items. The named stacked-bonds fixture would still have about 3.5 KB free at +20 slots, but the denser legal saves would not sync.

No save-format bump. Older clients recalculate the Storehouse limit only (120 to 180) and drop items past it. The current normaliser accepts 120 through 181. A cap above 181 is treated as invalid and falls back to 120, so the maximum moved in lockstep with the new total.

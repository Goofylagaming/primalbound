# Primalbound Web W43–W50

| Release | Player outcome | Acceptance focus |
| --- | --- | --- |
| W43 Combat & Automation | Automatic species abilities, readable statuses and Guardian warnings, configurable Auto Journey stops and an offline summary. | Preserve automatic play and existing saves. Verify combat determinism, stamina and reward accounting, and foreground/offline parity. |
| W44 Living Events | A calendar for rotating region events, fossil spotlights and special Operations. | Consistent event boundaries and one-time boss rewards. |
| W45 Expedition World Map | A visual route connecting campaign progress, research, fossils, Hunts and Operations. | Map unlocks and completion agree with the campaign ledger. |
| W46 Species Mastery | Wins with each species unlock portraits, borders, titles and cosmetics. | Count actual participation once per win. Keep power creep out of mastery rewards. |
| W47 Sanctuary 2.0 | Habitat displays for favourites, families, Prime creatures and hybrids. | Assignments survive reload and respect retirement and reserve rules. |
| W48 Genetics 2.0 | Family trees, parent comparison, inheritance previews and breeding projects. | Previews match the breeding rules and preserve existing lineage. |
| W49 Profiles & Sharing | Share pack configurations and showcase achievements and records. | Import validates share codes without granting creatures or equipment. |
| W50 Ancient Rift | A replayable expedition with branching encounters, temporary perks and bankable rewards. | Resume reliably and prevent duplicate rewards. Verify late-game balance before raising the Growth cap. |

Each release requires tested gameplay, exact-build patch notes and a wiki pass against the shipped build. Keep W43 private under the existing release hold. Start with the existing Combat V2 implementation, then integrate automation and offline reporting with the current save and battle settlement paths.

Steam feasibility: prototype a packaged Windows build of the web game with bundled assets, an explicit local save location and tested offline startup. Reuse game logic and isolate browser storage, cloud conflicts, platform achievements and input behind host boundaries as needed. Verify save import/export, display scaling and keyboard navigation before estimating a Steam release. Steam Cloud, achievements and Steam Deck compatibility have separate integration and verification work.

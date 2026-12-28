# Web quest list: World's quests and townspeople's jobs

This is the list for Part 4a of the [revamp plan](WEB-WORLD-REVAMP-PLAN.md). **Approved on 28 December 2026.** Built privately on 28 December 2026 and not released.

| What | How many |
|---|---|
| World side quests | 66: 24 in Mosswatch, 22 in Cinderrest, 20 in Reedhaven |
| Townspeople's jobs | 92, from 20 people |
| Quests already finished on `main`, brought in first | 112 |

World's names, givers and order between quests are kept. The Web steps, opening stages, Bones and XP are written for Web.

## What was decided

1. **Rename three dungeons.** World's quests are set in the Rootbound Catacombs, the Embervault and The Sunken Archive. Web's first three dungeons take those names, in that order: Fangwood Depths (stage 10), Sunken Catacombs (stage 55) and Obsidian Trials (stage 120). Only names and descriptions change. Clears and rewards stay.
2. **Swap 19 animals in the jobs.** Web's trail doesn't have every animal World's townspeople ask for. [The swaps are listed below](#animals-that-change). The person's line changes to match. The side quests have a few similar swaps.
3. **Riding stays out.** Web has no riding, so the three saddle quests become carrying harnesses for a companion. Their names stay.
4. **Rewards.** The amounts below are settled. They still get tested against normal play before release, and any change is asked about first.

The save format change (37 to 38) was approved separately on 28 December 2026, for the private branch. Creatures are now stored in a shorter form, so the largest possible save has several thousand bytes spare under the 250,000-byte cloud limit, with the eight creatures in Part 4b included.

## How quests work in Web

- Every open quest counts by itself. The player doesn't have to pick one, and nothing runs out of time.
- Quests count what you gather, but you keep it. Townspeople take what they ask for. Both are the same as in World.
- Work and battles count from the moment the quest opens. Stages cleared, dungeon clears, companions, tools and upgrades already in the save count straight away.
- People who have no picture in Web yet, such as the Cinderrest smith, show by name only.
- Talking to someone, or a small action such as signing a page, is one tap in the quest.
- No existing feature gets locked behind a quest. World uses some of these quests to open things; Web players keep everything they have.

### How World's activities become Web's

| In World | In Web |
|---|---|
| Walk to one of a region's five camps | Clear that region's 10th, 20th, 30th, 40th or 50th stage |
| Find a hidden place | Finish an Explore trip in that region (three places in each) |
| Be there for a happening | Finish a trip that follows a field opportunity, such as a Herb Bloom |
| Slayer task | Finish a Hunt trip |
| Raid nest | Beat that region's Titan |
| Duel or arena event | Win a battle with only one companion in the pack |
| Chamber Sentry | Beat the guard on floor 3 of the dungeon |
| Homestead building | A town upgrade: Storehouse, Workbench or Nursery |
| Outpost | Finish an Escort trip in that region |
| Your own tools | The skill tools that come in with Skill Works |
| Species in the Field Guide | Species in the Creature Codex (Web means owned, so the numbers are 6 and 8, not 12 and 16) |
| Healing Draught | Field Tonic |
| Flint, Ash Ore | Stone |
| Mosswood Fibre | Times foraged |
| River Reed | Times fished |
| Ancient Fragment | Three digs each |
| Work at the bench | Things crafted, about a fifth of World's number, because Web crafting costs Bones and fills the racks |

No new materials are added.

## The 66 side quests

† marks the 51 quests I rewrote because World has a step done by hand, or something Web lacks. The other 15 are nearly as they are in World.

### Mosswatch: 24 quests

| # | Quest | Given by | Opens after stage | What the player does | Reward |
|---|---|---|---|---|---|
| 1 | Stick and Stone | Warden Maren | 15 | Cut 5 Mosswood Logs. Quarry 5 Stone. | 1,000 Bones; 200 XP in Woodcraft, Quarrying |
| 2 | Herbs for the Warden | Warden Maren | 15 | Gather 10 Herbs. | 1,000 Bones; 200 XP in Foraging |
| 3 | Something in the Water | Warden Maren | 15 | Catch 5 Reedfin. | 1,000 Bones; 200 XP in Fishing |
| 4 | A Fair Fight † | Warden Maren | 15 | Win a trail battle with only one companion in the pack. Recruit Thistle, the Dryosaurus. | 2,000 Bones; 200 XP in Beastcraft |
| 5 | The Homestead Charter | Warden Maren | 15 | Cut 20 Mosswood Logs. Quarry 20 Stone. | 2,000 Bones; 200 XP in Woodcraft, Quarrying |
| 6 | The Long Table † | Warden Maren | 15 | Catch 20 Reedfin. Gather 25 Herbs. Firekeeping 15 times. Cook 25 of anything. Tap to lay the table. | 1,000 Bones; 200 XP in Cooking, Fishing, Firekeeping; 10 Grilled Reedfin |
| 7 | Thicket Stalkers | Warden Maren | 20 | Win 15 battles against Raptor Packs or Thicket Stalkers. | 1,000 Bones; 200 XP in Tracking |
| 8 | Feathers and Flint † | Sunleaf | 20 | Quarry 20 Stone for flint. Fletch one bundle of arrows. | 1,000 Bones; 200 XP in Fletching, Tracking; 100 Mosswood Arrows |
| 9 | Bones of the Old Grove | Warden Maren | 20 | Dig 9 times with Fossil Excavation. | 1,000 Bones; 200 XP in Fossil Excavation |
| 10 | Five Lanterns † | Pell Harrow | 20 | Cut 25 Mosswood Logs. Light a lantern at each camp: clear stages 10, 20, 30, 40 and 50. Win 12 battles against raptors. | 1,000 Bones; 200 XP in Woodcraft, Firekeeping |
| 11 | Under the Roots | Warden Maren | 20 | Gather 30 Herbs. Brew 10 Field Tonics. Clear the Rootbound Catacombs. Forage 25 times. | 2,000 Bones; 200 XP in Crafting |
| 12 | Saddle Up † | Warden Maren | 25, and A Fair Fight | Forage 20 times for fibre. Craft one Scale Guard. | 2,000 Bones; 200 XP in Crafting |
| 13 | Good Tools † | Warden Maren | 25 | Quarry 15 Stone. Smelt 10 Basalt Bars. Cut 15 Mosswood Logs. Own one skill tool, then three. Quarry 25 times. | 1,000 Bones; 200 XP in Smithing, Quarrying, Woodcraft |
| 14 | Not Alone Out There † | Sunleaf | 25, and A Fair Fight | Forage 35 times for bedding. Win 20 battles. Have three companions. Clear stage 30, the third camp. | 1,000 Bones; 200 XP in Beastcraft |
| 15 | Arrows for Everyone † | Sunleaf | 25 | Quarry 70 Stone for flint. Cut 15 Cedar Logs (Woodcraft 10). Fletch 40 times. Clear stages 20 and 40 to leave the bundles. | 1,000 Bones; 200 XP in Fletching, Tracking; 200 Mosswood Arrows |
| 16 | Two Lamps Down † | Pell Harrow | 25 | Cut 20 Mosswood Logs. Beat the floor 3 guard of the Rootbound Catacombs twice. Tap to set each lamp. | 1,000 Bones; 200 XP in Firekeeping |
| 17 | Oath of the Wardens † | Warden Maren | 30 | Win 10 battles. Craft Razor Claws, your oath blade. Tap to swear the oath. | 2,000 Bones; 200 XP in Smithing |
| 18 | A Roof and a Fire † | Warden Maren | 30, and The Homestead Charter | Cut 70 Mosswood Logs. Build one town upgrade, then a second. Forage 60 times for thatch. Firekeeping 20 times. | 1,000 Bones; 200 XP in Woodcraft, Foraging, Crafting |
| 19 | What the Roots Keep † | Warden Maren | 30, and Two Lamps Down | Win 12 floors in the Rootbound Catacombs. Clear it three times in all. Tap to copy the marks. | 1,000 Bones; 200 XP in Fossil Excavation; 3 Shards |
| 20 | Places With Old Names † | Pell Harrow | 35 | Find the Verdant Expanse’s three hidden places: finish three Explore trips there. Dig 20 times. | 1,000 Bones; 200 XP in Fossil Excavation |
| 21 | While It Lasts † | Sunleaf | 35 | Finish three trips that follow a field opportunity. Gather 20 Herbs. Win 10 battles. | 1,000 Bones; 200 XP in Foraging, Tracking |
| 22 | The Raptor Winter † | Warden Maren | 40, and Thicket Stalkers | Win 25 battles against raptors. Finish 2 Hunt trips in all. Fletch 20 times. Beat the Titan of the Verdant Expanse (opens after stage 50). | 2,000 Bones; 200 XP in Tracking, Fletching |
| 23 | Quiet Below † | Sunleaf | 40, and What the Roots Keep | Brew 10 Field Tonics. Clear the Rootbound Catacombs five times in all. Beat its floor 3 guard 4 more times. Forage 30 times. | 2,000 Bones; 200 XP in Crafting |
| 24 | One of Mosswatch † | Pell Harrow | 45, and any 14 Mosswatch quests | Do six of Pell Harrow’s jobs. Be trusted in Mosswatch. Know its three hidden places. Win 25 battles. Tap to sign the page. | 5,000 Bones; 200 XP in Tracking; the title **Warden of the Verdant** |

### Cinderrest: 22 quests

| # | Quest | Given by | Opens after stage | What the player does | Reward |
|---|---|---|---|---|---|
| 1 | Cinderrest Forge | Cinderrest smith | 50 | Quarry 30 Stone. Smelt 10 Basalt Bars. | 6,000 Bones; 600 XP in Smithing, Quarrying |
| 2 | The Rune Seller † | Rune seller | 50 | Tap to talk to the rune seller. Finish a Recover trip in the Ashen Badlands to bring a coal back. | 3,000 Bones; 600 XP in Tracking; 1 Fern Talisman |
| 3 | A Clutch in the Ash † | Emberjaw | 53 | Dig 15 times. Firekeeping 5 times to keep the clutch warm. | 6,000 Bones; 600 XP in Fossil Excavation, Firekeeping |
| 4 | Brewing Under Fire | Cinderrest herbalist | 55 | Gather 20 Herbs. Brew 5 Field Tonics. | 3,000 Bones; 600 XP in Crafting, Foraging; 5 Field Tonics |
| 5 | The Outpost at Basalt † | Emberjaw | 60 | Cut 40 Mosswood Logs. Finish an Escort trip in the Ashen Badlands. Tap to raise the outpost. | 6,000 Bones; 600 XP in Crafting, Woodcraft |
| 6 | Grudge of the Horned Ones | Emberjaw | 60 | Win 8 battles against Ashen Diabloceratops. | 3,000 Bones; 600 XP in Tracking |
| 7 | Three Cold Places † | Tansy Coil | 60 | Find the Ashen Badlands’ three hidden places: finish three Explore trips there. Dig 45 times. Win 10 battles against Scorched Ceratosaurus. | 3,000 Bones; 600 XP in Fossil Excavation |
| 8 | Arena of Cinders † | Emberjaw | 65 | Tap to sign your name. Win 20 battles. | 3,000 Bones; 600 XP in Tracking |
| 9 | Big Enough to Ride † | Cinderrest smith | 65, and Saddle Up | Forage 60 times for fibre. Craft one Iron Scales (Crafting 10). | 6,000 Bones; 600 XP in Crafting |
| 10 | Water Uphill † | Tansy Coil | 70 | Fish 25 times and cut reed. Smelt 15 Basalt Bars. Lay the pipe: clear stages 60, 70 and 80. Win 10 battles against Scorched Ceratosaurus. | 3,000 Bones; 600 XP in Smithing, Foraging |
| 11 | A Warm Place | Cinderrest herbalist | 70, and A Clutch in the Ash | Forage 70 times for fibre. Gather 35 Herbs. Firekeeping 25 times. Hatch an egg. Have four companions. | 6,000 Bones; 600 XP in Beastcraft |
| 12 | The Bone Library † | Rune seller | 70 | Dig 50 times. Have 6 species in the Creature Codex. Dig 60 more times. Have 8 species. Tap to put the page back. | 3,000 Bones; 600 XP in Fossil Excavation |
| 13 | What the Vault Keeps | Cinderrest smith | 75 | Gather 35 Herbs. Brew 15 Field Tonics. Clear the Embervault. Quarry 25 Stone. Smelt 10 Basalt Bars. | 6,000 Bones; 600 XP in Smithing, Crafting |
| 14 | Ironstone Hands † | Cinderrest smith | 75, and Cinderrest Forge, Good Tools | Quarry 40 Stone. Smithing 35 times. Smelt 10 Ironstone Bars (Smithing 10). Own four skill tools, then five. Quarry 50 times. | 6,000 Bones; 600 XP in Smithing, Quarrying |
| 15 | The Cinder Watch † | Emberjaw | 80 | Win 20 battles against Searing Raptors and 12 against Scorched Ceratosaurus. Raise the flags: clear stages 60, 80 and 100. Win 25 battles. | 3,000 Bones; 600 XP in Tracking |
| 16 | The Hunters' List † | Emberjaw | 80, and Thicket Stalkers | Finish 5 Hunt trips in all. Win 25 battles against Searing Raptors. Win 10 against Scorched Ceratosaurus or Cinder Carnotaurus. Beat the Titan of the Ashen Badlands (opens after stage 100). | 6,000 Bones; 600 XP in Tracking |
| 17 | The Cold Forge † | Cinderrest smith | 80 | Quarry 20 Stone. Beat the floor 3 guard of the Embervault twice. Tap to light the forge. Smelt 10 Basalt Bars. | 3,000 Bones; 600 XP in Smithing |
| 18 | Ring and Ash † | Emberjaw | 85, and Arena of Cinders | Win a ring fight, then a second: a battle in the Ashen Badlands or later with only one companion. Win 25 battles. Craft 7 things. | 6,000 Bones; 600 XP in Crafting |
| 19 | A Road Between † | Cinderrest smith | 85, and The Outpost at Basalt, The Homestead Charter | Cut 120 Mosswood Logs. Quarry 35 Stone. Finish 2 Escort trips in the Ashen Badlands. Craft 10 things. Have three town upgrades. Clear stage 70 for the milestone. | 6,000 Bones; 600 XP in Crafting, Woodcraft, Quarrying |
| 20 | The Warden Wakes † | Emberjaw | 85 | Win 15 floors in the Embervault. Clear it three times in all. Tap to stand in the hall. | 3,000 Bones; 600 XP in Tracking |
| 21 | Your Own Cup † | Tansy Coil | 90, and any 12 Cinderrest quests | Do six of Tansy Coil’s jobs. Be trusted in Cinderrest. Finish seven field opportunities in all. Win 30 battles. Tap to put your cup on the shelf. | 15,000 Bones; 600 XP in Tracking; the title **Warden of the Ashes** |
| 22 | Grandfather's Key † | Cinderrest smith | 90, and The Cold Forge, The Warden Wakes | Tap to search the coffins and the reliquary. Clear the Embervault five times in all. Smithing 25 times. | 6,000 Bones; 600 XP in Smithing; 5 Shards |

### Reedhaven: 20 quests

| # | Quest | Given by | Opens after stage | What the player does | Reward |
|---|---|---|---|---|---|
| 1 | Reeds and Rafts † | Reedhaven boatwright | 100 | Cut 40 Mosswood Logs. Fish 20 times and cut reed. Tap to lash the raft. | 5,000 Bones; 1,200 XP in Crafting, Woodcraft |
| 2 | The Drowned Bell † | Reedhaven bell keeper | 105 | Catch 15 Reedfin. Finish a Recover trip in the Drowned Delta to raise the bell. | 5,000 Bones; 1,200 XP in Fishing |
| 3 | A Tooth for a Tooth | Reedhaven fisher | 105 | Win 10 battles against Baryonyx Hunters. | 10,000 Bones; 1,200 XP in Tracking |
| 4 | The Reedhaven Smokehouse | Reedhaven cook | 105 | Catch 20 Reedfin. Cook 20 Grilled Reedfin. | 5,000 Bones; 1,200 XP in Cooking, Fishing; 10 Grilled Reedfin |
| 5 | Marsh Fever | Reedhaven healer | 110 | Gather 30 Herbs. Brew 10 Field Tonics. | 5,000 Bones; 1,200 XP in Crafting, Foraging; 5 Field Tonics |
| 6 | A Feathered Flock † | Razorcrest | 110, and A Fair Fight | Beat a Beipiaosaurus Flock with only one companion in the pack. Recruit Ripple, the Beipiaosaurus. | 10,000 Bones; 1,200 XP in Beastcraft |
| 7 | Houses on Stilts † | Razorcrest | 110, and The Outpost at Basalt | Cut 80 Mosswood Logs. Finish an Escort trip in the Drowned Delta. Tap to raise the outpost. | 10,000 Bones; 1,200 XP in Crafting, Woodcraft |
| 8 | Two Hours Over † | Lune Sallow | 110 | Catch 35 Reedfin. Cook 35 of anything. Win 15 battles against Marsh Troodon. Clear stage 120 to land the passengers. | 5,000 Bones; 1,200 XP in Fishing, Cooking |
| 9 | Somebody's Front Door † | Lune Sallow | 110 | Find the Drowned Delta’s three hidden places: finish three Explore trips there. Dig 90 times. Tap to fit the steps together. | 5,000 Bones; 1,200 XP in Fossil Excavation |
| 10 | A Saddle for a Giant † | Reedhaven boatwright | 115, and Big Enough to Ride | Win 5 battles against Baryonyx Hunters. Forage 150 times for fibre. Craft one Lava Harness (Crafting 25). | 10,000 Bones; 1,200 XP in Crafting |
| 11 | What the Channel Took † | Reedhaven fisher | 115 | Win 10 battles against River Stalkers or any Deinosuchus. Forage 95 times for fibre. Craft 8 things. Win 10 battles against Baryonyx Hunters. Finish 9 Hunt trips in all. | 10,000 Bones; 1,200 XP in Tracking, Crafting, Fishing |
| 12 | A Boat That Does Not Leak † | Reedhaven boatwright | 115 | Cut 50 Cedar Logs (Woodcraft 10). Fish 35 times and cut reed. Craft 14 things. Smithing 25 times. Tap to push the boat out. | 10,000 Bones; 1,200 XP in Crafting, Woodcraft, Smithing |
| 13 | Lamps on the Causeway † | Reedhaven bell keeper | 120 | Cut 90 Mosswood Logs. Firekeeping 55 times. Light the lamps: clear stages 110, 120, 130, 140 and 150. Win 15 battles against Marsh Troodon. | 5,000 Bones; 1,200 XP in Firekeeping, Woodcraft |
| 14 | The Last Shelf † | Razorcrest | 125 | Gather 55 Herbs. Brew 25 Field Tonics. Clear The Sunken Archive. Win 15 battles against Marsh Troodon. Tap to dry the pages. | 10,000 Bones; 1,200 XP in Crafting |
| 15 | Wet Pages † | Razorcrest | 125 | Beat the floor 3 guard of The Sunken Archive twice. Tap to empty each room’s shelves. Gather 30 Herbs. | 5,000 Bones; 1,200 XP in Tracking |
| 16 | The Healer's Rounds † | Reedhaven healer | 130 | Gather 60 Herbs. Brew 30 Field Tonics. Do the round: clear stages 110, 130 and 150. Forage 50 times. | 5,000 Bones; 1,200 XP in Crafting, Foraging |
| 17 | Stronger Than the Tide † | Razorcrest | 130, and Arena of Cinders | Win eight Veteran stages on the Difficulty Ladder. Win 35 battles. Win three ring fights in all. | 10,000 Bones; 1,200 XP in Tracking |
| 18 | The Index † | Lune Sallow | 135, and Wet Pages | Clear The Sunken Archive three times in all. Win 20 floors there. Tap to read the index. | 5,000 Bones; 1,200 XP in Tracking; 5 Shards |
| 19 | The Dry Seat † | Lune Sallow | 140, and One of Mosswatch, Your Own Cup, any 11 Reedhaven quests | Do six of Lune Sallow’s jobs. Be a friend in Reedhaven. Finish twelve field opportunities in all. Know nine hidden places. Win 50 battles. Tap to take the dry seat. | 50,000 Bones; 1,200 XP in Tracking; the title **Warden of Three Lands** |
| 20 | Three Doors † | Razorcrest | 145, and Quiet Below, Grandfather's Key, The Index | Brew 20 Field Tonics. Clear The Sunken Archive five times in all. Tap to mark the floor of all three dungeons. | 25,000 Bones; 1,200 XP in Tracking; 10 Shards; the title **Keeper of Three Doors** |

Side quest Bones in total: 35,000 in Mosswatch, 111,000 in Cinderrest, 205,000 in Reedhaven. For comparison, clearing each region once pays about 46,000, 124,000, 201,000.

## The 92 townspeople's jobs

Each person has one job at a time, in this order. A job opens when the player has reached that town and has enough trust there.

**Trust** comes from battles won in that town's region. Web already counts these, so nobody starts from zero.

| Trust | Battles won in the region |
|---|---|
| Known | 25 |
| Trusted | 100 |
| Friend | 200 |

Keepsakes are for show and give no power. \* marks an animal that differs from World.

Two jobs take a long time to reach: Deep water supper needs Fishing 50 and The slow wood needs Woodcraft 50. Reaching level 50 takes about 49 hours of crew time from the start, though the crew also works while the game is closed.

### Mosswatch: Pell Harrow

Gate-counter of Mosswatch. Opens at stage 1.

| # | Job | What they ask | Trust needed | Reward |
|---|---|---|---|---|
| 1 | The step at the gate | Hand over 40 Stone | – | 700 Bones |
| 2 | Supper for the night watch | Cook 10 times | – | 700 Bones; 75 Cooking XP |
| 3 | Small thieves | Win 6 battles against Wild Compys | – | 700 Bones |
| 4 | A gate that shuts | Hand over 20 Mosswood Logs | – | 700 Bones |
| 5 | What the rain dug up | Dig 15 times | – | 700 Bones; 110 Fossil Excavation XP |
| 6 | Something at the wall | Win 6 battles against Thicket Stalkers \* | Known | 1,000 Bones |
| 7 | The knot | Take a message to Tansy Coil in Cinderrest | Trusted | 1,300 Bones |
| 8 | The empty line | Have cleared the Rootbound Catacombs | Friend | 2,000 Bones; keepsake: Amber Heartwood |

### Cinderrest: Tansy Coil

Water carrier of Cinderrest. Opens at stage 51.

| # | Job | What they ask | Trust needed | Reward |
|---|---|---|---|---|
| 1 | Staves for a bucket | Hand over 15 Mosswood Logs | – | 2,000 Bones |
| 2 | Thieves at the trough | Win 8 battles against Scorched Ceratosaurus \* | – | 2,000 Bones |
| 3 | Clean sand, clean reed | Fish 30 times and cut reed | – | 2,000 Bones |
| 4 | Burn salve | Hand over 6 Field Tonics | – | 2,000 Bones |
| 5 | Patching day | Smithing 15 times | – | 2,000 Bones; 110 Smithing XP |
| 6 | Mother's well | Dig 20 times | Known | 3,000 Bones; 150 Fossil Excavation XP |
| 7 | Ask the ferry | Take a message to Lune Sallow in Reedhaven | Trusted | 4,000 Bones |
| 8 | The long pipe | Hand over 20 Basalt Bars | Friend | 5,900 Bones; keepsake: Star Geode |

### Reedhaven: Lune Sallow

Ferry pilot of Reedhaven. Opens at stage 101.

| # | Job | What they ask | Trust needed | Reward |
|---|---|---|---|---|
| 1 | Mooring lines | Forage 60 times for fibre | – | 3,300 Bones |
| 2 | Nesting on the jetty | Win 8 battles against Marsh Troodon \* | – | 3,300 Bones |
| 3 | Something hot for the crossing | Hand over 15 Grilled Reedfin | – | 3,300 Bones |
| 4 | What the tide leaves | Dig 30 times to find 10 fragments | – | 3,300 Bones |
| 5 | A pole that won't snap | Hand over 15 Cedar Logs (Woodcraft 10) | – | 3,300 Bones |
| 6 | Slow swimmers | Win 6 battles against Baryonyx Hunter | Known | 4,900 Bones |
| 7 | Dry feet | Come with a Tank, Defender or Guardian in your pack | Trusted | 6,600 Bones |
| 8 | One line home | Take a message to Pell Harrow in Mosswatch (after all 8 of Pell Harrow’s jobs) | Friend | 9,900 Bones; keepsake: Moon Pearl |

### Snowveil: Sorrel

Sled rider of Snowveil. Opens at stage 151.

| # | Job | What they ask | Trust needed | Reward |
|---|---|---|---|---|
| 1 | Hide for the bells | Forage 60 times for fibre | – | 4,600 Bones |
| 2 | Hard heads | Win 6 battles against Glacial Pachyrhinosaurus \* | – | 4,600 Bones |
| 3 | New runners | Hand over 15 Ironbark Logs (Woodcraft 25) | Known | 6,900 Bones |
| 4 | Cold hands | Hand over 8 Field Tonics | Trusted | 9,200 Bones; keepsake: Sun Orchid |

### Blackspire: Corvin Slate

Stair mason of Blackspire. Opens at stage 201.

| # | Job | What they ask | Trust needed | Reward |
|---|---|---|---|---|
| 1 | Step one hundred and six | Hand over 60 Stone | – | 7,900 Bones |
| 2 | Beaks in the mortar | Win 8 battles against Obsidian Hornbeast \* | – | 7,900 Bones |
| 3 | Glass edge | Quarry 30 times | Known | 11,900 Bones; 225 Quarrying XP |
| 4 | A rail for the old ones | Hand over 12 Basalt Bars | Trusted | 15,800 Bones; keepsake: Star Geode |

### Glimmerhold: Ilse Facet

Lens grinder of Glimmerhold. Opens at stage 251.

| # | Job | What they ask | Trust needed | Reward |
|---|---|---|---|---|
| 1 | Shiny things | Win 8 battles against Crystal Troodon \* | – | 9,700 Bones |
| 2 | What's in the wall | Dig 20 times | – | 9,700 Bones; 150 Fossil Excavation XP |
| 3 | Straps and cases | Craft 5 things (World: 15) | Known | 14,500 Bones; 110 Crafting XP |
| 4 | Something to look at | Come with a Scout in your pack | Trusted | 19,400 Bones; keepsake: Star Geode |

### Dawncamp: Bram Tully

Caravan cook of Dawncamp. Opens at stage 301.

| # | Job | What they ask | Trust needed | Reward |
|---|---|---|---|---|
| 1 | Egg thieves | Win 6 battles against Dust Gallimimus \* | – | 11,400 Bones |
| 2 | A line of plates | Cook 15 times | – | 11,400 Bones; 110 Cooking XP |
| 3 | Fish on the plains | Hand over 10 Lagoon Grouper (Fishing 25) | Known | 17,200 Bones |
| 4 | The salt order | Take a message to Nerys Combe in Saltwatch | Trusted | 22,900 Bones; keepsake: Sun Orchid |

### Saltwatch: Nerys Combe

Wreck picker of Saltwatch. Opens at stage 351.

| # | Job | What they ask | Trust needed | Reward |
|---|---|---|---|---|
| 1 | Planks for the cradle | Hand over 30 Cedar Logs (Woodcraft 10) | – | 13,200 Bones |
| 2 | Spit on the sails | Win 6 battles against Cliffside Pteranodon \* | – | 13,200 Bones |
| 3 | Before the storm | Fish 25 times | Known | 19,800 Bones; 190 Fishing XP |
| 4 | The name on the board | Dig 60 times to find 20 fragments | Trusted | 26,400 Bones; keepsake: Moon Pearl |

### Stormperch: Odo Crane

Keeper of the rods, Stormperch. Opens at stage 401.

| # | Job | What they ask | Trust needed | Reward |
|---|---|---|---|---|
| 1 | More rod | Hand over 10 Basalt Bars | – | 20,600 Bones |
| 2 | They like the rods | Win 5 battles against Stormhorn Styracosaurus \* | – | 20,600 Bones |
| 3 | Fires on the ridge | Firekeeping 15 times | Known | 30,800 Bones; 110 Firekeeping XP |
| 4 | The storm book | Hand over 20 Ironbark Logs (Woodcraft 25) | Trusted | 41,100 Bones; keepsake: Amber Heartwood |

### Duskwater: Vesper Loam

Glowcap grower of Duskwater. Opens at stage 451.

| # | Job | What they ask | Trust needed | Reward |
|---|---|---|---|---|
| 1 | Bedding | Fish 50 times and cut reed | – | 23,000 Bones |
| 2 | Long claws, small appetite | Win 6 battles against Bog Beipiaosaurus | – | 23,000 Bones |
| 3 | The night round | Forage 30 times | Known | 34,500 Bones; 225 Foraging XP |
| 4 | A light for the dead | Take a message to Marl Digby in Bonegate | Trusted | 46,000 Bones; keepsake: Moon Pearl |

### Bonegate: Marl Digby

Bone sorter of Bonegate. Opens at stage 501.

| # | Job | What they ask | Trust needed | Reward |
|---|---|---|---|---|
| 1 | Missing pieces | Dig 60 times to find 20 fragments | – | 25,400 Bones |
| 2 | Not that one | Win 8 battles against Dustborn Pachyrhinosaurus \* | – | 25,400 Bones |
| 3 | A long row | Dig 30 times | Known | 38,100 Bones; 225 Fossil Excavation XP |
| 4 | What they ran from | Come with a Striker or Brawler in your pack | Trusted | 50,800 Bones; keepsake: Tooth Idol |

### Skyrest: Juno Farlight

Star counter of Skyrest. Opens at stage 551.

| # | Job | What they ask | Trust needed | Reward |
|---|---|---|---|---|
| 1 | Too much lamp | Forage 80 times for fibre | – | 27,800 Bones |
| 2 | Night runners | Win 6 battles against Starlit Parasaurolophus \* | – | 27,800 Bones |
| 3 | Something for the eyes | Brew 10 Field Tonics | Known | 41,700 Bones; 75 Crafting XP |
| 4 | The one that fell | Take a message to Fenwick Moss in Deepgrove | Trusted | 55,600 Bones; keepsake: Star Geode |

### Deepgrove: Fenwick Moss

Engine tender of Deepgrove. Opens at stage 601.

| # | Job | What they ask | Trust needed | Reward |
|---|---|---|---|---|
| 1 | Spare parts | Hand over 15 Basalt Bars | – | 41,200 Bones |
| 2 | Things in the gears | Win 6 battles against Deepforest Omniraptor \* | – | 41,200 Bones |
| 3 | Knocking | Smithing 15 times | Known | 61,900 Bones; 110 Smithing XP |
| 4 | A roof over it | Hand over 40 Cedar Logs (Woodcraft 10) | Trusted | 82,500 Bones; keepsake: Amber Heartwood |

### Windharbour: Thessaly Roe

Harbourmaster of Windharbour. Opens at stage 651.

| # | Job | What they ask | Trust needed | Reward |
|---|---|---|---|---|
| 1 | Tie it all down | Forage 80 times for fibre | – | 44,500 Bones |
| 2 | Unlicensed swimmers | Win 6 battles against Coralback Kentrosaurus \* | – | 44,500 Bones |
| 3 | Deep water supper | Hand over 8 Trenchscale (Fishing 50) | Known | 66,800 Bones |
| 4 | A late arrival | Take a message to Anselm Tock in Riftwatch | Trusted | 89,100 Bones; keepsake: Moon Pearl |

### Riftwatch: Anselm Tock

Clock keeper of Riftwatch. Opens at stage 701.

| # | Job | What they ask | Trust needed | Reward |
|---|---|---|---|---|
| 1 | A new case | Hand over 40 Mosswood Logs | – | 47,800 Bones |
| 2 | Older than the clocks | Win 5 battles against Riftguard Triceratops \* | – | 47,800 Bones |
| 3 | Dig here, last week | Dig 30 times | Known | 71,800 Bones; 225 Fossil Excavation XP |
| 4 | For the ones who come back | Hand over 10 Field Tonics | Trusted | 95,700 Bones; keepsake: Tooth Idol |

### Amberfall: Dorrit Vane

Temple sweeper of Amberfall. Opens at stage 751.

| # | Job | What they ask | Trust needed | Reward |
|---|---|---|---|---|
| 1 | Beaks in the rafters | Win 8 battles against Resin Raptor \* | – | 51,100 Bones |
| 2 | Broom heads | Forage 30 times | – | 51,100 Bones; 225 Foraging XP |
| 3 | The dust pile | Dig 75 times to find 25 fragments | Known | 76,700 Bones |
| 4 | Kneelers | Craft 5 things (World: 20) | Trusted | 102,300 Bones; 150 Crafting XP; keepsake: Amber Heartwood |

### Ironbough: Hob Tannin

Charcoal burner of Ironbough. Opens at stage 801.

| # | Job | What they ask | Trust needed | Reward |
|---|---|---|---|---|
| 1 | Stack wood | Woodcraft 40 times | – | 72,600 Bones; 300 Woodcraft XP |
| 2 | Living walls | Win 5 battles against Barkshield Ankylosaurus \* | – | 72,600 Bones |
| 3 | The slow wood | Hand over 15 Elderwood Logs (Woodcraft 50) | Known | 108,900 Bones |
| 4 | A wall that walks round | Come with a Tank, Defender or Guardian in your pack | Trusted | 145,200 Bones; keepsake: Tooth Idol |

### Sulfurpost: Maud Brim

Air taster of Sulfurpost. Opens at stage 851.

| # | Job | What they ask | Trust needed | Reward |
|---|---|---|---|---|
| 1 | Better sleeves | Hand over 50 Herbs | – | 77,000 Bones |
| 2 | Burrows in the vents | Win 8 battles against Venomous Troodon \* | – | 77,000 Bones |
| 3 | A fish that isn't yellow | Hand over 15 Silverjaw (Fishing 10) | Known | 115,500 Bones |
| 4 | One clean breath | Take a message to Ansa Pale in Moonwell | Trusted | 154,000 Bones; keepsake: Sun Orchid |

### Moonwell: Ansa Pale

Night baker of Moonwell. Opens at stage 901.

| # | Job | What they ask | Trust needed | Reward |
|---|---|---|---|---|
| 1 | The small hours | Cook 20 times | – | 81,400 Bones; 150 Cooking XP |
| 2 | Tall shapes at the window | Win 6 battles against Mooncrest Parasaurolophus \* | – | 81,400 Bones |
| 3 | Oven wood | Hand over 25 Ironbark Logs (Woodcraft 25) | Known | 122,100 Bones |
| 4 | A basket for Firstlight | Take a message to Grandmother Oriel in Firstlight | Trusted | 162,800 Bones; keepsake: Moon Pearl |

### Firstlight: Grandmother Oriel

Keeper of the nests, Firstlight. Opens at stage 951.

| # | Job | What they ask | Trust needed | Reward |
|---|---|---|---|---|
| 1 | Soft beds | Forage 100 times for fibre | – | 85,800 Bones |
| 2 | Teeth in the nursery | Win 5 battles against Thronebound Raptor \* | – | 85,800 Bones |
| 3 | Something that came home | Come with a Support in your pack | Known | 128,700 Bones |
| 4 | Back to the first gate | Take a message to Pell Harrow in Mosswatch | Trusted | 171,600 Bones; keepsake: Tooth Idol |

### Animals that change

| Town | Job | In World | In Web |
|---|---|---|---|
| Mosswatch | Something at the wall | Herrerasaurus | Thicket Stalkers |
| Cinderrest | Thieves at the trough | Dimetrodon | Scorched Ceratosaurus |
| Reedhaven | Nesting on the jetty | Pteranodon | Marsh Troodon |
| Snowveil | Hard heads | Pachycephalosaurus | Glacial Pachyrhinosaurus |
| Blackspire | Beaks in the mortar | Dimorphodon | Obsidian Hornbeast |
| Glimmerhold | Shiny things | Microraptor | Crystal Troodon |
| Dawncamp | Egg thieves | Oviraptor | Dust Gallimimus |
| Saltwatch | Spit on the sails | Dilophosaurus | Cliffside Pteranodon |
| Stormperch | They like the rods | Kentrosaurus | Stormhorn Styracosaurus |
| Bonegate | Not that one | Protoceratops | Dustborn Pachyrhinosaurus |
| Skyrest | Night runners | Gallimimus | Starlit Parasaurolophus |
| Deepgrove | Things in the gears | Deinonychus | Deepforest Omniraptor |
| Windharbour | Unlicensed swimmers | Sarcosuchus | Coralback Kentrosaurus |
| Riftwatch | Older than the clocks | Moschops | Riftguard Triceratops |
| Amberfall | Beaks in the rafters | Tapejara | Resin Raptor |
| Ironbough | Living walls | Sauropelta | Barkshield Ankylosaurus |
| Sulfurpost | Burrows in the vents | Lystrosaurus | Venomous Troodon |
| Moonwell | Tall shapes at the window | Austroraptor | Mooncrest Parasaurolophus |
| Firstlight | Teeth in the nursery | Achillobator | Thronebound Raptor |

If one of these animals joins Web's trail later, such as with Part 4b, its job can go back to World's wording.

In the side quests, Dimetrodon becomes Scorched Ceratosaurus in Water Uphill and Three Cold Places, and Kaprosuchus and Sarcosuchus become River Stalkers in What the Channel Took. The Hunters' List counts raptors only, not Herrerasaurus.

## Already finished on `main`

These are built and come in before World's quests.

| What | Details |
|---|---|
| 100 region quests | Five in each of 20 regions: win 10 battles, clear 25 stages, beat a Titan, win 100 battles, clear 250 stages. The last gives a title and banner. |
| 12 landmark quests | First Blood, Pack Leader, Fully Grown, Prime Awakening, Gatherer's Pride, Eyes on the Trail, Bond of the Wilds, Master Tracker, Master Beastcaller, Trailblazer, Legend of the Wilds, Primordial |
| Two field skills | Tracking grows from battles. Beastcraft grows from raising companions. |
| Six Skill Works skills | Fishing, Woodcraft, Cooking, Firekeeping, Fletching, Smithing |

## Left out, and why

| World entries | Why |
|---|---|
| 15 main quests | Story chapters 1 to 3 already cover them |
| 2 first island crossing quests | They belong with the later story, after stage 1,000 |
| 2 test entries | World uses them for testing only |

That makes all 85 entries in World's quest file.

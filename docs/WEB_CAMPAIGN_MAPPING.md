# Campaign reference and original map layout

Read-only source: Goofylagaming/primalbound, ai/primalbound-independent-web,
commit 5cc9930607a804ca65aa3ef4e0119b1f8e40e9e4, web/src/game.js.

The web game defines twenty biomes, fifty encounters per biome, one thousand
encounters per expedition tier, and ten tiers. Every tenth encounter is a
guardian, with a final biome guardian at fifty. M4 retains biome order, first
three enemy-name catalogs and this numbering scheme. It uses its own combat,
coin, XP and loot balancing. Stage is encounter progression, not explorer level.

M4 builds the first THREE regions and 150 encounters only. Towns, landmarks and
three dungeons may be explored immediately; campaign advancement is sequential.
No placeholder entry for a later region/tier is presented as playable.

The user supplied a classic RPG map as a layout reference. Atlas geometry is
new: one irregular continent, a northern mountain spine, a branching river,
western badlands, central forest and southeastern delta/islands. Town hubs
connect wilderness routes, dungeon entrances and special locations. No Jagex
map image, geography, names, tiles, code or cache assets were imported.

Runtime regions are loaded separately, not a seamless large world. Each is
180 x 180 metres and reuses the current terrain/template. The atlas is a
schematic regional chart, not a promise that all charted geography exists.
Local route maps use real in-scene positions and path branches.

Existing Primalbound browser code and databases remain untouched. Progression
and currency in the offline executable do not imply entitlement on any server.

# Hollow Valley Medieval v0.2 — One Procedural Realm

## World

The game now targets one persistent sandbox map.

- 256×256 walkable world
- generated from a saved random seed
- four road approaches from Hollow Vale
- procedural forest and rock placement
- procedural wood, herb/fibre, stone and ore resource nodes
- no Primalbound region/dungeon map switching

Starting a new game creates a new seed. Loading retains the existing seed.

## Free building

Press **B** to enter Build Mode.

- **1** House
- **2** Cottage
- **3** Lumber Camp
- **4** Farm
- **5** Quarry
- **6** Storehouse
- **R** rotate
- **Left click** place
- **Right click / B** leave Build Mode

The visible position is free-form world-space placement. Internally, the inherited settlement economy still uses ten hidden bookkeeping slots so the proven M36.7 resident/job/storage code can be reused safely.

## Settlement management

Press **N** for residents, jobs, stockpile, guards and defence.

Placed buildings retain their existing gameplay effects:
- Manor House / Cottage: beds
- Lumber Camp: logging jobs
- Farm: gathering jobs
- Quarry: quarrying jobs
- Storehouse: stockpile capacity

## Persistence

The existing World progress remains in the medieval application's isolated save directory.

The generated map seed and world-space building positions are stored separately in:

`user://medieval_world.json`

This keeps Primalbound World saves untouched.

## Next

- larger building catalogue: blacksmith, barracks, stable, walls and gates
- construction workers and build timers
- harvestable procedural trees rather than abstract wood nodes
- AI lord holdings on the same map
- territory borders and roads
- field armies moving physically through the world
- offensive castle construction and sieges

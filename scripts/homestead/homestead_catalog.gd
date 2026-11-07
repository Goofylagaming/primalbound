class_name HomesteadCatalog
extends RefCounted
## Medieval fork: ten hidden economy slots back free world-space building placement.
const PLOTS := 48
const BOARD := Vector3(0, 0, 0)
const GOODS := ["Mosswood", "Mosswood Fibre", "Flint", "Ash Ore", "Field Dressing", "Ancient Fragment"]
const STARTER_STOCK := {"Mosswood":32, "Mosswood Fibre":24, "Flint":20}
const BUILD_ORDER := ["home", "cottage", "lumber", "garden", "quarry", "store"]
const BUILDINGS := {
	"home":{"name":"Manor House", "cost":{"Mosswood":12,"Mosswood Fibre":8,"Flint":6}, "beds":2, "limit":1, "note":"Your enterable home, resting bed and two villager beds. Build this first."},
	"cottage":{"name":"Cottage", "cost":{"Mosswood":20,"Mosswood Fibre":12,"Flint":8}, "beds":2, "limit":24, "note":"Adds two villager beds. Maximum population: six."},
	"lumber":{"name":"Lumber Camp", "cost":{"Mosswood":8,"Mosswood Fibre":4,"Flint":6}, "beds":0, "limit":6, "note":"Two logging jobs. Each worker gathers 2 Mosswood every 30 seconds."},
	"garden":{"name":"Farm", "cost":{"Mosswood":8,"Mosswood Fibre":6,"Flint":4}, "beds":0, "limit":8, "note":"Two foraging jobs. Each worker gathers 3 Mosswood Fibre every 30 seconds."},
	"quarry":{"name":"Quarry Camp", "cost":{"Mosswood":12,"Mosswood Fibre":4,"Flint":8}, "beds":0, "limit":6, "note":"Two quarry jobs. Each worker gathers 2 Flint every 30 seconds."},
	"store":{"name":"Storehouse", "cost":{"Mosswood":18,"Mosswood Fibre":6,"Flint":12}, "beds":0, "limit":6, "note":"Adds 600 material units to the shared village stockpile (400 base)."}
}
const JOB_ORDER := ["idle", "logging", "foraging", "quarrying"]
const JOBS := {
	"idle":{"name":"Resting", "building":"", "item":"", "amount":0},
	"logging":{"name":"Logger", "building":"lumber", "item":"Mosswood", "amount":2},
	"foraging":{"name":"Forager", "building":"garden", "item":"Mosswood Fibre", "amount":3},
	"quarrying":{"name":"Quarrier", "building":"quarry", "item":"Flint", "amount":2}
}
const PEOPLE := ["Rowan", "Mira", "Edda", "Toren", "Sela", "Jory"]
const WORK_SECONDS := 30.0
const TABLES := {
	"wild":[50,30,15,5,0],
	"sentry":[45,25,20,10,0],
	"guardian":[25,25,20,20,10]
}
const BONUS_NAMES := ["Extra materials", "Coin cache", "Field dressing", "Equipment", "Ancient fragments"]

static func plot_position(index: int) -> Vector3:
	return Vector3(-22.5 + float(index % 8) * 6.5, 0, 18.0 + float(index / 8) * 6.5)

static func cost_text(kind: String) -> String:
	if not BUILDINGS.has(kind): return "Unknown building"
	var parts := PackedStringArray()
	for item in BUILDINGS[kind].cost: parts.append("%d %s" % [BUILDINGS[kind].cost[item],item])
	return " + ".join(parts)

static func table_kind(boss: bool, dungeon: bool) -> String:
	return "guardian" if boss else ("sentry" if dungeon else "wild")

static func bonus_index(kind: String, percentile: int) -> int:
	if not TABLES.has(kind) or percentile<0 or percentile>99: return -1
	var edge := 0
	for i in range(5):
		edge += int(TABLES[kind][i])
		if percentile<edge: return i
	return -1

static func roll(seed_value: int, counter: int, tier: int, region: int, boss: bool, dungeon: bool, frontier: int) -> Dictionary:
	if seed_value<1 or counter<0 or not ExpeditionCatalog.valid_map(tier,region): return {}
	var rng := RandomNumberGenerator.new()
	# Saved seed + saved roll counter; restarting cannot reroll an unchanged checkpoint.
	rng.seed = ("%d:%d:%d:%d:%s:%s" % [seed_value,counter,tier,region,boss,dungeon]).hash()
	var material: String = ["Mosswood","Flint","Mosswood Fibre"][region%3]
	var amount := rng.randi_range(1,2+mini(4,tier))
	var result := {"materials":{material:amount}, "coins":0, "gear":"", "bonus":0}
	var bonus := bonus_index(table_kind(boss,dungeon),rng.randi_range(0,99))
	result.bonus = bonus
	match bonus:
		0: result.materials[material] += rng.randi_range(2,5)*mini(tier,4)
		1: result.coins = rng.randi_range(4,10)*tier
		2: result.materials["Field Dressing"] = 1
		3:
			var max_rank := 2 if frontier>50 else (1 if frontier>10 else 0)
			result.gear = GearCatalog.PREFIX[rng.randi_range(0,max_rank)]+"_"+GearCatalog.TYPES[rng.randi_range(0,7)]
		4: result.materials["Ancient Fragment"] = rng.randi_range(1,2)
	return result

static func describe(drop: Dictionary) -> String:
	var parts := PackedStringArray()
	for item in drop.materials: parts.append("%d %s" % [drop.materials[item],item])
	if int(drop.coins)>0: parts.append("%d coins" % drop.coins)
	if not str(drop.gear).is_empty(): parts.append(str(GearCatalog.item(drop.gear).name))
	return " + ".join(parts)

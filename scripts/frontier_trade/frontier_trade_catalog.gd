class_name FrontierTradeCatalog
extends RefCounted
## M13: trade, settlement identity, specialists and defence groundwork.

const LOCAL_GOODS := ["Mosswood", "Mosswood Fibre", "Flint", "Ash Ore", "River Reed", "Field Dressing", "Ancient Fragment"]
const ROUTE_GOODS := ["Mosswood", "Mosswood Fibre", "Flint", "Ash Ore", "River Reed", "Field Dressing", "Ancient Fragment", "Trade Crate"]
const SPECIALIST_SECONDS := 60.0
const ROUTE_LOAD_SECONDS := 15.0
const MAX_ROUTES := 24
const MAX_ROUTES_PER_SOURCE := 4
const MAX_CRATES := 200
const REPUTATION_THRESHOLDS := [0, 25, 75, 175, 350]
const SPECIALIST_ROLES := ["none", "carpenter", "smith", "herbalist"]
const SPECIALISTS := {
	"carpenter":{"name":"Carpenter", "recipe":{"Mosswood":3,"Mosswood Fibre":2}, "note":"3 wood + 2 fibre -> 1 Trade Crate"},
	"smith":{"name":"Smith", "recipe":{"Flint":3,"Ash Ore":2}, "note":"3 flint + 2 ash ore -> 1 Trade Crate"},
	"herbalist":{"name":"Herbalist", "recipe":{"Mosswood Fibre":3,"River Reed":2}, "note":"3 fibre + 2 reed -> 1 Trade Crate"}
}
const DEFENSE_COSTS := {
	1:{"materials":{"Mosswood":20,"Flint":10},"crates":1},
	2:{"materials":{"Mosswood":40,"Flint":20,"Ash Ore":5},"crates":2},
	3:{"materials":{"Mosswood":60,"Flint":30,"Ash Ore":10},"crates":4}
}

static func reputation_level(points: int) -> int:
	var level := 1
	for i in range(REPUTATION_THRESHOLDS.size()):
		if points >= REPUTATION_THRESHOLDS[i]: level = i + 1
	return level

static func reputation_next(points: int) -> int:
	var level := reputation_level(points)
	return REPUTATION_THRESHOLDS[level] if level < REPUTATION_THRESHOLDS.size() else -1

static func specialist_slots(points: int) -> int:
	return clampi(reputation_level(points) - 1, 0, 3)

static func route_limit(points: int) -> int:
	return clampi(reputation_level(points) - 1, 0, MAX_ROUTES_PER_SOURCE)

static func route_seconds(source: int, destination: int) -> float:
	if source == destination: return 0.0
	var st := FrontierHomesteadCatalog.tier_for_id(source)
	var dt := FrontierHomesteadCatalog.tier_for_id(destination)
	var sr := FrontierHomesteadCatalog.region_for_id(source)
	var dr := FrontierHomesteadCatalog.region_for_id(destination)
	return 60.0 + 15.0 * abs(st - dt) + 4.0 * abs(sr - dr)

static func style_for_region(region: int) -> Dictionary:
	var kind := str(ExpeditionCatalog.palette(region).kind) if region >= 0 and region < ExpeditionCatalog.REGIONS else "forest"
	if kind in ["marsh", "coast"]:
		return {"name":"Reedwater", "trim":Color("66939a"), "ground":Color("496b63"), "banner":Color("9ac4b8")}
	if kind in ["lava", "stone"]:
		return {"name":"Emberstone", "trim":Color("a76a45"), "ground":Color("665149"), "banner":Color("db9b62")}
	if kind in ["crystal", "ice", "rift"]:
		return {"name":"Frostglass", "trim":Color("7d91aa"), "ground":Color("586574"), "banner":Color("b9c9de")}
	if kind in ["bones", "ruins"]:
		return {"name":"Relicward", "trim":Color("a59a78"), "ground":Color("696554"), "banner":Color("d6c99c")}
	if kind == "savanna":
		return {"name":"Sunwood", "trim":Color("a58b56"), "ground":Color("6f6844"), "banner":Color("d8bd73")}
	return {"name":"Greenward", "trim":Color("66805a"), "ground":Color("52634c"), "banner":Color("b2c58c")}

static func style_for_map(map_id: int) -> Dictionary:
	return style_for_region(FrontierHomesteadCatalog.region_for_id(map_id))

static func defense_cost(level: int) -> Dictionary:
	return DEFENSE_COSTS.get(level, {}).duplicate(true)

static func recipe_text(role: String) -> String:
	return str(SPECIALISTS.get(role, {}).get("note", "Unknown specialist"))

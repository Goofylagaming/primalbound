class_name FrontierHomesteadCatalog
extends RefCounted
## M12: one independent homestead record per expedition map.

const HOMESTEADS := ExpeditionCatalog.TIERS * ExpeditionCatalog.REGIONS

static func map_key(tier: int, region: int) -> String:
	var id := ExpeditionCatalog.map_id(tier, region)
	return str(id) if id >= 0 else ""

static func tier_for_id(map_id: int) -> int:
	return 1 + int(map_id / ExpeditionCatalog.REGIONS) if map_id >= 0 and map_id < HOMESTEADS else -1

static func region_for_id(map_id: int) -> int:
	return map_id % ExpeditionCatalog.REGIONS if map_id >= 0 and map_id < HOMESTEADS else -1

static func map_name(map_id: int) -> String:
	var tier := tier_for_id(map_id)
	var region := region_for_id(map_id)
	if tier < 1 or region < 0: return "Unknown homestead"
	return "Tier %d / %s / %s" % [tier, ExpeditionCatalog.NAMES[region], ExpeditionCatalog.TOWNS[region]]

static func production_multiplier(map_id: int) -> int:
	var tier := tier_for_id(map_id)
	return 1 + int((tier - 1) / 3) if tier > 0 else 1

static func regional_bonus_item(region: int) -> String:
	if region <= 0 or region >= ExpeditionCatalog.REGIONS: return ""
	var kind := str(ExpeditionCatalog.palette(region).kind)
	if kind in ["marsh", "coast"]: return "River Reed"
	if kind in ["lava", "stone", "crystal", "ice", "rift", "bones", "ruins"]: return "Ash Ore"
	return "Mosswood Fibre"

static func regional_bonus_amount(map_id: int) -> int:
	var tier := tier_for_id(map_id)
	return 1 + int((tier - 1) / 5) if tier > 0 else 1

static func production_note(map_id: int) -> String:
	var multiplier := production_multiplier(map_id)
	var bonus := regional_bonus_item(region_for_id(map_id))
	var text := "%dx base worker output" % multiplier
	if not bonus.is_empty(): text += " + %d %s per completed work cycle" % [regional_bonus_amount(map_id), bonus]
	return text

static func extra_resource_count(tier: int) -> int:
	return 3 + mini(4, int((tier - 1) / 2))

static func extra_resource_item(tier: int, region: int, index: int) -> String:
	var bonus := regional_bonus_item(region)
	var pool: Array[String] = ["Mosswood", "Mosswood Fibre", "Flint"]
	if not bonus.is_empty(): pool.append(bonus)
	return pool[(index + tier + region) % pool.size()]

static func resource_skill(item: String) -> String:
	if item in ["Flint", "Ash Ore"]: return "Quarrying"
	if item in ["Mosswood Fibre", "River Reed"]: return "Foraging"
	return "Woodcraft"

static func resource_name(item: String) -> String:
	return {
		"Mosswood":"Frontier Timber",
		"Mosswood Fibre":"Frontier Fibre Patch",
		"Flint":"Frontier Stone Outcrop",
		"Ash Ore":"Regional Ore Vein",
		"River Reed":"Regional Reedbed"
	}.get(item, item)

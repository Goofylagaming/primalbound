class_name SettlementCatalog
extends RefCounted
const MAX_LEVEL := 3
const PEOPLE := ["Rowan", "Mira", "Edda", "Toren", "Sela", "Jory", "Aven", "Bryn", "Corin", "Dara", "Elan", "Fenna", "Galen", "Hana", "Ivo", "Kira", "Lenn", "Nola"]

static func upgrade_cost(kind: String, level: int) -> Dictionary:
	if not HomesteadCatalog.BUILDINGS.has(kind) or level < 1 or level >= MAX_LEVEL: return {}
	var cost: Dictionary = HomesteadCatalog.BUILDINGS[kind].cost.duplicate(true)
	for item in cost: cost[item] = int(cost[item]) * (level + 1)
	return cost

static func investment(kind: String, level: int) -> Dictionary:
	var cost: Dictionary = HomesteadCatalog.BUILDINGS[kind].cost.duplicate(true)
	var multiplier := level * (level + 1) / 2
	for item in cost: cost[item] = int(cost[item]) * multiplier
	return cost

static func cost_text(cost: Dictionary) -> String:
	var parts := PackedStringArray()
	for item in cost: parts.append("%d %s" % [cost[item], item])
	return " + ".join(parts)

static func benefit(kind: String, level: int) -> String:
	if kind in ["home", "cottage"]: return "%d resident beds" % (2 * level)
	if kind == "store": return "+%d stock capacity" % (600 * level)
	return "%d gathering jobs" % (2 * level)

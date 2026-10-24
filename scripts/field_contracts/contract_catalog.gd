class_name ContractCatalog
extends RefCounted
## M29 weekly goals and permanent Journey milestones. Rewards use existing World economies.

const EDITION := 1
const MAX_WEEK_EVENTS := 10000
const WEEK_SECONDS := 604800.0
const MONDAY_OFFSET_SECONDS := 259200.0
const WEEKLY_IDS := ["campaign_wins", "gathering", "crafting", "hatching", "featured_region", "mutant_defeats"]
const JOURNEY_IDS := [
	"first_victory", "chart_five_maps", "three_companions", "first_hatch",
	"three_homesteads", "craft_ten", "field_practised", "visit_twenty_maps",
	"first_dungeon", "five_expeditions", "first_prime", "first_mutant"
]

static func week_id_for_ms(timestamp_ms: float) -> int:
	if not is_finite(timestamp_ms) or timestamp_ms < 0.0:
		return 0
	return maxi(0, floori((timestamp_ms / 1000.0 + MONDAY_OFFSET_SECONDS) / WEEK_SECONDS))

static func featured_region(week_id: int) -> int:
	return posmod(week_id * 7 + 3, ExpeditionCatalog.REGIONS)

static func weekly_contracts(week_id: int) -> Array[Dictionary]:
	var region := featured_region(week_id)
	return [
		{"id":"campaign_wins", "category":"Campaign", "name":"Clear the Trail", "description":"Win five campaign encounters.", "event":"campaign_win", "target":5, "reward":{"wallet":{"bones":60}, "coins":80}},
		{"id":"gathering", "category":"Gathering", "name":"Field Supplies", "description":"Complete twelve personal gathering actions.", "event":"gather", "target":12, "reward":{"materials":{"Mosswood":6, "Flint":4}}},
		{"id":"crafting", "category":"Crafting", "name":"Workshop Orders", "description":"Finish three Workshop work orders.", "event":"craft", "target":3, "reward":{"coins":120}},
		{"id":"hatching", "category":"Sanctuary", "name":"A New Hatchling", "description":"Hatch one creature at the Nursery.", "event":"hatch", "target":1, "reward":{"wallet":{"bones":80}, "materials":{"River Reed":4}}},
		{"id":"featured_region", "category":"Exploration", "name":"Featured Region: %s" % ExpeditionCatalog.NAMES[region], "description":"Travel to this region from the World Chart.", "event":"region_visit", "region_id":region, "target":1, "reward":{"coins":100, "materials":{"Ash Ore":4}}},
		{"id":"mutant_defeats", "category":"Mutant Hunts", "name":"Guardian Hunt", "description":"Defeat one Mutant Guardian in a real hunt.", "event":"mutant_defeat", "target":1, "reward":{"wallet":{"mutation_shards":8, "prime_essence":1}}}
	]

static func weekly_contract(id: String, week_id: int) -> Dictionary:
	for contract in weekly_contracts(week_id):
		if str(contract.id) == id:
			return contract
	return {}

static func journey_goals() -> Array[Dictionary]:
	return [
		{"id":"first_victory", "chapter":"Into the Wilds", "name":"First Footing", "description":"Clear your first campaign encounter.", "target":1, "reward":{"coins":80}},
		{"id":"chart_five_maps", "chapter":"Into the Wilds", "name":"Trailfinder", "description":"Visit five expedition maps.", "target":5, "reward":{"title":"trailfinder"}},
		{"id":"three_companions", "chapter":"A Living Sanctuary", "name":"A Full Pack", "description":"Form a three-companion active party.", "target":3, "reward":{"wallet":{"bones":80}}},
		{"id":"first_hatch", "chapter":"A Living Sanctuary", "name":"New Life", "description":"Hatch your first bred companion.", "target":1, "reward":{"wallet":{"bones":100}}},
		{"id":"three_homesteads", "chapter":"Life at the Outpost", "name":"Frontier Neighbours", "description":"Build on three different homesteads.", "target":3, "reward":{"coins":180}},
		{"id":"craft_ten", "chapter":"Life at the Outpost", "name":"Workshop Regular", "description":"Complete ten Workshop work orders.", "target":10, "reward":{"materials":{"Mosswood":8, "Mosswood Fibre":8}}},
		{"id":"field_practised", "chapter":"Tools of the Trade", "name":"Practised Hand", "description":"Complete fifty personal gathering or crafting actions.", "target":50, "reward":{"wallet":{"bones":100}}},
		{"id":"visit_twenty_maps", "chapter":"Tools of the Trade", "name":"Worldwalker", "description":"Visit twenty expedition maps.", "target":20, "reward":{"title":"worldwalker"}},
		{"id":"first_dungeon", "chapter":"Against the Ancients", "name":"Into the Deep", "description":"Clear one expedition dungeon.", "target":1, "reward":{"decoration":"guardian_trophy"}},
		{"id":"five_expeditions", "chapter":"Against the Ancients", "name":"Seasoned Scout", "description":"Collect five completed Sanctuary missions.", "target":5, "reward":{"wallet":{"prime_essence":1}}},
		{"id":"first_prime", "chapter":"Against the Ancients", "name":"Apex Warden", "description":"Awaken one companion as Prime.", "target":1, "reward":{"title":"apex_warden"}},
		{"id":"first_mutant", "chapter":"Against the Ancients", "name":"Guardian Slayer", "description":"Win a real Mutant Guardian hunt.", "target":1, "reward":{"decoration":"mutant_totem"}}
	]

static func journey_goal(id: String) -> Dictionary:
	for goal in journey_goals():
		if str(goal.id) == id:
			return goal
	return {}

static func title_ids() -> Array[String]:
	return ["trailfinder", "worldwalker", "apex_warden"]

static func decoration_ids() -> Array[String]:
	return ["guardian_trophy", "mutant_totem"]

static func reward_text(reward: Dictionary) -> String:
	var parts: Array[String] = []
	if int(reward.get("coins", 0)) > 0:
		parts.append("%d Expedition Coins" % int(reward.coins))
	var wallet: Dictionary = reward.get("wallet", {})
	for key in ["bones", "prime_essence", "mutation_shards"]:
		if int(wallet.get(key, 0)) > 0:
			parts.append("%d %s" % [int(wallet[key]), {"bones":"Bones", "prime_essence":"Prime Essence", "mutation_shards":"Mutation Shards"}[key]])
	var materials: Dictionary = reward.get("materials", {})
	for key in materials:
		parts.append("%s ×%d" % [str(key), int(materials[key])])
	if not str(reward.get("title", "")).is_empty():
		parts.append("Title: %s" % str(reward.title).replace("_", " ").capitalize())
	if not str(reward.get("decoration", "")).is_empty():
		parts.append("Outpost decoration: %s" % str(reward.decoration).replace("_", " ").capitalize())
	return " · ".join(parts) if not parts.is_empty() else "No reward"

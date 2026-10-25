class_name M32Catalog
extends RefCounted
## M32 uses stable map identities and player-confirmed, active-play activities.

const EVENT_IDS := ["migration", "predator_hunt", "caravan_distress", "resource_bloom", "fossil_exposure", "rift_anomaly", "settlement_warning", "nest_track_chain", "severe_storm", "bestiary_sighting"]
const EVENT_NAMES := ["Migrating Herd", "Predator Hunt", "Caravan Distress", "Rare Resource Bloom", "Fossil Exposure", "Rift Anomaly", "Settlement Raid Warning", "Rare Nest / Track Chain", "Severe Storm", "Rare Bestiary Sighting"]
const OPERATION_IDS := ["survey", "hunt", "recover", "escort", "explore"]
const OPERATION_NAMES := ["Survey", "Hunt", "Recover", "Escort", "Explore"]
const SUPPLY_IDS := ["none", "field_kit"]
const SUPPLY_COSTS := {"none": {}, "field_kit": {"Field Dressing": 1, "River Reed": 2}}
const CHALLENGE_ID := "trailblazer_deep_route"
const MAX_MAP_ID := ExpeditionCatalog.TIERS * ExpeditionCatalog.REGIONS - 1

static func operation_name(id: String) -> String:
	var index := OPERATION_IDS.find(id)
	return OPERATION_NAMES[index] if index >= 0 else ""

static func event_for_map(map_id: int) -> Dictionary:
	if map_id < 0 or map_id > MAX_MAP_ID:
		return {}
	var tier := 1 + int(map_id / ExpeditionCatalog.REGIONS)
	var region := map_id % ExpeditionCatalog.REGIONS
	var kind := str(ExpeditionCatalog.palette(region).get("kind", "forest"))
	var choices: Array[String]
	match kind:
		"forest", "savanna": choices = ["migration", "predator_hunt", "resource_bloom"]
		"marsh", "coast": choices = ["caravan_distress", "resource_bloom", "predator_hunt"]
		"bones", "ruins", "stone": choices = ["fossil_exposure", "settlement_warning", "caravan_distress"]
		"lava", "ice", "crystal", "rift": choices = ["rift_anomaly", "resource_bloom", "predator_hunt"]
		_: choices = EVENT_IDS
	var index := posmod(map_id * 7 + tier * 3 + region, choices.size())
	var id := choices[index]
	# Keep the original biome event selection stable except for a small, fixed
	# subset of unclaimed maps that now host the three omitted Master Log events.
	# Completed maps remain completed, so this catalog expansion cannot pay twice.
	var event_roll := posmod(map_id, 67)
	if event_roll == 5 and kind in ["forest", "savanna", "marsh", "coast"]:
		id = "nest_track_chain"
	elif event_roll == 17:
		id = "severe_storm"
	elif event_roll == 29:
		id = "bestiary_sighting"
	var name_index := EVENT_IDS.find(id)
	var title: String = EVENT_NAMES[name_index]
	var description := "A stable regional event shaped by the local biome and Expedition Tier %d. It remains available until resolved." % tier
	match id:
		"migration": description = "A rare herd is crossing the %s. Follow its tracks to add a sighting and track evidence to the Living Bestiary." % ExpeditionCatalog.NAMES[region]
		"predator_hunt": description = "Fresh predator signs lead away from the route. Track and drive off the threat."
		"caravan_distress": description = "A stranded caravan needs a hand. Secure its supplies and help the travellers move on."
		"resource_bloom": description = "A short-lived-looking resource bloom has taken root here. It is safely preserved until you choose to gather it."
		"fossil_exposure": description = "Recent weather exposed fossil material in the local ground. Recover the evidence without disturbing the rest of the site."
		"rift_anomaly": description = "An unstable rift is affecting this region. Survey it from a safe distance."
		"settlement_warning": description = "Nearby residents have warned of a raid. Defend the supply camp before the threat reaches it."
		"nest_track_chain": description = "Follow a chain of fresh tracks to a rare nest. Record the species evidence and leave the nesting ground undisturbed."
		"severe_storm": description = "A severe storm is moving across the region. Secure exposed supplies and survey the changed terrain after it passes."
		"bestiary_sighting": description = "A rare creature has been sighted nearby. Confirm its identity and add a permanent observation to the Living Bestiary."
	var species_id := FieldGuideCatalog.species_for_map(map_id, 0) if id in ["migration", "predator_hunt", "settlement_warning", "nest_track_chain", "bestiary_sighting"] else ""
	var research_events: Array[String] = []
	match id:
		"migration": research_events = ["seen", "tracks"]
		"nest_track_chain": research_events = ["seen", "tracks"]
		"bestiary_sighting": research_events = ["seen"]
		"predator_hunt", "settlement_warning": research_events = ["defeated"]
	return {"id": id, "name": title, "description": description, "map_id": map_id, "tier": tier, "region": region, "biome": kind, "seed": 32000 + map_id * 7919 + tier * 101, "species_id": species_id, "research_events": research_events}

static func event_reward(id: String, tier: int) -> Dictionary:
	var bones := 0
	var cargo: Dictionary = {}
	match id:
		"migration": bones = 4 * tier; cargo = {"River Reed": 1 + tier}
		"predator_hunt": bones = 10 * tier; cargo = {"Flint": 1 + tier}
		"caravan_distress": bones = 6 * tier; cargo = {"Mosswood": 1 + tier, "Mosswood Fibre": 1 + tier}
		"resource_bloom": bones = 3 * tier; cargo = {"River Reed": 2 + tier}
		"fossil_exposure": bones = 8 * tier; cargo = {"Ancient Fragment": 1, "Flint": tier}
		"rift_anomaly": bones = 7 * tier; cargo = {"Ash Ore": 1 + tier}
		"settlement_warning": bones = 12 * tier; cargo = {"Field Dressing": 1, "Flint": 1 + tier}
		"nest_track_chain": bones = 6 * tier; cargo = {"Field Dressing": 1, "River Reed": 1 + tier}
		"severe_storm": bones = 8 * tier; cargo = {"Mosswood Fibre": 1 + tier, "Flint": 1}
		"bestiary_sighting": bones = 5 * tier; cargo = {"Mosswood": 1 + tier, "River Reed": 1}
	return {"bones": bones, "cargo": cargo}

static func event_needs_combat(id: String) -> bool:
	return id in ["predator_hunt", "settlement_warning"]

static func operation_seed(operation_id: int, map_id: int, operation_type: String, challenge: bool) -> int:
	var type_index := maxi(0, OPERATION_IDS.find(operation_type))
	return 3200003 + (map_id + 1) * 7919 + operation_id * 104729 + type_index * 1543 + (65537 if challenge else 0)

static func _node(node_id: String, kind: String, name: String, description: String) -> Dictionary:
	return {"id": node_id, "kind": kind, "name": name, "description": description}

static func operation_nodes(seed: int, operation_type: String) -> Array[Dictionary]:
	var variation := posmod(seed, 3)
	var first: String = ["Follow the trail", "Survey the crossing", "Check the field marker"][variation]
	var middle: String = ["Secure the site", "Handle the encounter", "Protect the supply line"][posmod(int(seed / 3), 3)]
	var final: String = ["Record the evidence", "Recover the objective", "Mark the safe return route"][posmod(int(seed / 7), 3)]
	var open_nodes: Array[Dictionary] = []
	match operation_type:
		"survey": open_nodes = [_node("survey-trail", "survey", first, "Study tracks, terrain and signs before moving on."), _node("survey-encounter", "encounter", middle, "A regional threat is guarding the evidence."), _node("survey-evidence", "survey", final, "Record the survey and prepare to extract.")]
		"hunt": open_nodes = [_node("hunt-trail", "survey", first, "Follow the target's signs to its territory."), _node("hunt-encounter", "encounter", "Drive off the predator", "Defeat the marked predator. Ordinary campaign progress and first-clear rewards are not affected."), _node("hunt-evidence", "survey", "Record the hunt", "Secure tracks and evidence from the encounter.")]
		"recover": open_nodes = [_node("recover-site", "survey", first, "Locate the exposed cache or fossil site."), _node("recover-encounter", "encounter", middle, "Clear the area before recovering the supplies."), _node("recover-cache", "recover", "Recover supplies", "Secure the reviewed materials for extraction.")]
		"escort": open_nodes = [_node("escort-signal", "survey", "Answer the distress signal", "Reach the caravan and check its route."), _node("escort-encounter", "encounter", "Defend the travellers", "Drive off the threat before the caravan moves."), _node("escort-delivery", "survey", "Guide the caravan onward", "Confirm the supply hand-off and choose whether to continue.")]
		_: open_nodes = [_node("explore-trail", "survey", first, "Follow a seeded trail to an uncharted point."), _node("explore-encounter", "encounter", middle, "Clear the route through the local encounter."), _node("explore-find", "recover", final, "Collect the discovery and mark your route home.")]
	open_nodes.append(_node("deep-supply", "recover", "Find the deeper cache", "Recover the extra supplies on the reviewed deep route."))
	open_nodes.append(_node("deep-encounter", "encounter", "Face the deep-route threat", "Defeat the final threat, then extract with the reviewed deep-route reward."))
	return open_nodes

static func operation_reward(operation_type: String, tier: int) -> Dictionary:
	var bones := 5 * tier
	var cargo: Dictionary = {"River Reed": 2}
	match operation_type:
		"hunt": bones = 9 * tier; cargo = {"Flint": 2 + tier}
		"recover": bones = 7 * tier; cargo = {"Ancient Fragment": 1, "Flint": tier}
		"escort": bones = 6 * tier; cargo = {"Field Dressing": 1, "Mosswood Fibre": 2}
		"explore": bones = 5 * tier; cargo = {"Mosswood": 1 + tier, "River Reed": 1}
	return {"bones": bones, "cargo": cargo}

static func deep_reward(base: Dictionary) -> Dictionary:
	var out := {"bones": int(int(base.get("bones", 0)) * 3 / 2), "cargo": {}}
	for item in base.get("cargo", {}):
		out.cargo[item] = maxi(1, int(int(base.cargo[item]) * 3 / 2))
	return out

static func challenge_route_id(map_id: int, operation_type: String) -> String:
	return "%s-%d-%s" % [CHALLENGE_ID, map_id, operation_type]

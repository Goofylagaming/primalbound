extends Node

var checks := 0
var failures: Array[String] = []

func check(ok: bool, message: String) -> void:
	checks += 1
	if not ok:
		failures.append(message)
		push_error("FAIL: " + message)

func _ready() -> void:
	var observed: Dictionary = {}
	var examples: Dictionary = {}
	for map_id in range(M32Catalog.MAX_MAP_ID + 1):
		var definition := M32Catalog.event_for_map(map_id)
		var id := str(definition.get("id", ""))
		observed[id] = true
		if not examples.has(id):
			examples[id] = map_id
	check(M32Catalog.EVENT_IDS.size() == 10 and M32Catalog.EVENT_IDS.size() == M32Catalog.EVENT_NAMES.size(), "M32 regional catalog exposes ten named event families")
	var all_reachable := true
	for id in M32Catalog.EVENT_IDS:
		all_reachable = all_reachable and observed.has(id)
		var reward := M32Catalog.event_reward(id, 1)
		all_reachable = all_reachable and M32State._valid_reward(reward)
		all_reachable = all_reachable and reward.keys().size() == 2 and int(reward.get("bones", 0)) > 0
	check(all_reachable, "every event family is reachable on the world map and grants only valid Bones and physical cargo")
	check(str(M32Catalog.event_for_map(0).get("id", "")) == "migration", "the existing Mosswatch migration event keeps its identity")
	var expected_research := {
		"nest_track_chain": ["tracks"],
		"severe_storm": [],
		"bestiary_sighting": ["seen"]
	}
	var new_events_valid := true
	for id in expected_research:
		var map_id := int(examples.get(id, -1))
		var definition := M32Catalog.event_for_map(map_id)
		new_events_valid = new_events_valid and map_id >= 0 and M32State._valid_reward(M32Catalog.event_reward(id, 1))
		if id != "severe_storm":
			new_events_valid = new_events_valid and FieldGuideCatalog.valid_id(str(definition.get("species_id", "")))
		for evidence in expected_research[id]:
			new_events_valid = new_events_valid and evidence in definition.get("research_events", [])
		if id == "severe_storm":
			new_events_valid = new_events_valid and "storm" in str(definition.get("description", "")).to_lower()
		var state := M32State.new()
		state.map_visits = [map_id]
		var result := state.claim_regional_event(map_id, state.event_token(map_id)) if map_id >= 0 else {"ok": false}
		new_events_valid = new_events_valid and bool(result.get("ok", false)) and state.event_completed(map_id)
	check(new_events_valid, "new nest, storm and Bestiary events resolve atomically with their correct research context")
	print("[Primalbound World] M36.4 EVENTS %s: %d checks / ten regional event families and existing-economy rewards" % ["PASS" if failures.is_empty() else "FAIL", checks])
	get_tree().quit(1 if not failures.is_empty() else 0)

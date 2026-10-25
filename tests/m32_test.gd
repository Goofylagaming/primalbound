extends Node

var checks := 0
var failures: Array[String] = []

func check(ok: bool, message: String) -> void:
	checks += 1
	if not ok:
		failures.append(message)
		push_error("FAIL: " + message)

func _ready() -> void:
	var state := M32State.new()
	var event := M32Catalog.event_for_map(0)
	check(event == M32Catalog.event_for_map(0) and int(event.map_id) == 0 and int(event.tier) == 1, "regional event identity is deterministic for a visited map")
	check(str(event.id) in M32Catalog.EVENT_IDS and M32Catalog.event_reward(str(event.id), 1).has("bones"), "regional events use the locked event catalog and existing Bones/material rewards")
	check(FieldGuideCatalog.valid_id(str(event.get("species_id", ""))) and "tracks" in event.get("research_events", []), "rare herd events connect stable species IDs to Living Bestiary track research")
	var observed_event_ids: Dictionary = {}
	for map_id in range(M32Catalog.MAX_MAP_ID + 1):
		var definition := M32Catalog.event_for_map(map_id)
		observed_event_ids[str(definition.get("id", ""))] = true
	check(M32Catalog.EVENT_IDS.size() == M32Catalog.EVENT_NAMES.size() and observed_event_ids.size() == M32Catalog.EVENT_IDS.size(), "all ten regional event families are reachable across the World map catalog")
	check(M32State.normalize_map_ids([0.0, 72.0, 72, -1.0, 1.5]) == [0, 72], "JSON-number map IDs retain valid event completion records after reload")
	var families_valid := true
	for event_id in M32Catalog.EVENT_IDS:
		families_valid = families_valid and observed_event_ids.has(event_id)
		var reward := M32Catalog.event_reward(event_id, 1)
		families_valid = families_valid and M32State._valid_reward(reward)
	check(families_valid, "all regional event families have reachable definitions and valid existing-economy rewards")
	var nest_found := false
	var storm_found := false
	var bestiary_found := false
	for map_id in range(M32Catalog.MAX_MAP_ID + 1):
		var definition := M32Catalog.event_for_map(map_id)
		match str(definition.get("id", "")):
			"nest_track_chain":
				nest_found = FieldGuideCatalog.valid_id(str(definition.get("species_id", ""))) and "tracks" in definition.get("research_events", [])
			"severe_storm": storm_found = "storm" in str(definition.get("description", "")).to_lower()
			"bestiary_sighting": bestiary_found = FieldGuideCatalog.valid_id(str(definition.get("species_id", ""))) and "seen" in definition.get("research_events", [])
	check(nest_found and storm_found and bestiary_found, "new nest, severe-storm and rare Bestiary events grant the right research context")
	state.map_visits = [0]
	var token := state.event_token(0)
	var stale_event := state.claim_regional_event(0, "stale-review")
	check(not bool(stale_event.get("ok", false)) and not state.event_completed(0), "stale regional event reviews cannot claim or mark progress")
	var changed_review := state.event_token(0)
	state.inventory["Mosswood"] = state.count("Mosswood") + 1
	var changed_event := state.claim_regional_event(0, changed_review)
	check(not bool(changed_event.get("ok", false)) and not state.event_completed(0), "event reviews expire when the wallet, pack or shared stockpile changes")
	state.inventory["Mosswood"] = maxi(0, state.count("Mosswood") - 1)
	if state.count("Mosswood") == 0:
		state.inventory.erase("Mosswood")
	var bag_before := state.inventory.duplicate(true)
	state.creature_wallet.bones = MissionLodgeCatalog.WALLET_CAPS.bones
	var full_wallet := state.claim_regional_event(0, state.event_token(0))
	check(not bool(full_wallet.get("ok", false)) and not state.event_completed(0) and state.inventory == bag_before, "full Bones wallet rejects the entire event reward with no partial cargo")
	state.creature_wallet.bones = 0
	token = state.event_token(0)
	var event_result := state.claim_regional_event(0, token)
	var bones_after_event := state.wallet_count("bones")
	check(bool(event_result.get("ok", false)) and state.event_completed(0) and bones_after_event > 0, "resolving an event commits its reviewed Bones and cargo")
	var species_id := str(event.species_id)
	check(bool(state.codex_entry(species_id).seen) and bool(state.codex_entry(species_id).tracks), "regional herd sighting records visible Field Guide evidence")
	var duplicate_event := state.claim_regional_event(0, token)
	check(not bool(duplicate_event.get("ok", false)) and state.wallet_count("bones") == bones_after_event, "event completion cannot be claimed twice")
	check(state.pending_event_map_ids().is_empty(), "the Journal event index updates after the event is resolved")

	state.inventory["Field Dressing"] = 1
	state.inventory["River Reed"] = 2
	var quote := state.operation_quote(0, "survey", -1, "field_kit", false)
	check(bool(quote.get("ok", false)) and quote.terms.supplies == {"Field Dressing": 1, "River Reed": 2}, "operation review shows the exact optional supply loadout")
	var stale_quote := quote.duplicate(true)
	state.inventory["Flint"] = state.count("Flint") + 1
	var stale_start := state.start_operation(stale_quote, str(stale_quote.token))
	check(not bool(stale_start.get("ok", false)) and state.m32_meta.active_operation.is_empty() and int(state.m32_meta.next_operation_id) == 1, "changed pack/material terms reject stale dispatch without spending supplies or an operation ID")
	state.inventory["Flint"] = maxi(0, state.count("Flint") - 1)
	if state.count("Flint") == 0:
		state.inventory.erase("Flint")
	quote = state.operation_quote(0, "survey", -1, "field_kit", false)
	var start := state.start_operation(quote, str(quote.token))
	check(bool(start.get("ok", false)) and str(state.m32_meta.active_operation.id) == "operation-1", "operation dispatch saves the seed, route, supplies, reward previews and pack order")
	check(state.count("Field Dressing") == 0 and state.count("River Reed") == 0, "reviewed field-kit supplies are loaded exactly once at dispatch")
	var active: Dictionary = state.m32_meta.active_operation
	var operation_id := str(active.id)
	check(state.advance_operation_step(operation_id, 0).ok and int(state.m32_meta.active_operation.step) == 1, "field objective advances from the saved operation snapshot")
	var protected_encounter := state.advance_operation_step(operation_id, 1)
	check(not bool(protected_encounter.get("ok", false)) and int(state.m32_meta.active_operation.step) == 1, "operation encounter objectives cannot be skipped without a defeated threat")
	check(state.complete_operation_encounter(operation_id, 1).ok and int(state.m32_meta.active_operation.step) == 2, "operation combat advances only after the marked threat is defeated")
	check(state.advance_operation_step(operation_id, 2).ok and int(state.m32_meta.active_operation.step) == 3, "the third operation objective reaches the explicit extract/continue choice")
	var base_reward: Dictionary = state.m32_meta.active_operation.base_reward.duplicate(true)
	var base_extract := state.extract_operation(operation_id, 3)
	check(bool(base_extract.get("ok", false)) and state.m32_meta.active_operation.is_empty() and state.m32_meta.operation_history.size() == 1, "base extraction grants one atomic reward and closes the active operation")
	check(base_extract.reward == base_reward and not state.extract_operation(operation_id, 3).ok, "repeated extraction cannot award the same operation twice")

	var challenge := state.operation_quote(0, "explore", -1, "none", true)
	var challenge_start := state.start_operation(challenge, str(challenge.token))
	check(bool(challenge_start.get("ok", false)) and bool(state.m32_meta.active_operation.challenge), "seeded challenge route starts without a timed expiry")
	var challenge_id := str(state.m32_meta.active_operation.id)
	for step in range(3):
		var node: Dictionary = state.m32_meta.active_operation.nodes[step]
		var result := state.complete_operation_encounter(challenge_id, step) if str(node.kind) == "encounter" else state.advance_operation_step(challenge_id, step)
		check(bool(result.get("ok", false)), "challenge objective %d can be resolved through its matching action" % (step + 1))
	check(not state.extract_operation(challenge_id, 3).ok and state.continue_operation(challenge_id, 3).ok, "challenge route requires an explicit continue choice after three objectives")
	for step in range(3, 5):
		var node: Dictionary = state.m32_meta.active_operation.nodes[step]
		var result := state.complete_operation_encounter(challenge_id, step) if str(node.kind) == "encounter" else state.advance_operation_step(challenge_id, step)
		check(bool(result.get("ok", false)), "deep challenge objective %d is saved" % (step + 1))
	var bones_before_challenge := state.wallet_count("bones")
	var challenge_extract := state.extract_operation(challenge_id, 5)
	var route_id := M32Catalog.challenge_route_id(0, "explore")
	check(bool(challenge_extract.get("ok", false)) and state.wallet_count("bones") == bones_before_challenge, "challenge extraction grants its record without economic rewards")
	check(int(state.m32_meta.challenge_records[route_id].clears) == 1 and int(state.m32_meta.challenge_records[route_id].best_score) == 5, "seeded challenge clear is kept as a permanent five-objective record")
	var readiness := state.readiness_index()
	var readiness_ok := true
	for key in ["events", "missions", "eggs", "crafts", "contracts", "journey"]:
		readiness_ok = readiness_ok and readiness.has(key)
	check(readiness_ok, "Journal readiness index aggregates existing facility and return states")

	var legacy_state := M31State.new()
	legacy_state.restore(state.snapshot())
	var source := {"version": M31Save.M31_VERSION, "tier": 1, "region": 0, "dungeon": false, "health": 100.0, "position": [-49.0, 0.2, 45.0], "state": legacy_state.snapshot()}
	var source_bytes := JSON.stringify(source)
	var migrated := M32Save.migrate_m31(source)
	check(M31Save.valid(source) and M32Save.valid(migrated) and int(migrated.version) == M32Save.M32_VERSION, "M32 creates schema 320 from a valid M31 state")
	check(JSON.stringify(source) == source_bytes and not source.state.has("m32_meta"), "M31 source data remains untouched by migration")
	var invalid := migrated.duplicate(true)
	invalid.state.m32_meta.edition = 2
	check(not M32Save.valid(invalid), "unknown M32 save editions fail closed")
	var replayed_id: Dictionary = migrated.duplicate(true)
	replayed_id.state = state.snapshot()
	replayed_id.state.m32_meta.next_operation_id = 1
	check(not M32Save.valid(replayed_id), "save validation rejects operation IDs that could replay completed rewards")
	print("[Primalbound World] M32 CORE PASS: %d checks / event ledger, review tokens, active operations, challenge records and save migration" % checks if failures.is_empty() else "FAIL: M32 core / %d failures" % failures.size())
	get_tree().quit(1 if not failures.is_empty() else 0)

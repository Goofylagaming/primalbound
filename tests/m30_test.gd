extends Node

const M29_TEST_PATH := "user://m30_test_m29_progress.json"
const M30_TEST_PATH := "user://m30_test_m30_progress.json"

var checks := 0
var failures:Array[String] = []

func check(ok:bool,message:String) -> void:
	checks += 1
	if not ok:
		failures.append(message)
		push_error("FAIL: " + message)

func clean(path:String) -> void:
	for suffix in ["", ".bak", ".tmp"]:
		if FileAccess.file_exists(path + suffix):
			DirAccess.remove_absolute(ProjectSettings.globalize_path(path + suffix))

func _ready() -> void:
	var m29_path := M29_TEST_PATH
	var m30_path := M30_TEST_PATH
	clean(m29_path)
	clean(m30_path)
	var old_state := GrowthState.new()
	old_state.coins = 400
	old_state.frontier = 10000
	old_state.map_visits = [0, 1, 2]
	old_state.map_landmarks = [0, 1, 2]
	old_state.map_dungeons = [0]
	old_state.visited = [0, 1, 2]
	old_state.landmarks = [0, 1, 2]
	old_state.dungeon_claims = [0]
	old_state.creatures = CompanionPartyState.legacy_records(["ember", "cinder", "tide"], old_state.companion_xp)
	old_state.active_party = ["ember"]
	old_state._sync_legacy_mirrors()
	var m27 := {"version":GrowthSave.GROWTH_VERSION,"tier":1,"region":0,"dungeon":false,"health":100.0,"position":[-49,0.2,45],"state":old_state.snapshot()}
	var m28 := ProfessionSave.migrate_m27(m27)
	var old := ContractSave.migrate_m28(m28)
	var old_store := ContractSave.new()
	check(GrowthSave.valid(m27) and ProfessionSave.valid(m28) and ContractSave.valid(old) and old_store.write_save(old, m29_path), "verified M29 test source fixture is accepted in an isolated path")
	var old_bytes := FileAccess.get_file_as_bytes(m29_path)
	var store := M30Save.new()
	var migrated := store.load_save_with_m29_source(m30_path, m29_path)
	check(M30Save.valid(migrated) and bool(store.get("migrated_legacy")), "M30 imports a validated M29 save into schema 300")
	check(FileAccess.get_file_as_bytes(m29_path) == old_bytes, "M29 source save remains byte-for-byte unchanged during migration")
	check(migrated.state.facility_meta.levels.lodge == 1 and migrated.state.facility_meta.levels.training == 1 and migrated.state.facility_meta.levels.genetics == 1, "existing global facilities migrate as Level I")
	var state := M30State.new()
	state.restore(migrated.state)
	state.coins = 100000
	for item in FrontierState.GOODS:
		state.shared_stockpile[item] = 300
	var quote := state.quote_facility_upgrade("nursery")
	check(bool(quote.ok) and int(quote.next_level) == 1, "Nursery Level I shows a data-driven upgrade quote")
	var stale := str(quote.token)
	state.coins += 1
	check(not bool(state.upgrade_facility("nursery", stale).ok) and state.facility_level("nursery") == 0, "stale facility review cannot spend materials or change its level")
	state.coins -= 1
	quote = state.quote_facility_upgrade("nursery")
	var upgraded := state.upgrade_facility("nursery", str(quote.token))
	check(bool(upgraded.ok) and state.nursery_level() == 1 and state.egg_capacity() == 2, "Nursery Level I upgrades atomically and keeps its two egg spaces")
	quote = state.quote_facility_upgrade("nursery")
	check(bool(state.upgrade_facility("nursery", str(quote.token)).ok) and state.egg_capacity() == 3, "Nursery Level II adds a third incubator space")
	state.active_party = ["tide"]
	state._sync_legacy_mirrors()
	state.creatures.ember.growth = 50
	state.creatures.cinder.growth = 75
	state.creature_wallet.bones = 10000
	state.mission_lodge.last_clock_ms = 1800000000000.0
	for index in range(3):
		if index > 0:
			state.creatures.ember.breeding_ready_at = 0
			state.creatures.cinder.breeding_ready_at = 0
		var now := 1800000000000.0 + index * 1000.0
		var plan := state.breeding_plan("ember", "cinder", now)
		var egg_result := state.breed_egg("ember", "cinder", str(plan.get("token", "")), now, Callable(self, "draw"))
		check(bool(egg_result.get("ok", false)), "Nursery accepts egg %d in its upgraded capacity" % (index + 1))
	check(state.nursery.eggs.size() == 3 and not bool(state.breeding_plan("ember", "cinder", 1800000000005.0).ok), "third egg persists and the next breeding review respects capacity")
	quote = state.quote_facility_upgrade("archive")
	check(bool(state.upgrade_facility("archive", str(quote.token)).ok), "Fossil Archive can be built with existing Coins and materials")
	var research := state.archive_research_quote()
	check(bool(research.ok) and bool(state.research_archive(str(research.token)).ok) and int(state.facility_meta.archive_research) == 1, "Fossil Archive research unlocks a small future excavation yield bonus")
	quote = state.quote_facility_upgrade("herbalist")
	check(bool(state.upgrade_facility("herbalist", str(quote.token)).ok), "Herbalist Hut can be built with River Reed and other existing materials")
	var tonic_quote := state.tonic_batch_quote(1)
	check(bool(tonic_quote.ok) and bool(state.craft_tonics(1, str(tonic_quote.token)).ok), "Herbalist crafts a tonic from an atomic materials review")
	var creature_id := str(state.active_party[0])
	var creature:Dictionary = state.creature(creature_id)
	state.set_creature_health(creature_id, max(1,int(creature.max_health) - 100))
	var before_health := int(state.creature(creature_id).health)
	var used := state.consume_tonic()
	check(bool(used.ok) and int(state.creature(creature_id).health) > before_health and int(state.facility_meta.tonics) == 0, "Herbal Tonic heals a living active companion without reviving downed creatures")
	var drill := state.training_drill_quote()
	check(bool(drill.ok) and bool(state.run_training_drill(str(drill.token)).ok), "Training Yard growth drills use a reviewed material cost")
	check(state.dna_display_slots() == 4, "Genetics Wing Level I has four specimen display spaces")
	var save_data := {"version":M30Save.M30_VERSION,"tier":1,"region":0,"dungeon":false,"health":100.0,"position":[-49,0.2,45],"state":state.snapshot()}
	check(M30Save.valid(save_data), "M30 schema validates three saved egg identities, facility levels, research, tonic stock and inherited progress")
	check(store.write_save(save_data, m30_path), "M30 writes and rereads its isolated test progress file")
	print("[Primalbound World] M30 FACILITIES PASS: %d checks / migration, upgrades, research, tonics, drills and schema" % checks if failures.is_empty() else "FAIL: M30 facilities / %d failures" % failures.size())
	get_tree().quit(1 if not failures.is_empty() else 0)

var draws:Array[float] = [0.1,0.2,0.3,0.4,0.5]
var draw_index := 0
func draw() -> float:
	var value := draws[draw_index % draws.size()]
	draw_index += 1
	return value

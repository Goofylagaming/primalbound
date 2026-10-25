extends Node

const NOW := 1800000000000.0
const RELOAD_PATH := "user://m29_separate_process.json"
const M28_TEST_PATH := "user://m29_test_m28_progress.json"
const M29_TEST_PATH := "user://m29_test_m29_progress.json"
var checks := 0
var failures: Array[String] = []

func check(ok: bool, message: String) -> void:
	checks += 1
	if not ok:
		failures.append(message)
		push_error("FAIL: " + message)

func clean(path: String) -> void:
	for suffix in ["", ".bak", ".tmp"]:
		if FileAccess.file_exists(path + suffix): DirAccess.remove_absolute(ProjectSettings.globalize_path(path + suffix))

func m28_fixture() -> Dictionary:
	var state := GrowthState.new()
	state.creature_wallet.bones = 9876
	return ProfessionSave.migrate_m27({"version":GrowthSave.GROWTH_VERSION, "tier":1, "region":0, "dungeon":false, "health":100.0, "position":[-49, 0.2, 45], "state":state.snapshot()})

func add_events(state: ContractState, kind: String, amount: int, timestamp: float = NOW) -> void:
	for _i in range(amount):
		state.record_contract_event(kind, 0, 0, timestamp)

func _ready() -> void:
	var old_path := M28_TEST_PATH
	var new_path := M29_TEST_PATH
	clean(old_path); clean(new_path); clean(RELOAD_PATH)
	var old := m28_fixture()
	var old_store := ProfessionSave.new()
	check(ProfessionSave.valid(old) and old_store.write_save(old, old_path), "schema-280 M28 fixture is valid")
	var source_bytes := FileAccess.get_file_as_bytes(old_path)
	var store := ContractSave.new()
	var migrated := store.load_save_with_legacy_source(new_path, old_path)
	check(ContractSave.valid(migrated) and int(migrated.version) == 290 and store.migrated_legacy, "M29 imports valid M28 data into schema 290")
	check(FileAccess.get_file_as_bytes(old_path) == source_bytes, "M28 source save remains byte-for-byte unchanged")
	check(store.write_save(migrated, new_path) and FileAccess.file_exists(new_path), "M29 writes its own schema-290 progress file")
	var malformed := migrated.duplicate(true)
	malformed.state.contract_meta.events.append({"id":"event-1", "week_id":1, "kind":"gather", "completed_at_ms":NOW, "region_id":0})
	check(not ContractSave.valid(malformed), "save validation rejects malformed or incomplete event records")

	var state := ContractState.new()
	state.mission_lodge.last_clock_ms = NOW
	state.contract_meta.week_id = ContractCatalog.week_id_for_ms(NOW)
	for kind in ["campaign_win", "gather", "craft", "hatch", "region_visit", "mutant_defeat"]:
		check(state.record_contract_event(kind, 0, 0, NOW), "timestamped event accepted: " + kind)
	check(state.contract_meta.events.size() == 6 and ContractSave.valid({"version":290,"tier":1,"region":0,"dungeon":false,"health":100.0,"position":[-49,0.2,45],"state":state.snapshot()}), "all six explicit event types persist in schema 290")

	var backlog := ContractState.new()
	backlog.mission_lodge.last_clock_ms = NOW
	backlog.contract_meta.week_id = ContractCatalog.week_id_for_ms(NOW)
	var meta := {"completed":[]}
	var old_job := {"id":1,"kind":"ammo","item":"Stone Arrow","label":"Stone Arrows","amount":2,"duration":40.0,"ready_at":NOW - 9.0 * ContractCatalog.WEEK_SECONDS * 1000.0}
	backlog._finish_job(meta, old_job)
	check(backlog.contract_meta.events.is_empty(), "pre-week offline Workshop backlog does not earn a current-week contract")
	var current_job := old_job.duplicate(true)
	current_job.id = 2
	current_job.ready_at = NOW - 3600000.0
	backlog._finish_job(meta, current_job)
	check(backlog.weekly_contract_rows(NOW).filter(func(row: Dictionary): return row.id == "crafting")[0].progress == 1, "a Workshop order finished during the protected week is credited")

	var weekly := ContractState.new()
	weekly.mission_lodge.last_clock_ms = NOW
	weekly.contract_meta.week_id = ContractCatalog.week_id_for_ms(NOW)
	add_events(weekly, "campaign_win", 5)
	var stale_quote := weekly.quote_weekly_claim(["campaign_wins"])
	weekly.coins += 1
	check(not weekly.claim_weekly(["campaign_wins"], str(stale_quote.get("token", ""))).ok, "changed wallet rejects a stale review token")
	weekly.coins -= 1
	var quote := weekly.quote_weekly_claim(["campaign_wins"])
	var before_coins := weekly.coins
	var before_bones := weekly.wallet_count("bones")
	var paid := weekly.claim_weekly(["campaign_wins"], str(quote.get("token", "")))
	check(paid.ok and weekly.coins == before_coins + 80 and weekly.wallet_count("bones") == before_bones + 60, "weekly claim grants its frozen Coins and Bones reward")
	check(not weekly.claim_weekly(["campaign_wins"], str(quote.get("token", ""))).ok and weekly.coins == before_coins + 80, "repeat claim is idempotently rejected")

	var full := ContractState.new()
	full.mission_lodge.last_clock_ms = NOW
	full.contract_meta.week_id = ContractCatalog.week_id_for_ms(NOW)
	add_events(full, "gather", 12)
	full.shared_stockpile = {"Ancient Fragment":full.shared_storage_capacity()}
	full.inventory = {"Field Dressing":5, "Mosswood":full.capacity() - 5}
	var full_stock := full.shared_stockpile.duplicate(true)
	var full_pack := full.inventory.duplicate(true)
	var blocked := full.quote_weekly_claim(["gathering"])
	check(not blocked.ok and not full.claim_weekly(["gathering"], str(blocked.get("token", ""))).ok and full.shared_stockpile == full_stock and full.inventory == full_pack and "gathering" not in full.contract_meta.claimed, "full stock and pack reject the entire material claim without partial rewards")

	var overflow := ContractState.new()
	overflow.mission_lodge.last_clock_ms = NOW
	overflow.contract_meta.week_id = ContractCatalog.week_id_for_ms(NOW)
	add_events(overflow, "gather", 12)
	overflow.shared_stockpile = {"Ancient Fragment":overflow.shared_storage_capacity() - 2}
	var material_quote := overflow.quote_weekly_claim(["gathering"])
	var material_result := overflow.claim_weekly(["gathering"], str(material_quote.get("token", "")))
	check(material_result.ok and int(overflow.shared_stockpile.get("Mosswood", 0)) == 2 and overflow.count("Mosswood") == 4 and overflow.count("Flint") == 4, "material reward fills shared stock first and sends overflow into the pack")

	var journey := ContractState.new()
	journey.frontier = 2
	journey.reconcile_journey()
	check("first_victory" in journey.contract_meta.journey.earned and journey.pin_journey_goal("first_victory"), "Journey progress is derived and a single goal can be pinned")
	var journey_quote := journey.quote_journey_claim("first_victory")
	var journey_result := journey.claim_journey("first_victory", str(journey_quote.get("token", "")))
	journey.frontier = 1
	journey.reconcile_journey()
	check(journey_result.ok and "first_victory" in journey.contract_meta.journey.earned and "first_victory" in journey.contract_meta.journey.claimed and str(journey.contract_meta.journey.pinned_id).is_empty(), "earned Journey milestones stay sticky after claim and clear their pin")

	var persisted := ContractState.new()
	persisted.mission_lodge.last_clock_ms = NOW
	persisted.contract_meta.week_id = ContractCatalog.week_id_for_ms(NOW)
	add_events(persisted, "gather", 2)
	persisted.contract_meta.journey.earned = ["first_victory"]
	persisted.contract_meta.journey.claimed = ["first_victory"]
	var data := {"version":290,"tier":1,"region":0,"dungeon":false,"health":100.0,"position":[-49,0.2,45],"state":persisted.snapshot()}
	var separate := ContractSave.new()
	check(ContractSave.valid(data) and separate.write_save(data, RELOAD_PATH), "separate-process fixture stores weekly event, protected clock and Journey claim")
	print("[Primalbound World] M29 CONTRACT PASS: %d checks" % checks if failures.is_empty() else "FAIL: M29 contract state/save checks %d / %d" % [checks, failures.size()])
	get_tree().quit(0 if failures.is_empty() else 1)

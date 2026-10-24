class_name ContractWorld
extends ProfessionWorld

const CONTRACT_SAVE_PATH := "user://m29_progress.json"
const CONTRACT_BOARD_POSITION := Vector3(-22, 0, 50)

var _contract_week_seen := -1
var _contract_action_error := ""
var _record_region_on_switch := false

func _make_mission_state() -> MissionLodgeState:
	return ContractState.new()

func _make_mission_save() -> MissionLodgeSave:
	return ContractSave.new()

func _make_mission_hud() -> MissionLodgeHUD:
	return ContractHUD.new()

func _build_zone() -> void:
	super._build_zone()
	if tier != 1 or region != 0:
		return
	var point := ContractBoardPoint.new()
	point.kind = "contract_board"
	point.display_name = "Mosswatch Field Contract Board"
	point.position = CONTRACT_BOARD_POSITION
	point.adventure = self
	zone_root.add_child(point)
	points.append(point)

func _mosswatch_service_paths() -> Array:
	var paths: Array = super._mosswatch_service_paths()
	paths.append([Vector3(-48, 0, 44), CONTRACT_BOARD_POSITION])
	return paths

func contract_state() -> ContractState:
	return fstate as ContractState

func load_progress(_manual: bool = false) -> bool:
	var store := frontier_store as ContractSave
	var data := store.load_save(CONTRACT_SAVE_PATH)
	if data.is_empty():
		save_blocked = FileAccess.file_exists(CONTRACT_SAVE_PATH) or FileAccess.file_exists(CONTRACT_SAVE_PATH + ".bak") or FileAccess.file_exists(ProfessionSave.PROFESSION_PATH) or FileAccess.file_exists(ProfessionSave.PROFESSION_PATH + ".bak")
		if save_blocked and is_instance_valid(player):
			player.emit_status(store.last_error)
		return false
	if store.migrated_legacy:
		if not store.write_save(data, CONTRACT_SAVE_PATH):
			save_blocked = true
			if is_instance_valid(player): player.emit_status(store.last_error)
			return false
		if is_instance_valid(player): player.emit_status("Your M28 progress was safely imported. The original save was left unchanged.")
	save_blocked = false
	return apply_snapshot(data)

func snapshot() -> Dictionary:
	var data := super.snapshot()
	data.version = ContractSave.CONTRACT_VERSION
	return data

func save_progress(manual: bool = false) -> bool:
	if training_session_active:
		return true
	if raid_active or transitioning or not ready_for_play or pending_spawn or in_combat():
		return false
	if testing:
		return true
	if save_blocked or not is_instance_valid(fstate):
		return false
	contract_state().effective_now()
	var data := snapshot()
	if data.is_empty():
		if manual: player.emit_status("The save was not changed because its data did not validate.")
		return false
	var store := frontier_store as ContractSave
	var ok := store.write_save(data, CONTRACT_SAVE_PATH)
	hud.save_status = "M29 saved locally" if ok else "SAVE FAILED"
	if manual or not ok:
		player.emit_status("M29 progress saved safely." if ok else store.last_error)
	return ok

func _ready() -> void:
	super._ready()
	if contract_state() != null:
		_contract_week_seen = int(contract_state().contract_meta.week_id)

func _process(delta: float) -> void:
	super._process(delta)
	var state := contract_state()
	if state == null or not ready_for_play:
		return
	var week := int(state.contract_meta.week_id)
	state.sync_contract_week()
	if int(state.contract_meta.week_id) != week:
		_contract_week_seen = int(state.contract_meta.week_id)
		state.reconcile_journey()
		save_progress()
		if is_instance_valid(hud): hud.refresh_contract_views()

func contract_board_available() -> bool:
	if not ready_for_play or transitioning or pending_spawn or raid_active or in_combat() or get_tree().paused or tier != 1 or region != 0 or in_dungeon or not is_instance_valid(player) or save_blocked:
		return false
	return player.global_position.distance_to(Vector3(CONTRACT_BOARD_POSITION.x, player.global_position.y, CONTRACT_BOARD_POSITION.z)) <= 3.2

func open_journey_journal() -> void:
	if ready_for_play and is_instance_valid(hud):
		hud.open_journey_journal()

func _restore_progress(data: Dictionary) -> void:
	await super._restore_progress(data)
	var state := contract_state()
	if state != null:
		state.sync_contract_week()
		state.reconcile_journey()
		_contract_week_seen = int(state.contract_meta.week_id)
		if state.contract_meta != data.state.get("contract_meta", {}):
			save_progress()
	if is_instance_valid(hud):
		hud.save_status = "M29 backup recovered" if frontier_store.recovered_backup else "M29 Journal and contracts loaded"
		hud.refresh()

func request_zone(index: int, dungeon: bool) -> bool:
	var previous_region := region
	var accepted := super.request_zone(index, dungeon)
	if accepted and not dungeon and index != previous_region:
		_record_region_on_switch = true
	return accepted

func _travel(target_tier: int, target_region: int) -> void:
	_record_region_on_switch = true
	await super._travel(target_tier, target_region)

func _switch_zone(index: int, dungeon: bool, persist: bool = true) -> void:
	var should_record := _record_region_on_switch and not dungeon
	_record_region_on_switch = false
	await super._switch_zone(index, dungeon, persist)
	if not should_record or transitioning or region != index:
		return
	var state := contract_state()
	if state == null:
		return
	var before := state.contract_meta.duplicate(true)
	if state.record_contract_event("region_visit", region, ExpeditionCatalog.map_id(tier, region)) and not save_progress():
		state.contract_meta = before
		player.emit_status("Region visit could not be recorded safely; no contract progress was changed.")
	if is_instance_valid(hud): hud.refresh_contract_views()

func mutant_encounter_defeated(enemy: MutantGuardian) -> void:
	var state := contract_state()
	var before := state.contract_meta.duplicate(true) if state != null else {}
	var previous_wins := (state.mutant_rewards.get("mutant_victories", {}) as Dictionary).size() if state != null else 0
	super.mutant_encounter_defeated(enemy)
	if state == null:
		return
	var current_wins := (state.mutant_rewards.get("mutant_victories", {}) as Dictionary).size()
	if current_wins <= previous_wins:
		state.contract_meta = before
		return
	if is_instance_valid(hud): hud.refresh_contract_views()

func claim_weekly_contracts(ids: Array[String], review_token: String) -> bool:
	var state := contract_state()
	if state == null or not contract_board_available():
		_contract_action_error = "Use the physical Mosswatch board to claim weekly contracts."
		return false
	var before := state.snapshot()
	var result: Dictionary = state.claim_weekly(ids, review_token)
	if not bool(result.get("ok", false)):
		_contract_action_error = str(result.get("reason", "Contract claim failed."))
		return false
	if not save_progress():
		state.restore(before)
		_contract_action_error = "The claim could not be saved safely."
		return false
	_contract_action_error = ""
	return true

func pin_journey_goal(goal_id: String) -> bool:
	var state := contract_state()
	if state == null: return false
	var before := state.snapshot()
	if not state.pin_journey_goal(goal_id): return false
	if not save_progress():
		state.restore(before)
		return false
	return true

func claim_journey_reward(goal_id: String, review_token: String) -> bool:
	var state := contract_state()
	if state == null: return false
	var before := state.snapshot()
	var result: Dictionary = state.claim_journey(goal_id, review_token)
	if not bool(result.get("ok", false)):
		_contract_action_error = str(result.get("reason", "Journey reward claim failed."))
		return false
	if not save_progress():
		state.restore(before)
		_contract_action_error = "The reward could not be saved safely."
		return false
	_contract_action_error = ""
	return true

func contract_action_error() -> String:
	return _contract_action_error

func new_expedition() -> void:
	if not can_change_gear(): return
	var state := contract_state()
	var keep_meta := state.contract_meta.duplicate(true)
	save_blocked = false
	_clear_raid_runtime()
	var fresh := ContractState.new()
	var campaign := fresh.snapshot()
	campaign.contract_meta = keep_meta
	state.restore(campaign)
	tier = 1
	hud.pause_panel.hide()
	hud.gear_panel.hide()
	player.health = 100
	await _switch_zone(0, false)
	apply_active_companion()
	player.sync_equipment()
	if companion is WorldPolishCompanion: (companion as WorldPolishCompanion).set_summoned(false, false)
	state.set_companion_summoned(false)
	hud.refresh()
	save_progress(true)

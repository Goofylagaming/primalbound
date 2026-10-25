class_name M32World
extends M31World
## M32 adds optional, seeded regional events and active-play Expedition Operations.

const M32_BOARD_POSITION := Vector3(-82, 0, 47)
var event_point: M32EventPoint
var operation_point: M32OperationPoint

func _make_mission_state() -> MissionLodgeState:
	return M32State.new()

func _make_mission_save() -> MissionLodgeSave:
	return M32Save.new()

func _make_mission_hud() -> MissionLodgeHUD:
	return M32HUD.new()

func _ready() -> void:
	super._ready()
	name = "PrimalboundWorldM32"

func m32_state() -> M32State:
	return fstate as M32State

func _map_id() -> int:
	return ExpeditionCatalog.map_id(tier, region)

func _event_position(seed: int) -> Vector3:
	var rng := RandomNumberGenerator.new()
	rng.seed = seed
	for _attempt in range(240):
		var candidate := Vector3(rng.randf_range(-78, 78), 0, rng.randf_range(-78, 78))
		if placement_clear(candidate):
			return candidate
	return Vector3(16, 0, -42)

func _clear_m32_points() -> void:
	for point in [event_point, operation_point]:
		if is_instance_valid(point):
			points.erase(point)
			if service_point == point:
				service_point = null
			point.queue_free()
	event_point = null
	operation_point = null

func _build_zone() -> void:
	event_point = null
	operation_point = null
	super._build_zone()
	if in_dungeon or not is_instance_valid(zone_root) or not fstate is M32State:
		return
	var state := m32_state()
	var map_id := _map_id()
	if not state.event_completed(map_id):
		var definition := M32Catalog.event_for_map(map_id)
		event_point = M32EventPoint.new()
		event_point.kind = "regional_event"
		event_point.display_name = "FIELD EVENT / " + str(definition.get("name", "Regional Event"))
		event_point.event_map_id = map_id
		event_point.position = _event_position(int(definition.get("seed", 32000)) ^ 0x32A11)
		event_point.adventure = self
		zone_root.add_child(event_point)
		points.append(event_point)
	_refresh_operation_marker()

func _refresh_operation_marker() -> void:
	if not is_instance_valid(zone_root) or not fstate is M32State:
		return
	var operation: Dictionary = m32_state().m32_meta.get("active_operation", {})
	var matches_map := not operation.is_empty() and int(operation.get("map_id", -1)) == _map_id() and not in_dungeon
	if not matches_map:
		if is_instance_valid(operation_point):
			points.erase(operation_point)
			if service_point == operation_point:
				service_point = null
			operation_point.queue_free()
		operation_point = null
		return
	var step := clampi(int(operation.get("step", 0)), 0, 4)
	var node: Dictionary = operation.nodes[step]
	if not is_instance_valid(operation_point):
		operation_point = M32OperationPoint.new()
		operation_point.kind = "operation"
		operation_point.adventure = self
		zone_root.add_child(operation_point)
		points.append(operation_point)
	operation_point.display_name = "OPERATION / " + str(node.get("name", "Objective"))
	operation_point.position = _event_position(int(operation.get("seed", 1)) ^ (step * 0x1F123))
	if is_instance_valid(operation_point.sign):
		operation_point.sign.text = operation_point.display_name

func snapshot() -> Dictionary:
	var data := super.snapshot()
	data.version = M32Save.M32_VERSION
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
	m32_state().effective_now()
	var store := frontier_store as M32Save
	var ok := store.write_save(snapshot(), M32Save.M32_PATH)
	hud.save_status = "M32 saved locally" if ok else "SAVE FAILED"
	if manual or not ok:
		player.emit_status(hud.save_status if ok else store.last_error)
	return ok

func load_progress(manual: bool = false) -> bool:
	if transitioning or pending_spawn or in_combat() or training_session_active:
		return false
	var store := frontier_store as M32Save
	var data := store.load_save(M32Save.M32_PATH)
	if data.is_empty():
		var existing := false
		for path in [M32Save.M32_PATH, M32Save.M32_PATH + ".bak", M31Save.M31_PATH, M31Save.M31_PATH + ".bak", M301Save.M301_PATH, M301Save.M301_PATH + ".bak", MissionLodgeSave.LODGE_PATH, MissionLodgeSave.LODGE_PATH + ".bak"]:
			if FileAccess.file_exists(path):
				existing = true
				break
		save_blocked = existing
		if manual or save_blocked:
			player.emit_status(store.last_error)
		return false
	if store.migrated_legacy and not store.write_save(data, M32Save.M32_PATH):
		save_blocked = true
		if manual:
			player.emit_status(store.last_error)
		return false
	save_blocked = false
	return apply_snapshot(data)

func apply_snapshot(data: Dictionary) -> bool:
	if not M32Save.valid(data) or raid_active or transitioning or pending_spawn or in_combat() or training_session_active:
		return false
	transitioning = true
	call_deferred("_restore_progress", data.duplicate(true))
	return true

func _restore_progress(data: Dictionary) -> void:
	await super._restore_progress(data)
	if is_instance_valid(hud):
		hud.save_status = "M32 backup recovered" if frontier_store.recovered_backup else "M32 events and operations loaded"
		hud.refresh()
	_refresh_operation_marker()

func new_expedition() -> void:
	if not can_change_gear():
		return
	var state := m32_state()
	var keep_contract: Dictionary = state.contract_meta.duplicate(true)
	var keep_facilities: Dictionary = state.facility_meta.duplicate(true)
	var keep_herbal: Dictionary = state.m301_meta.duplicate(true)
	var keep_identity: Dictionary = state.m31_meta.duplicate(true)
	var keep_m32: Dictionary = state.m32_meta.duplicate(true)
	save_blocked = false
	_clear_raid_runtime()
	var fresh := _make_mission_state() as M32State
	var campaign := fresh.snapshot()
	campaign.contract_meta = keep_contract
	campaign.facility_meta = keep_facilities
	campaign.m301_meta = keep_herbal
	campaign.m31_meta = keep_identity
	campaign.m32_meta = keep_m32
	fresh.restore(campaign)
	state.restore(fresh.snapshot())
	tier = 1
	hud.pause_panel.hide()
	hud.gear_panel.hide()
	player.health = 100
	await _switch_zone(0, false)
	apply_active_companion()
	player.sync_equipment()
	if companion is WorldPolishCompanion:
		(companion as WorldPolishCompanion).set_summoned(false, false)
	state.set_companion_summoned(false)
	_refresh_facility_visuals()
	_apply_explorer_profile()
	hud.refresh()
	save_progress(true)

func _point_near(point: Node3D, radius: float = 3.0) -> bool:
	return ready_for_play and not transitioning and not pending_spawn and not raid_active and not in_combat() and not get_tree().paused and is_instance_valid(player) and is_instance_valid(point) and player.global_position.distance_to(point.global_position) <= radius

func regional_event_available(map_id: int) -> bool:
	return map_id == _map_id() and _point_near(event_point) and not save_blocked and not m32_state().event_completed(map_id)

func operation_marker_available() -> bool:
	return _point_near(operation_point) and not save_blocked

func _commit_state(before: Dictionary, result: Dictionary, message_on_failure: String) -> Dictionary:
	if not bool(result.get("ok", false)):
		return result
	if not save_progress(false):
		m32_state().restore(before)
		apply_party_runtime()
		player.sync_equipment()
		_refresh_operation_marker()
		return {"ok": false, "reason": message_on_failure + " " + frontier_store.last_error}
	if is_instance_valid(event_point) and m32_state().event_completed(event_point.event_map_id):
		points.erase(event_point)
		if service_point == event_point:
			service_point = null
		event_point.queue_free()
		event_point = null
	_refresh_operation_marker()
	if is_instance_valid(hud):
		hud.refresh()
	return result

func resolve_regional_event(map_id: int, token: String) -> Dictionary:
	if not regional_event_available(map_id):
		return {"ok": false, "reason": "Approach the regional event marker outside combat."}
	var definition := M32Catalog.event_for_map(map_id)
	if M32Catalog.event_needs_combat(str(definition.id)):
		return {"ok": false, "reason": "This event requires its encounter. Begin it from the event marker."}
	var before := m32_state().snapshot()
	var result := m32_state().claim_regional_event(map_id, token)
	return _commit_state(before, result, "The event was rolled back because the save failed.")

func begin_regional_event_encounter(map_id: int) -> bool:
	if not regional_event_available(map_id):
		player.emit_status("Approach the current regional event marker outside combat.")
		return false
	var definition := M32Catalog.event_for_map(map_id)
	if not M32Catalog.event_needs_combat(str(definition.id)):
		return false
	_spawn_m32_enemy("regional", str(map_id), -1, str(definition.name), int(definition.tier), str(definition.id) == "settlement_warning")
	return true

func start_operation(map_id: int, operation_type: String, pack_slot: int, supply_id: String, challenge: bool, token: String) -> Dictionary:
	if not lodge_available():
		return {"ok": false, "reason": "Dispatch operations at the Mosswatch Expedition Board."}
	var state := m32_state()
	var quote := state.operation_quote(map_id, operation_type, pack_slot, supply_id, challenge)
	if not bool(quote.get("ok", false)) or str(quote.get("token", "")) != token:
		return {"ok": false, "reason": str(quote.get("reason", "Operation review changed. Reopen the Board.")) if not bool(quote.get("ok", false)) else "Operation review changed. Reopen the Board."}
	var before := state.snapshot()
	var result := state.start_operation(quote, token)
	var committed := _commit_state(before, result, "The operation was rolled back because the save failed.")
	if bool(committed.get("ok", false)):
		player.emit_status(str(committed.reason))
		if is_instance_valid(lodge_art):
			lodge_art.refresh_staging(state)
	return committed

func operation_advance() -> Dictionary:
	if not operation_marker_available():
		return {"ok": false, "reason": "Approach the active operation marker in its destination map."}
	var state := m32_state()
	var operation: Dictionary = state.m32_meta.active_operation
	if operation.is_empty():
		return {"ok": false, "reason": "No operation is active."}
	var step := int(operation.step)
	var limit := 5 if bool(operation.continued) else 3
	if step >= limit:
		return {"ok": false, "reason": "Choose whether to extract or continue deeper."}
	var node: Dictionary = operation.nodes[step]
	if str(node.kind) == "encounter":
		return {"ok": false, "reason": "Begin the encounter from the operation marker."}
	var before := state.snapshot()
	var result := state.advance_operation_step(str(operation.id), step)
	var committed := _commit_state(before, result, "The objective was rolled back because the save failed.")
	if bool(committed.get("ok", false)):
		player.emit_status(str(committed.reason))
	return committed

func begin_operation_encounter() -> bool:
	if not operation_marker_available():
		player.emit_status("Approach the active operation marker in its destination map.")
		return false
	var operation: Dictionary = m32_state().m32_meta.active_operation
	if operation.is_empty():
		return false
	var step := int(operation.step)
	var limit := 5 if bool(operation.continued) else 3
	if step >= limit or str(operation.nodes[step].kind) != "encounter":
		return false
	_spawn_m32_enemy("operation", str(operation.id), step, str(operation.nodes[step].name), tier, bool(operation.continued) and step == 4)
	return true

func continue_operation(expected_id: String, expected_step: int) -> Dictionary:
	if not operation_marker_available():
		return {"ok": false, "reason": "Approach the operation marker before choosing to continue."}
	var state := m32_state()
	var before := state.snapshot()
	var result := state.continue_operation(expected_id, expected_step)
	var committed := _commit_state(before, result, "The continue choice was rolled back because the save failed.")
	if bool(committed.get("ok", false)):
		player.emit_status(str(committed.reason))
	return committed

func extract_operation(expected_id: String, expected_step: int) -> Dictionary:
	if not operation_marker_available():
		return {"ok": false, "reason": "Approach the operation marker to extract."}
	var state := m32_state()
	var before := state.snapshot()
	var result := state.extract_operation(expected_id, expected_step)
	var committed := _commit_state(before, result, "Extraction was rolled back because the save failed.")
	if bool(committed.get("ok", false)):
		player.emit_status(str(committed.reason))
	return committed

func retreat_operation() -> Dictionary:
	if transitioning or pending_spawn or in_combat() or get_tree().paused or save_blocked:
		return {"ok": false, "reason": "Finish combat and return to play before retreating."}
	var state := m32_state()
	var operation: Dictionary = state.m32_meta.active_operation
	if operation.is_empty():
		return {"ok": false, "reason": "No operation is active."}
	var before := state.snapshot()
	var result := state.abandon_operation(str(operation.id))
	var committed := _commit_state(before, result, "The retreat was rolled back because the save failed.")
	if bool(committed.get("ok", false)):
		player.emit_status(str(committed.reason))
	return committed

func _spawn_m32_enemy(content_kind: String, content_id: String, step: int, display: String, event_tier: int, is_boss: bool) -> void:
	pending_spawn = true
	player.cancel_action()
	call_deferred("_spawn_m32_enemy_deferred", content_kind, content_id, step, display, event_tier, is_boss, zone_serial)

func _spawn_m32_enemy_deferred(content_kind: String, content_id: String, step: int, display: String, event_tier: int, is_boss: bool, serial: int) -> void:
	if serial != zone_serial:
		return
	pending_spawn = false
	var enemy := M32OperationEnemy.new()
	enemy.adventure = self
	enemy.content_kind = content_kind
	enemy.content_id = content_id
	enemy.content_step = step
	enemy.stage = 0
	enemy.dungeon_room = -1
	enemy.boss = is_boss
	enemy.enemy_id = "m32_%s_%s_%d" % [content_kind, content_id, step]
	enemy.display_name = display
	enemy.configured_hp = 36.0 + float(maxi(1, event_tier) - 1) * 17.0 + (16.0 if is_boss else 0.0)
	enemy.hit_damage = 4.0 + float(maxi(1, event_tier) - 1) * 1.4 + (2.0 if is_boss else 0.0)
	var anchor := operation_point.global_position if content_kind == "operation" and is_instance_valid(operation_point) else event_point.global_position if is_instance_valid(event_point) else player.global_position
	enemy.position = anchor + Vector3(6, 0, 0)
	zone_root.add_child(enemy)
	enemies.append(enemy)
	player.emit_status("%s. Click the marked threat to fight; campaign frontier and first-clear rewards are unchanged." % display)

func m32_content_enemy_defeated(enemy: M32OperationEnemy) -> void:
	var state := m32_state()
	var before := state.snapshot()
	var result: Dictionary
	if enemy.content_kind == "regional":
		result = state.claim_regional_event(int(enemy.content_id), state.event_token(int(enemy.content_id)))
	elif enemy.content_kind == "operation":
		result = state.complete_operation_encounter(enemy.content_id, enemy.content_step)
	else:
		return
	var committed := _commit_state(before, result, "The event result was rolled back because the save failed.")
	player.emit_status(str(committed.get("reason", "Encounter complete.")))
	if is_instance_valid(audio):
		audio.play("victory")

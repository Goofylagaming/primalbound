class_name M31World
extends M301World
## M31 adds a persistent explorer identity and safe human class presets.

func _make_mission_state() -> MissionLodgeState:
	return M31State.new()

func _make_mission_save() -> MissionLodgeSave:
	return M31Save.new()

func _make_mission_hud() -> MissionLodgeHUD:
	return M31HUD.new()

func _ready() -> void:
	super._ready()
	name = "PrimalboundWorldM31"
	_apply_explorer_profile()

func m31_state() -> M31State:
	return fstate as M31State

func snapshot() -> Dictionary:
	var data := super.snapshot()
	data.version = M31Save.M31_VERSION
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
	m31_state().effective_now()
	var store := frontier_store as M31Save
	var ok := store.write_save(snapshot(), M31Save.M31_PATH)
	hud.save_status = "M31 saved locally" if ok else "SAVE FAILED"
	if manual or not ok:
		player.emit_status(hud.save_status if ok else store.last_error)
	return ok

func load_progress(manual: bool = false) -> bool:
	if transitioning or pending_spawn or in_combat() or training_session_active:
		return false
	var store := frontier_store as M31Save
	var data := store.load_save(M31Save.M31_PATH)
	if data.is_empty():
		var existing := false
		for path in [M31Save.M31_PATH, M31Save.M31_PATH + ".bak", M301Save.M301_PATH, M301Save.M301_PATH + ".bak", M30Save.M30_PATH, M30Save.M30_PATH + ".bak", ContractSave.CONTRACT_PATH, ContractSave.CONTRACT_PATH + ".bak"]:
			if FileAccess.file_exists(path):
				existing = true
				break
		save_blocked = existing
		if manual or save_blocked:
			player.emit_status(store.last_error)
		return false
	if store.migrated_legacy and not store.write_save(data, M31Save.M31_PATH):
		save_blocked = true
		if manual:
			player.emit_status(store.last_error)
		return false
	save_blocked = false
	return apply_snapshot(data)

func apply_snapshot(data: Dictionary) -> bool:
	if not M31Save.valid(data) or raid_active or transitioning or pending_spawn or in_combat() or training_session_active:
		return false
	transitioning = true
	call_deferred("_restore_progress", data.duplicate(true))
	return true

func _restore_progress(data: Dictionary) -> void:
	await super._restore_progress(data)
	_apply_explorer_profile()
	hud.save_status = "M31 backup recovered" if frontier_store.recovered_backup else "M31 identity and equipment presets loaded"
	hud.refresh()

func identity_change_reason() -> String:
	if not ready_for_play or transitioning or pending_spawn:
		return "Wait until the explorer has finished loading or changing maps."
	if in_combat() or raid_active:
		return "Explorer identity and loadouts cannot change during combat."
	if is_riding():
		return "Dismount before changing explorer identity or gear."
	if training_session_active:
		return "Finish the Training Yard session first."
	if is_instance_valid(player) and (player.gathering or player._pending_interactable != null):
		return "Finish the current interaction before changing explorer identity or gear."
	return ""

func save_explorer_profile(profile: Dictionary) -> Dictionary:
	var reason := identity_change_reason()
	if not reason.is_empty():
		return {"ok": false, "reason": reason}
	if not M31State.valid_profile(profile):
		return {"ok": false, "reason": "The explorer profile contains an invalid name or preset."}
	var before := m31_state().m31_meta.duplicate(true)
	if not m31_state().set_profile(profile):
		return {"ok": false, "reason": "The explorer profile could not be applied."}
	_apply_explorer_profile()
	if not save_progress(false):
		m31_state().m31_meta = before
		_apply_explorer_profile()
		return {"ok": false, "reason": "The profile could not be saved; the previous profile was restored."}
	if is_instance_valid(hud):
		hud.refresh()
	var result := {"ok": true, "reason": "Explorer profile saved."}
	player.emit_status(str(result.reason))
	return result

func save_class_loadout(class_id: String, expected_token: String) -> Dictionary:
	var reason := identity_change_reason()
	if not reason.is_empty():
		return {"ok": false, "reason": reason}
	var state := m31_state()
	var before := state.m31_meta.duplicate(true)
	var result := state.save_class_loadout(class_id, expected_token)
	if not bool(result.get("ok", false)):
		return result
	if not save_progress(false):
		state.m31_meta = before
		return {"ok": false, "reason": "The preset could not be saved; the previous version was restored."}
	player.emit_status(str(result.reason))
	return result

func apply_class_loadout(class_id: String, expected_token: String) -> Dictionary:
	var reason := identity_change_reason()
	if not reason.is_empty():
		return {"ok": false, "reason": reason}
	var state := m31_state()
	var quote := state.class_loadout_quote(class_id)
	if not bool(quote.get("ok", false)):
		return {"ok": false, "reason": str(quote.get("reason", "This loadout is unavailable."))}
	if expected_token.is_empty() or expected_token != str(quote.get("token", "")):
		return {"ok": false, "reason": "Equipment changed. Review the saved loadout again."}
	var previous := state.loadout.duplicate(true)
	state.loadout = (quote.loadout as Dictionary).duplicate(true)
	state.equipment_changed.emit()
	state.changed.emit()
	player.cancel_action()
	player.sync_equipment()
	if not save_progress(false):
		state.loadout = previous
		state.equipment_changed.emit()
		state.changed.emit()
		player.sync_equipment()
		return {"ok": false, "reason": "The loadout could not be saved; your previous equipment was restored."}
	var result := {"ok": true, "reason": "%s loadout applied." % class_id.capitalize()}
	player.emit_status(str(result.reason))
	if is_instance_valid(hud):
		hud.refresh()
	return result

func _apply_explorer_profile() -> void:
	if not is_instance_valid(player) or not player is GearPlayer:
		return
	var gear_player := player as GearPlayer
	if not is_instance_valid(gear_player._visual_root):
		return
	var visual := gear_player._visual_root as GearVisual
	if visual.has_method("apply_explorer_profile"):
		visual.call("apply_explorer_profile", m31_state().profile())

func new_expedition() -> void:
	if not can_change_gear():
		return
	var state := m31_state()
	var keep_contract := state.contract_meta.duplicate(true)
	var keep_facilities := state.facility_meta.duplicate(true)
	var keep_herbal := state.herbal_meta.duplicate(true)
	var keep_identity := state.m31_meta.duplicate(true)
	save_blocked = false
	_clear_raid_runtime()
	var fresh := _make_mission_state() as M31State
	var campaign := fresh.snapshot()
	campaign.contract_meta = keep_contract
	campaign.facility_meta = keep_facilities
	campaign.m301_meta = keep_herbal
	campaign.m31_meta = keep_identity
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

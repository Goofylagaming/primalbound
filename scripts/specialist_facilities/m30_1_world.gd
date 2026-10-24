class_name M301World
extends M30World
## M30.1 adds safe plant-processing progress and physical facility exhibits.

func _make_mission_state() -> MissionLodgeState:
	return M301State.new()

func _make_mission_save() -> MissionLodgeSave:
	return M301Save.new()

func _make_mission_hud() -> MissionLodgeHUD:
	return M301HUD.new()

func _ready() -> void:
	super._ready()
	name = "PrimalboundWorldM301"

func m301_state() -> M301State:
	return fstate as M301State

func snapshot() -> Dictionary:
	var data := super.snapshot()
	data.version = M301Save.M301_VERSION
	return data

func save_progress(manual:bool=false) -> bool:
	if training_session_active:
		return true
	if raid_active or transitioning or not ready_for_play or pending_spawn or in_combat():
		return false
	if testing:
		return true
	if save_blocked or not is_instance_valid(fstate):
		return false
	m301_state().effective_now()
	var store := frontier_store as M301Save
	var ok := store.write_save(snapshot(),M301Save.M301_PATH)
	hud.save_status = "M30.1 saved locally" if ok else "SAVE FAILED"
	if manual or not ok:
		player.emit_status(hud.save_status if ok else store.last_error)
	return ok

func load_progress(manual:bool=false) -> bool:
	if transitioning or pending_spawn or in_combat() or training_session_active:
		return false
	var store := frontier_store as M301Save
	var data := store.load_save(M301Save.M301_PATH)
	if data.is_empty():
		var existing := false
		for path in [M301Save.M301_PATH,M301Save.M301_PATH+".bak",M30Save.M30_PATH,M30Save.M30_PATH+".bak",ContractSave.CONTRACT_PATH,ContractSave.CONTRACT_PATH+".bak"]:
			if FileAccess.file_exists(path):
				existing = true
				break
		save_blocked = existing
		if manual or save_blocked:
			player.emit_status(store.last_error)
		return false
	if store.migrated_legacy and not store.write_save(data,M301Save.M301_PATH):
		save_blocked = true
		if manual:
			player.emit_status(store.last_error)
		return false
	save_blocked = false
	return apply_snapshot(data)

func apply_snapshot(data:Dictionary) -> bool:
	if not M301Save.valid(data) or raid_active or transitioning or pending_spawn or in_combat() or training_session_active:
		return false
	transitioning = true
	call_deferred("_restore_progress",data.duplicate(true))
	return true

func _restore_progress(data:Dictionary) -> void:
	await super._restore_progress(data)
	hud.save_status = "M30.1 backup recovered" if frontier_store.recovered_backup else "M30.1 facilities and plant research loaded"
	if is_instance_valid(player) and not frontier_store.recovered_backup:
		player.emit_status("M30.1 loaded. M30 progress remains in its separate save.")
	_refresh_facility_visuals()
	hud.refresh()

func specialist_facility_action(action:String,id:String,token:String="",batch:int=1,tonic_tier:int=1) -> Dictionary:
	if action not in ["research_plants","craft_processed","use_processed"]:
		return super.specialist_facility_action(action,id,token,batch,tonic_tier)
	if id != "herbalist":
		return {"ok":false,"reason":"Plant research and processed tonics belong at the Herbalist Hut."}
	if not specialist_facility_available(id):
		return {"ok":false,"reason":"Use the physical Herbalist Hut in Mosswatch outside combat."}
	var state := m301_state()
	var before := state.snapshot()
	var old_health := player.health
	var result:Dictionary
	match action:
		"research_plants":
			result = state.research_plants(token)
		"craft_processed":
			result = state.craft_processed_tonics(tonic_tier,batch,token)
		"use_processed":
			var can_heal_party := false
			for creature_id in state.active_party:
				var record:Dictionary = state.creature(str(creature_id))
				if int(record.get("health",0)) > 0 and int(record.get("health",0)) < int(record.get("max_health",0)):
					can_heal_party = true
					break
			if player.health >= 100.0 and not can_heal_party:
				return {"ok":false,"reason":"Your explorer and living active companions are already at full health."}
			result = state.consume_processed_tonic(tonic_tier)
			if bool(result.get("ok",false)):
				player.health = minf(100.0,player.health+float(M301State.TONIC_HEAL_BY_TIER[tonic_tier]))
	if bool(result.get("ok",false)):
		if not save_progress(false):
			state.restore(before)
			player.health = old_health
			return {"ok":false,"reason":"Save failed; the Herbalist transaction was rolled back. "+frontier_store.last_error}
		_refresh_facility_visuals()
		if action == "use_processed":
			apply_party_runtime()
		if is_instance_valid(hud):
			hud.refresh()
	player.emit_status(str(result.get("reason","")))
	return result

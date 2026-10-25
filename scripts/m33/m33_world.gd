class_name M33World
extends M32World
## M33 retains M32 gameplay and adds permanent fossil research and specimen displays.

var preserving_m33_meta:=false
var preserved_m33_meta:Dictionary={}

func _make_mission_state()->MissionLodgeState:
	var state:=M33State.new()
	if preserving_m33_meta:state.m33_meta=M33State.normalize_m33_meta(preserved_m33_meta)
	return state

func _make_mission_save()->MissionLodgeSave:
	return M33Save.new()

func _make_mission_hud()->MissionLodgeHUD:
	return M33HUD.new()

func _ready()->void:
	super._ready()
	name="PrimalboundWorldM33"

func m33_state()->M33State:
	return fstate as M33State

func snapshot()->Dictionary:
	var data:=super.snapshot()
	data.version=M33Save.M33_VERSION
	return data

func save_progress(manual:bool=false)->bool:
	if training_session_active:return true
	if raid_active or transitioning or not ready_for_play or pending_spawn or in_combat():return false
	if testing:return true
	if save_blocked or not is_instance_valid(fstate):return false
	m33_state().effective_now()
	var store:=frontier_store as M33Save
	var ok:=store.write_save(snapshot(),M33Save.M33_PATH)
	hud.save_status="M33 saved locally" if ok else "SAVE FAILED"
	if manual or not ok:player.emit_status(hud.save_status if ok else store.last_error)
	return ok

func load_progress(manual:bool=false)->bool:
	if transitioning or pending_spawn or in_combat() or training_session_active:return false
	var store:=frontier_store as M33Save
	var data:=store.load_save(M33Save.M33_PATH)
	if data.is_empty():
		var existing:=false
		for path in [M33Save.M33_PATH,M33Save.M33_PATH+".bak",M32Save.M32_PATH,M32Save.M32_PATH+".bak",M31Save.M31_PATH,M31Save.M31_PATH+".bak",M301Save.M301_PATH,M301Save.M301_PATH+".bak",MissionLodgeSave.LODGE_PATH,MissionLodgeSave.LODGE_PATH+".bak"]:
			if FileAccess.file_exists(path):existing=true;break
		save_blocked=existing
		if manual or save_blocked:player.emit_status(store.last_error)
		return false
	if store.migrated_legacy and not store.write_save(data,M33Save.M33_PATH):
		save_blocked=true
		if manual:player.emit_status(store.last_error)
		return false
	save_blocked=false
	return apply_snapshot(data)

func apply_snapshot(data:Dictionary)->bool:
	if not M33Save.valid(data) or raid_active or transitioning or pending_spawn or in_combat() or training_session_active:return false
	transitioning=true
	call_deferred("_restore_progress",data.duplicate(true))
	return true

func _restore_progress(data:Dictionary)->void:
	await super._restore_progress(data)
	if is_instance_valid(hud):
		hud.save_status="M33 backup recovered" if frontier_store.recovered_backup else "M33 collection and inherited progress loaded"
		hud.refresh()
	_refresh_facility_visuals()

func new_expedition()->void:
	if not can_change_gear():return
	preserved_m33_meta=m33_state().m33_meta.duplicate(true)
	preserving_m33_meta=true
	await super.new_expedition()
	preserving_m33_meta=false
	preserved_m33_meta.clear()

func _refresh_facility_visuals()->void:
	super._refresh_facility_visuals()
	if not fstate is M33State or not specialist_art.has("archive") or not is_instance_valid(specialist_art.archive):return
	var state:=m33_state()
	(specialist_art.archive as SpecialistFacilityArt).set_palaeontology_exhibits(state.specimen_species(),state.m33_meta.researched,state.trophy_count(),state.facility_level("archive"))

func record_fossil_sample(site_id:String,map_key:String,node_id:String)->Dictionary:
	if not fstate is M33State:return {"ok":false,"reason":"Palaeontology collection is unavailable."}
	var result:=m33_state().record_fossil_sample(site_id,map_key,node_id)
	if bool(result.get("ok",false)):_refresh_facility_visuals()
	return result

func research_archive_specimen(species_id:String,expected_token:String)->Dictionary:
	if not specialist_facility_available("archive"):
		return {"ok":false,"reason":"Research requires the physical Fossil Archive in Mosswatch."}
	var state:=m33_state();var before:=state.snapshot();var level:=state.facility_level("archive")
	var result:=state.research_fossil_species(species_id,expected_token,level)
	if not bool(result.get("ok",false)):return result
	if not save_progress(false):
		state.restore(before);_refresh_facility_visuals()
		return {"ok":false,"reason":"The research was rolled back because the save failed. "+(frontier_store as M33Save).last_error}
	_refresh_facility_visuals()
	if is_instance_valid(hud):hud.refresh()
	player.emit_status(str(result.get("reason","")))
	return result

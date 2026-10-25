class_name M30World
extends ContractWorld

const M30_ARCHIVE_POSITION := Vector3(55,0,57)
const M30_HERBALIST_POSITION := Vector3(54,0,12)
const M30_FACILITY_OFFSETS := {
	"lodge": Vector3(6,0,0),
	"nursery": Vector3(6,0,0),
	"training": Vector3(6,0,4),
	"genetics": Vector3(6,0,0),
	"archive": Vector3(0,0,5),
	"herbalist": Vector3(0,0,5)
}

var specialist_points:Dictionary = {}
var specialist_art:Dictionary = {}
var specialist_markers:Dictionary = {}

func _make_mission_state() -> MissionLodgeState:
	return M30State.new()

func _make_mission_save() -> MissionLodgeSave:
	return M30Save.new()

func _make_mission_hud() -> MissionLodgeHUD:
	return M30HUD.new()

func _ready() -> void:
	name = "PrimalboundWorldSpecialistFacilities"
	super._ready()

func m30_state() -> M30State:
	return fstate as M30State

func _mosswatch_service_paths() -> Array:
	var paths:Array = super._mosswatch_service_paths()
	var hub := Vector3(-48,0,44)
	paths.append([hub,M30_ARCHIVE_POSITION])
	paths.append([hub,M30_HERBALIST_POSITION])
	return paths

func _build_zone() -> void:
	specialist_points.clear()
	specialist_art.clear()
	specialist_markers.clear()
	super._build_zone()
	if tier != 1 or region != 0 or in_dungeon:
		return
	var positions := {
		"lodge": LODGE_POSITION,
		"nursery": NURSERY_POSITION,
		"training": TRAINING_YARD_POSITION,
		"genetics": GENETICS_LAB_POSITION,
		"archive": M30_ARCHIVE_POSITION,
		"herbalist": M30_HERBALIST_POSITION
	}
	for id in SpecialistFacilityCatalog.IDS:
		var point := SpecialistFacilityPoint.new()
		point.name = "M30_%s_UpgradePoint" % id.capitalize()
		point.facility_id = id
		point.kind = "specialist_facility"
		point.display_name = "%s / Upgrade & Manage" % str(SpecialistFacilityCatalog.definition(id).name)
		point.position = positions[id] + M30_FACILITY_OFFSETS[id]
		point.adventure = self
		zone_root.add_child(point)
		points.append(point)
		specialist_points[id] = point
		if id in ["archive", "herbalist"]:
			var building := SpecialistFacilityArt.new()
			building.facility_id = id
			building.facility_name = str(SpecialistFacilityCatalog.definition(id).name).to_upper()
			building.position = positions[id]
			zone_root.add_child(building)
			specialist_art[id] = building
		else:
			var marker := SpecialistFacilityMarker.new()
			marker.facility_name = str(SpecialistFacilityCatalog.definition(id).name).to_upper()
			marker.position = positions[id] + Vector3(4,0,2)
			zone_root.add_child(marker)
			specialist_markers[id] = marker
		var route:Array = [Vector3(-48,0,44), point.position]
		map_paths.append(route)
		scenery.path_strip(route)
	_refresh_facility_visuals()

func _refresh_facility_visuals() -> void:
	if not is_instance_valid(fstate) or not fstate is M30State:
		return
	var state := m30_state()
	for id in SpecialistFacilityCatalog.IDS:
		if specialist_markers.has(id) and is_instance_valid(specialist_markers[id]):
			(specialist_markers[id] as SpecialistFacilityMarker).set_level(state.facility_level(id))
		if specialist_art.has(id) and is_instance_valid(specialist_art[id]):
			(specialist_art[id] as SpecialistFacilityArt).set_level(state.facility_level(id))
	var discovered:=state.discovered_species()
	if is_instance_valid(lodge_art):
		var route_trophies:Array[Dictionary]=[]
		for route_id in MissionLodgeCatalog.IDS:
			var mastery:=state.mission_mastery(str(route_id))
			if int(mastery.get("rank",0))>0:route_trophies.append({"route_id":str(route_id),"rank":int(mastery.rank)})
		lodge_art.set_facility_state(state.facility_level("lodge"),route_trophies)
	if is_instance_valid(nursery_art):
		nursery_art.set_facility_state(state.facility_level("nursery"),state.nursery.get("eggs",[]))
	if is_instance_valid(training_art):
		training_art.set_facility_level(state.facility_level("training"))
	if is_instance_valid(genetics_lab_art):
		var specimen_names:Array=[]
		for species_id in state.genetics.get("forged_species",[]):
			specimen_names.append(str(species_id).replace("_"," ").capitalize())
		for boss_id in MutantCatalog.BOSS_IDS:
			var research:Dictionary=state.mutant_research.get(str(boss_id),{})
			if bool(research.get("seen",false)) or bool(research.get("dna_recovered",false)):
				specimen_names.append(str(MutantCatalog.profile(str(boss_id)).get("name",boss_id)))
		genetics_lab_art.set_specimens(state.facility_level("genetics"),specimen_names)
	if specialist_art.has("archive") and is_instance_valid(specialist_art.archive):
		(specialist_art.archive as SpecialistFacilityArt).set_field_guide_specimens(discovered)
	if specialist_art.has("herbalist") and is_instance_valid(specialist_art.herbalist):
		var research_rank:=0
		if state is M301State:
			research_rank=int((state as M301State).herbal_meta.get("plant_research",0))
		(specialist_art.herbalist as SpecialistFacilityArt).set_plant_research(research_rank)

func lodge_action(action:String,id:String,members:Array,token:String)->Dictionary:
	var result:Dictionary=super.lodge_action(action,id,members,token)
	if bool(result.get("ok",false)) and action=="collect":_refresh_facility_visuals()
	return result

func specialist_facility_available(id:String) -> bool:
	if id not in SpecialistFacilityCatalog.IDS or not ready_for_play or save_blocked or transitioning or pending_spawn or raid_active or training_session_active or in_combat() or get_tree().paused or tier != 1 or region != 0 or in_dungeon or not is_instance_valid(player):
		return false
	var point := specialist_points.get(id) as SpecialistFacilityPoint
	return is_instance_valid(point) and player.global_position.distance_to(point.global_position) <= 3.2

func specialist_facility_action(action:String, id:String, token:String="", batch:int=1, tonic_tier:int=1) -> Dictionary:
	if id not in SpecialistFacilityCatalog.IDS:
		return {"ok":false,"reason":"Unknown Sanctuary facility."}
	if not specialist_facility_available(id):
		return {"ok":false,"reason":"Use the physical %s station outside combat." % SpecialistFacilityCatalog.definition(id).name}
	var state := m30_state()
	var before := state.snapshot()
	var old_health := player.health
	var result:Dictionary
	match action:
		"upgrade": result = state.upgrade_facility(id, token)
		"research":
			if id != "archive": return {"ok":false,"reason":"Fossil research belongs at the Fossil Archive."}
			result = state.research_archive(token)
		"craft":
			if id != "herbalist": return {"ok":false,"reason":"Tonics can only be crafted at the Herbalist Hut."}
			result = state.craft_tonics(batch, token)
		"use_tonic":
			if id != "herbalist": return {"ok":false,"reason":"Use tonics at the Herbalist Hut."}
			var can_heal_party := false
			for creature_id in state.active_party:
				var record:Dictionary = state.creature(str(creature_id))
				if int(record.get("health",0)) > 0 and int(record.get("health",0)) < int(record.get("max_health",0)):
					can_heal_party = true
					break
			if player.health >= 100.0 and not can_heal_party:
				return {"ok":false,"reason":"Your explorer and living active companions are already at full health."}
			result = state.consume_tonic()
			if bool(result.get("ok",false)):
				player.health = minf(100.0, player.health + float(M30State.TONIC_HEAL))
		"drill":
			if id != "training": return {"ok":false,"reason":"Growth drills run at the Training Yard."}
			result = state.run_training_drill(token)
		_:
			return {"ok":false,"reason":"Unknown facility action."}
	if bool(result.get("ok",false)):
		if not save_progress(false):
			state.restore(before)
			player.health = old_health
			return {"ok":false,"reason":"Save failed; the facility transaction was rolled back. " + frontier_store.last_error}
		_refresh_facility_visuals()
		if id == "training": apply_party_runtime()
		if id == "herbalist" and action == "use_tonic": apply_party_runtime()
		if is_instance_valid(hud): hud.refresh()
	player.emit_status(str(result.get("reason","")))
	return result

func snapshot() -> Dictionary:
	var data := super.snapshot()
	data.version = M30Save.M30_VERSION
	return data

func save_progress(manual:bool=false) -> bool:
	if training_session_active: return true
	if raid_active or transitioning or not ready_for_play or pending_spawn or in_combat(): return false
	if testing: return true
	if save_blocked or not is_instance_valid(fstate): return false
	m30_state().effective_now()
	var store := frontier_store as M30Save
	var ok := store.write_save(snapshot(), M30Save.M30_PATH)
	hud.save_status = "M30 saved locally" if ok else "SAVE FAILED"
	if manual or not ok:
		player.emit_status(hud.save_status if ok else store.last_error)
	return ok

func load_progress(manual:bool=false) -> bool:
	if transitioning or pending_spawn or in_combat() or training_session_active: return false
	var store := frontier_store as M30Save
	var data := store.load_save(M30Save.M30_PATH)
	if data.is_empty():
		var existing := false
		for path in [M30Save.M30_PATH,M30Save.M30_PATH+".bak",ContractSave.CONTRACT_PATH,ContractSave.CONTRACT_PATH+".bak",ProfessionSave.PROFESSION_PATH,ProfessionSave.PROFESSION_PATH+".bak"]:
			if FileAccess.file_exists(path): existing = true; break
		save_blocked = existing
		if manual or save_blocked: player.emit_status(store.last_error)
		return false
	if store.migrated_legacy and not store.write_save(data, M30Save.M30_PATH):
		save_blocked = true
		if manual: player.emit_status(store.last_error)
		return false
	save_blocked = false
	return apply_snapshot(data)

func apply_snapshot(data:Dictionary) -> bool:
	if not M30Save.valid(data) or raid_active or transitioning or pending_spawn or in_combat() or training_session_active: return false
	transitioning = true
	call_deferred("_restore_progress", data.duplicate(true))
	return true

func _restore_progress(data:Dictionary) -> void:
	await super._restore_progress(data)
	_refresh_facility_visuals()
	hud.save_status = "M30 backup recovered" if frontier_store.recovered_backup else "M30 facilities and inherited progress loaded"
	if not frontier_store.recovered_backup:
		player.emit_status("M30 Outpost facilities restored. Existing missions and eggs keep their saved finish times.")
	hud.refresh()

func new_expedition() -> void:
	if not can_change_gear(): return
	var state := m30_state()
	var keep_contract := state.contract_meta.duplicate(true)
	var keep_facilities := state.facility_meta.duplicate(true)
	save_blocked = false
	_clear_raid_runtime()
	var fresh := _make_mission_state() as M30State
	var campaign := fresh.snapshot()
	campaign.contract_meta = keep_contract
	campaign.facility_meta = keep_facilities
	var extension_state := state.snapshot()
	if campaign.has("m301_meta") and extension_state.has("m301_meta"):
		campaign.m301_meta = extension_state.m301_meta.duplicate(true)
	fresh.restore(campaign)
	state.restore(fresh.snapshot())
	tier = 1
	hud.pause_panel.hide()
	hud.gear_panel.hide()
	player.health = 100
	await _switch_zone(0,false)
	apply_active_companion()
	player.sync_equipment()
	if companion is WorldPolishCompanion: (companion as WorldPolishCompanion).set_summoned(false,false)
	state.set_companion_summoned(false)
	_refresh_facility_visuals()
	hud.refresh()
	save_progress(true)

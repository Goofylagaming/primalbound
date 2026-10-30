class_name NurseryWorld
extends "res://scripts/companion_party/companion_party_world.gd"

const NURSERY_POSITION:=Vector3(-75,0,17)
var nursery_point:NurseryPoint
var nursery_art:NurseryArt

func _make_mission_state()->MissionLodgeState:return NurseryState.new()
func _make_mission_save()->MissionLodgeSave:return NurserySave.new()
func _make_mission_hud()->MissionLodgeHUD:return NurseryHUD.new()

func _make_lodge_art()->MissionLodgeArt:
	var art:=NurseryMissionLodgeArt.new();art.adventure=self;return art

func _ready()->void:
	name="PrimalboundNurserySanctuary"
	super._ready()

func _build_zone()->void:
	nursery_point=null;nursery_art=null
	super._build_zone()
	if tier!=1 or region!=0 or in_dungeon:return
	nursery_point=NurseryPoint.new();nursery_point.kind="nursery";nursery_point.display_name="Nursery / Breed & Hatch"
	nursery_point.position=NURSERY_POSITION;nursery_point.adventure=self;zone_root.add_child(nursery_point);points.append(nursery_point)
	nursery_art=NurseryArt.new();nursery_art.position=NURSERY_POSITION+Vector3(0,0,-2.5);zone_root.add_child(nursery_art)

func nursery_available()->bool:
	return ready_for_play and not transitioning and not pending_spawn and not raid_active and not in_combat() and not get_tree().paused and tier==1 and region==0 and not in_dungeon and is_instance_valid(nursery_point) and player.global_position.distance_to(nursery_point.global_position)<=3.0 and not save_blocked

func nursery_action(action:String,first_id:String="",second_id:String="",token:String="")->Dictionary:
	if not nursery_available():return {"ok":false,"reason":"Approach the Mosswatch Nursery outside combat to manage eggs and breeding."}
	var nursery:=fstate as NurseryState
	var before:=nursery.snapshot();var now:=nursery.effective_now();var result:Dictionary
	match action:
		"breed":result=nursery.breed_egg(first_id,second_id,token,now)
		"hatch":result=nursery.hatch_egg(first_id,now)
		"upgrade":result=nursery.upgrade_nursery(token)
		"favourite":result=nursery.toggle_breeder_favourite(first_id)
		_:return {"ok":false,"reason":"Unknown Nursery action."}
	if result.ok and action=="hatch":record_species_event(str(result.creature.species_id),"hatched")
	if result.ok and not save_progress(false):
		nursery.restore(before)
		return {"ok":false,"reason":"Save failed; the Nursery transaction was rolled back. "+frontier_store.last_error}
	if result.ok and action=="hatch":apply_party_runtime()
	player.emit_status(str(result.reason));hud.refresh()
	return result

func snapshot()->Dictionary:
	var data:=super.snapshot();data.version=NurserySave.NURSERY_VERSION
	return data

func save_progress(manual:bool=true)->bool:
	if raid_active or transitioning or not ready_for_play or pending_spawn or in_combat():return false
	if testing:return true
	if save_blocked:return false
	(fstate as NurseryState).effective_now()
	var ok:bool=(frontier_store as NurserySave).write_save(snapshot(),NurserySave.NURSERY_PATH)
	hud.save_status="M23 saved locally" if ok else "SAVE FAILED"
	if manual or not ok:player.emit_status(hud.save_status if ok else frontier_store.last_error)
	return ok

func load_progress(manual:bool=true)->bool:
	if transitioning or pending_spawn or in_combat():return false
	var store:=frontier_store as NurserySave
	var data:=store.load_save(NurserySave.NURSERY_PATH)
	if data.is_empty():
		save_blocked=FileAccess.file_exists(NurserySave.NURSERY_PATH) or FileAccess.file_exists(NurserySave.NURSERY_PATH+".bak")
		if not save_blocked:
			for path in [CompanionPartySave.PARTY_PATH,CompanionPartySave.PARTY_PATH+".bak",MissionLodgeSave.LODGE_PATH,MissionLodgeSave.LODGE_PATH+".bak",WorldResourcesSave.RESOURCES_PATH,WorldResourcesSave.RESOURCES_PATH+".bak"]:
				if FileAccess.file_exists(path):save_blocked=true;break
		if manual or save_blocked:player.emit_status(store.last_error)
		return false
	if store.migrated_legacy and not store.write_save(data,NurserySave.NURSERY_PATH):
		save_blocked=true
		if manual:player.emit_status(store.last_error)
		return false
	save_blocked=false
	return apply_snapshot(data)

func apply_snapshot(data:Dictionary)->bool:
	if not NurserySave.valid(data) or raid_active or transitioning or pending_spawn or in_combat():return false
	transitioning=true;call_deferred("_restore_progress",data.duplicate(true));return true

func import_m22()->bool:
	if testing or not can_change_gear():return false
	var source:=CompanionPartySave.new().load_save(CompanionPartySave.PARTY_PATH)
	if source.is_empty():player.emit_status("No valid M22 or earlier progress found; source saves remain unchanged.");return false
	var data:=NurserySave.migrate_m22(source)
	if data.is_empty():player.emit_status("M22 import failed validation; source saves remain unchanged.");return false
	if not (frontier_store as NurserySave).write_save(data,NurserySave.NURSERY_PATH):player.emit_status(frontier_store.last_error);return false
	save_blocked=false;return apply_snapshot(data)

func import_m20_2()->bool:return import_m22()

func _restore_progress(data:Dictionary)->void:
	await super._restore_progress(data)
	hud.save_status="M23 backup recovered" if frontier_store.recovered_backup else "M23 Nursery loaded"
	player.emit_status(hud.save_status+" / eggs, lineage and recovery restored.")
	if is_instance_valid(lodge_art):lodge_art.refresh_staging(fstate as MissionLodgeState)
	hud.refresh()

func new_expedition()->void:
	if not can_change_gear():return
	save_blocked=false;_clear_raid_runtime();fstate.restore(NurseryState.new().snapshot());tier=1;region=0
	hud.pause_panel.hide();hud.gear_panel.hide();player.health=100
	await _switch_zone(0,false);apply_party_runtime();player.sync_equipment()
	if companion is WorldPolishCompanion:(companion as WorldPolishCompanion).set_summoned(false,false)
	(fstate as WorldResourcesState).set_companion_summoned(false);apply_party_runtime()
	hud.refresh();save_progress(true)

func _lodge_tick()->void:
	super._lodge_tick()
	if is_instance_valid(lodge_art):lodge_art.refresh_staging(fstate as MissionLodgeState)

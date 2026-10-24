class_name GrowthWorld
extends "res://scripts/mutant_guardians/mutant_world.gd"

const GROWTH_FOCUS_POSITION:=Vector3(-54,0,50)
var growth_focus:GrowthFocusPoint

func _make_mission_state()->MissionLodgeState:return GrowthState.new()
func _make_mission_save()->MissionLodgeSave:return GrowthSave.new()
func _make_mission_hud()->MissionLodgeHUD:return GrowthHUD.new()

func _ready()->void:
	name="PrimalboundGrowthSanctuary"
	super._ready()

func _build_zone()->void:
	growth_focus=null
	super._build_zone()
	if tier!=1 or region!=0 or in_dungeon:return
	growth_focus=GrowthFocusPoint.new();growth_focus.kind="growth_focus";growth_focus.display_name="Sanctuary Growth & Prime Focus"
	growth_focus.position=GROWTH_FOCUS_POSITION;growth_focus.adventure=self;zone_root.add_child(growth_focus);points.append(growth_focus)
	var art:=MissionLodgeArt.new();art.position=GROWTH_FOCUS_POSITION;zone_root.add_child(art)

func growth_focus_available()->bool:
	return ready_for_play and not save_blocked and not transitioning and not pending_spawn and not raid_active and not in_combat() and not get_tree().paused and tier==1 and region==0 and not in_dungeon and is_instance_valid(growth_focus) and player.global_position.distance_to(growth_focus.global_position)<=5.0

func open_growth_focus()->void:
	if not growth_focus_available():
		player.emit_status("Approach the physical Growth & Prime Focus in Mosswatch Sanctuary outside combat.");return
	if hud.has_method("open_growth_focus"):hud.open_growth_focus()

func growth_action(action:String,id:String,amount:int,token:String)->Dictionary:
	if not growth_focus_available():return {"ok":false,"reason":"Use the physical Growth & Prime Focus in Mosswatch Sanctuary outside combat."}
	var state:=fstate as GrowthState;var before:=state.snapshot();var result:Dictionary
	match action:
		"growth":
			var growth_quote:=state.quote_growth(id,amount)
			result=state.apply_growth_quote(growth_quote,token)
		"upgrade_all":
			var all_quote:=state.quote_upgrade_all(amount)
			result=state.apply_growth_quote(all_quote,token)
		"prime":result=state.awaken_prime(id,token)
		_:return {"ok":false,"reason":"Unknown Sanctuary focus action."}
	if result.ok:
		if not save_progress(false):
			state.restore(before);return {"ok":false,"reason":"Save failed; growth changes were rolled back. "+frontier_store.last_error}
		apply_party_runtime();hud.refresh()
		if action=="prime":_play_prime_awakening()
	player.emit_status(str(result.reason));return result

func _play_prime_awakening()->void:
	if not is_instance_valid(growth_focus):return
	var flare:=MeshInstance3D.new();var sphere:=SphereMesh.new();sphere.radius=0.45;sphere.height=0.9;flare.mesh=sphere
	var material:=StandardMaterial3D.new();material.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
	material.transparency=BaseMaterial3D.TRANSPARENCY_ALPHA;material.albedo_color=Color(0.72,0.92,1.0,0.68)
	material.emission_enabled=true;material.emission=Color(0.3,0.72,1.0);material.emission_energy_multiplier=2.0
	flare.material_override=material;flare.position=growth_focus.position+Vector3(0,1.4,0);zone_root.add_child(flare)
	var tween:=create_tween();tween.tween_property(flare,"scale",Vector3.ONE*2.6,1.2).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT)
	tween.tween_callback(flare.queue_free)

func lodge_action(action:String,id:String,members:Array,token:String)->Dictionary:
	var crew:Array=members.duplicate(true)
	if action=="collect":
		var job:Dictionary=(fstate as GrowthState).mission_job(id)
		crew=job.get("crew",[]).duplicate(true)
	var result:Dictionary=super.lodge_action(action,id,members,token)
	if result.get("ok",false) and action=="collect":
		var state:=fstate as GrowthState;var before:=state.snapshot()
		state.award_growth_xp("lodge",crew)
		if not save_progress(false):state.restore(before);result.ok=false;result.reason="Returned mission growth could not be saved; its growth training was rolled back. "+frontier_store.last_error
		apply_party_runtime();hud.refresh()
	return result

func encounter_defeated(enemy:FrontierEnemy)->void:
	if enemy is MutantGuardian:return
	super.encounter_defeated(enemy)
	var state:=fstate as GrowthState
	state.award_growth_xp("guardian" if enemy.boss else "combat")
	apply_party_runtime();save_progress(false)

func mutant_encounter_defeated(enemy:MutantGuardian)->void:
	var boss_id:=active_mutant_id
	var victories_before:=int((fstate as MutantState).mutant_research.get(boss_id,{}).get("victories",0))
	super.mutant_encounter_defeated(enemy)
	var victories_after:=int((fstate as MutantState).mutant_research.get(boss_id,{}).get("victories",0))
	if victories_after>victories_before:
		(fstate as GrowthState).award_growth_xp("mutant")
		apply_party_runtime();save_progress(false)

func snapshot()->Dictionary:
	var data:=super.snapshot();data.version=GrowthSave.GROWTH_VERSION;return data

func save_progress(manual:bool=true)->bool:
	if raid_active or transitioning or not ready_for_play or pending_spawn or in_combat():return false
	if testing:return true
	if save_blocked:return false
	(fstate as GrowthState).effective_now()
	var ok:bool=(frontier_store as GrowthSave).write_save(snapshot(),GrowthSave.GROWTH_PATH)
	hud.save_status="M26 saved locally" if ok else "SAVE FAILED"
	if manual or not ok:player.emit_status(hud.save_status if ok else frontier_store.last_error)
	return ok

func load_progress(manual:bool=false)->bool:
	if transitioning or pending_spawn or in_combat():return false
	var store:=frontier_store as GrowthSave;var data:=store.load_save(GrowthSave.GROWTH_PATH)
	if data.is_empty():
		save_blocked=FileAccess.file_exists(GrowthSave.GROWTH_PATH) or FileAccess.file_exists(GrowthSave.GROWTH_PATH+".bak")
		if manual or save_blocked:player.emit_status(store.last_error)
		return false
	if store.migrated_legacy and not store.write_save(data,GrowthSave.GROWTH_PATH):
		save_blocked=true
		if manual:player.emit_status(store.last_error)
		return false
	save_blocked=false;return apply_snapshot(data)

func apply_snapshot(data:Dictionary)->bool:
	if not GrowthSave.valid(data) or raid_active or transitioning or pending_spawn or in_combat():return false
	transitioning=true;call_deferred("_restore_progress",data.duplicate(true));return true

func _restore_progress(data:Dictionary)->void:
	await super._restore_progress(data)
	hud.save_status="M26 backup recovered" if frontier_store.recovered_backup else "M26 Sanctuary Growth loaded"
	player.emit_status(hud.save_status+" / Growth, training and Prime progress restored.");apply_party_runtime();hud.refresh()

func new_expedition()->void:
	if not can_change_gear():return
	save_blocked=false;active_mutant=null;active_mutant_id="";active_mutant_token="";active_mutant_reward.clear();_clear_raid_runtime()
	fstate.restore(GrowthState.new().snapshot());tier=1;region=0;hud.pause_panel.hide();hud.gear_panel.hide();player.health=100
	await _switch_zone(0,false);apply_party_runtime();player.sync_equipment()
	if companion is WorldPolishCompanion:(companion as WorldPolishCompanion).set_summoned(false,false)
	(fstate as WorldResourcesState).set_companion_summoned(false);apply_party_runtime();hud.refresh();save_progress(true)

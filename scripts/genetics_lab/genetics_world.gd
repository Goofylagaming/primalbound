extends "res://scripts/nursery/nursery_world.gd"

const GENETICS_LAB_POSITION:=Vector3(-50,0,64)
var genetics_lab_point:GeneticsLabPoint
var genetics_lab_art:GeneticsLabArt
var venom_field:HybridVenomField

func _make_mission_state()->MissionLodgeState:return GeneticsState.new()
func _make_mission_save()->MissionLodgeSave:return GeneticsSave.new()
func _make_mission_hud()->MissionLodgeHUD:return GeneticsHUD.new()

func _ready()->void:
	name="PrimalboundGeneticsSanctuary"
	super._ready()

func _build_zone()->void:
	genetics_lab_point=null;genetics_lab_art=null
	super._build_zone()
	if tier!=1 or region!=0 or in_dungeon:return
	genetics_lab_point=GeneticsLabPoint.new();genetics_lab_point.kind="genetics_lab";genetics_lab_point.display_name="Genetics Lab / Research & Forge"
	genetics_lab_point.position=GENETICS_LAB_POSITION;genetics_lab_point.adventure=self;zone_root.add_child(genetics_lab_point);points.append(genetics_lab_point)
	genetics_lab_art=GeneticsLabArt.new();genetics_lab_art.position=GENETICS_LAB_POSITION+Vector3(0,0,-2.2);zone_root.add_child(genetics_lab_art)

func genetics_available()->bool:
	return ready_for_play and not transitioning and not pending_spawn and not raid_active and not in_combat() and not get_tree().paused and tier==1 and region==0 and not in_dungeon and is_instance_valid(genetics_lab_point) and player.global_position.distance_to(genetics_lab_point.global_position)<=4.0 and not save_blocked

func genetics_action(action:String,hybrid_id:String,token:String="")->Dictionary:
	if not genetics_available():return {"ok":false,"reason":"Approach the Mosswatch Genetics Lab outside combat to research and forge hybrids."}
	if action!="forge":return {"ok":false,"reason":"Unknown Genetics Lab action."}
	var state:=fstate as GeneticsState;var before:=state.snapshot();var result:=state.forge_hybrid(hybrid_id,token)
	if result.ok and not save_progress(false):
		state.restore(before);return {"ok":false,"reason":"Save failed; the forge transaction was rolled back. "+frontier_store.last_error}
	if result.ok:apply_party_runtime()
	player.emit_status(str(result.reason));hud.refresh()
	return result

func command_available()->bool:
	return ready_for_play and not transitioning and not pending_spawn and not raid_active and not get_tree().paused and not hud.modal.visible and not hud.atlas_panel.visible and not hud.gear_panel.visible

func queue_companion_skill()->bool:
	if not command_available():return false
	if not is_instance_valid(companion) or not companion is PartyCompanion or companion.hybrid_ability==null:
		player.emit_status("The active companion has no Genetics Lab ability.");return false
	var target:=player.combat_target as FrontierEnemy
	var ability:=companion.hybrid_ability as HybridAbilityController
	var reason:=ability.can_activate(companion,target,fstate)
	if not reason.is_empty():player.emit_status(reason);return false
	return ability.activate(companion,target,fstate)

func record_event(message:String)->void:
	if is_instance_valid(player):player.emit_status(message)

func spawn_hybrid_venom_field(actor:PartyCompanion,target:Node3D,power:float,radius:float,seconds:float,ratio:float,slow:float)->void:
	if is_instance_valid(venom_field):return
	venom_field=HybridVenomField.new();venom_field.configure(self,target.global_position,power,radius,seconds,ratio,slow);zone_root.add_child(venom_field)
	venom_field.tree_exited.connect(func():venom_field=null)
	actor.get_node("VisualRoot").action("stomp",0.6)

func apply_hybrid_howl(origin:Vector3,radius:float,duration:float,damage_reduction:float,slow:float)->void:
	for enemy in enemies:
		if is_instance_valid(enemy) and enemy is FrontierEnemy and not enemy.dead:
			var offset:Vector3=enemy.global_position-origin;offset.y=0
			if offset.length()<=radius:enemy.apply_hybrid_status(duration,damage_reduction,slow)
	var ring:=MeshInstance3D.new();var mesh:=TorusMesh.new();mesh.inner_radius=0.6;mesh.outer_radius=0.86
	ring.mesh=mesh;ring.global_position=origin+Vector3(0,0.12,0);ring.scale.y=0.12;ring.material_override=PrimalPalette.material(Color("9dd9ee"));ring.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	zone_root.add_child(ring);var tween:=create_tween();tween.tween_property(ring,"scale",Vector3(radius,0.12,radius),0.55);tween.tween_callback(ring.queue_free)
	player.emit_status("SHATTERING HOWL / enemies nearby slowed and weakened for 6 seconds.")

func snapshot()->Dictionary:
	var data:=super.snapshot();data.version=GeneticsSave.GENETICS_VERSION;return data

func save_progress(manual:bool=true)->bool:
	if raid_active or transitioning or not ready_for_play or pending_spawn or in_combat():return false
	if testing:return true
	if save_blocked:return false
	(fstate as GeneticsState).effective_now()
	var ok:bool=(frontier_store as GeneticsSave).write_save(snapshot(),GeneticsSave.GENETICS_PATH)
	hud.save_status="M24 saved locally" if ok else "SAVE FAILED"
	if manual or not ok:player.emit_status(hud.save_status if ok else frontier_store.last_error)
	return ok

func load_progress(manual:bool=false)->bool:
	if transitioning or pending_spawn or in_combat():return false
	var store:=frontier_store as GeneticsSave;var data:=store.load_save(GeneticsSave.GENETICS_PATH)
	if data.is_empty():
		save_blocked=FileAccess.file_exists(GeneticsSave.GENETICS_PATH) or FileAccess.file_exists(GeneticsSave.GENETICS_PATH+".bak")
		if not save_blocked:
			for path in [NurserySave.NURSERY_PATH,NurserySave.NURSERY_PATH+".bak",CompanionPartySave.PARTY_PATH,CompanionPartySave.PARTY_PATH+".bak",MissionLodgeSave.LODGE_PATH,MissionLodgeSave.LODGE_PATH+".bak",WorldResourcesSave.RESOURCES_PATH,WorldResourcesSave.RESOURCES_PATH+".bak"]:
				if FileAccess.file_exists(path):save_blocked=true;break
		if manual or save_blocked:player.emit_status(store.last_error)
		return false
	if store.migrated_legacy and not store.write_save(data,GeneticsSave.GENETICS_PATH):
		save_blocked=true
		if manual:player.emit_status(store.last_error)
		return false
	save_blocked=false
	return apply_snapshot(data)

func apply_snapshot(data:Dictionary)->bool:
	if not GeneticsSave.valid(data) or raid_active or transitioning or pending_spawn or in_combat():return false
	transitioning=true;call_deferred("_restore_progress",data.duplicate(true));return true

func import_m23()->bool:
	if testing or not can_change_gear():return false
	var source:=NurserySave.new().load_save(NurserySave.NURSERY_PATH)
	if source.is_empty():player.emit_status("No valid M23 or earlier progress found; source saves remain unchanged.");return false
	var data:=GeneticsSave.migrate_m23(source)
	if data.is_empty():player.emit_status("M23 import failed validation; source saves remain unchanged.");return false
	if not (frontier_store as GeneticsSave).write_save(data,GeneticsSave.GENETICS_PATH):player.emit_status(frontier_store.last_error);return false
	save_blocked=false;return apply_snapshot(data)

func import_m22()->bool:return import_m23()
func import_m20_2()->bool:return import_m23()

func _restore_progress(data:Dictionary)->void:
	await super._restore_progress(data)
	hud.save_status="M24 backup recovered" if frontier_store.recovered_backup else "M24 Genetics Lab loaded"
	player.emit_status(hud.save_status+" / hybrid DNA, forge ownership and M23 progress restored.")
	hud.refresh()

func new_expedition()->void:
	if not can_change_gear():return
	save_blocked=false;_clear_raid_runtime();fstate.restore(GeneticsState.new().snapshot());tier=1;region=0
	hud.pause_panel.hide();hud.gear_panel.hide();player.health=100
	await _switch_zone(0,false);apply_party_runtime();player.sync_equipment()
	if companion is WorldPolishCompanion:(companion as WorldPolishCompanion).set_summoned(false,false)
	(fstate as WorldResourcesState).set_companion_summoned(false);apply_party_runtime()
	hud.refresh();save_progress(true)

func _process(delta:float)->void:
	super._process(delta)
	if not ready_for_play:return
	var context:="combat" if in_combat() else "sanctuary" if tier==1 and region==0 and not in_dungeon else "exploration"
	M24Music.set_context(context)


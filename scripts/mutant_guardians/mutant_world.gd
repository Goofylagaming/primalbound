class_name MutantWorld
extends "res://scripts/genetics_lab/genetics_world.gd"

const LAIR_OFFSET:=Vector3(8.0,0,0)
var mutant_lair_point:MutantLairPoint
var active_mutant:MutantGuardian
var active_mutant_id:=""
var active_mutant_token:=""
var active_mutant_reward:Dictionary={}
var mutant_last_engagement:=0.0
var mutant_rng:=RandomNumberGenerator.new()
var mutant_fractured_remaining:=0.0
var mutant_slow_remaining:=0.0
var mutant_slow_factor:=1.0
var mutant_original_move_speed:=0.0

func _make_mission_state()->MissionLodgeState:return MutantState.new()
func _make_mission_save()->MissionLodgeSave:return MutantSave.new()
func _make_mission_hud()->MissionLodgeHUD:return MutantHUD.new()

func _ready()->void:
	name="PrimalboundMutantGuardians"
	mutant_rng.randomize()
	super._ready()

func _build_zone()->void:
	mutant_lair_point=null
	super._build_zone()
	if in_dungeon:return
	for profile in MutantCatalog.all_profiles():
		if int(profile.region)!=region:continue
		var point:=MutantLairPoint.new();point.kind="mutant_lair";point.mutant_id=str(profile.id);point.display_name=str(profile.name)+" / Mutant Lair"
		point.position=CampaignCatalog.SPECIAL_POINT+LAIR_OFFSET;point.adventure=self;zone_root.add_child(point);points.append(point);mutant_lair_point=point
		var art:=MutantLairArt.new();art.position=point.position+Vector3(0,0,-2.0);zone_root.add_child(art)
		break

func mutant_lair_available(id:String)->bool:
	var p:=MutantCatalog.profile(id)
	return ready_for_play and not save_blocked and not transitioning and not pending_spawn and not raid_active and not in_combat() and not get_tree().paused and not in_dungeon and not p.is_empty() and region==int(p.region) and is_instance_valid(mutant_lair_point) and mutant_lair_point.mutant_id==id and player.global_position.distance_to(mutant_lair_point.global_position)<=3.0

func open_mutant_lair(id:String)->void:
	if not mutant_lair_available(id):return
	(fstate as MutantState).mark_mutant_seen(id);save_progress(false)
	if hud.has_method("open_mutant_lair"):hud.open_mutant_lair(id)

func start_mutant_hunt(id:String)->Dictionary:
	if not mutant_lair_available(id):return {"ok":false,"reason":"Approach the correct physical Mutant Lair outside combat."}
	var state:=fstate as MutantState
	var gate:=MutantRewardState.can_start_mutant(state,id,tier,CompanionPartyState.GEAR_CAPACITY-state.gear_used())
	if not gate.ok:return gate
	var boss_ref:=ExpeditionCatalog.encounter(tier*1000)
	if boss_ref.is_empty() or not bool(boss_ref.boss):return {"ok":false,"reason":"Final Guardian scaling data is unavailable."}
	active_mutant_id=id;active_mutant_token=Crypto.new().generate_random_bytes(20).hex_encode()
	var before:=state.snapshot()
	var reward:=MutantCatalog.reward_for(id,tier,mutant_rng)
	reward.boss_id=id;reward.tier=tier;reward.encounter_token=active_mutant_token
	reward.first_clear=not id in state.mutant_rewards.first_clear_claimed
	if not reward.first_clear:reward.dna=0;reward.prime_essence=0
	active_mutant_reward=reward;mutant_last_engagement=0.0
	state.mutant_research[id].fought=true;state.changed.emit()
	if not save_progress(false):
		state.restore(before);active_mutant_id="";active_mutant_token="";active_mutant_reward.clear()
		return {"ok":false,"reason":"Could not save the hunt record. No encounter was started."}
	if not state.begin_mutant_encounter(id,tier,active_mutant_token):
		state.restore(before);active_mutant_id="";active_mutant_token="";active_mutant_reward.clear()
		return {"ok":false,"reason":"A Guardian encounter is already active."}
	var profile:=MutantCatalog.profile(id)
	var enemy:=MutantGuardian.new();enemy.configure(self,id,tier,active_mutant_token,float(boss_ref.hp)*2.0*float(profile.threat),float(boss_ref.damage)*float(profile.threat))
	enemy.position=mutant_lair_point.global_position+Vector3(0,0,5.0);zone_root.add_child(enemy);enemies.append(enemy);active_mutant=enemy
	player.cancel_action();player.emit_status("%s emerges from the lair. Watch for its marked specials."%str(profile.name));return {"ok":true,"reason":"Guardian encounter started."}

func show_mutant_warning(enemy:MutantGuardian,position:Vector3,radius:float,text:String)->void:
	if not is_instance_valid(enemy) or not is_instance_valid(enemy.warning_mesh):return
	enemy.warning_mesh.global_position=Vector3(position.x,0.1,position.z);enemy.warning_mesh.scale=Vector3(radius,0.1,radius);enemy.warning_mesh.show()
	enemy.label.text=enemy.display_name+"\n"+text

func show_mutant_pools(enemy:MutantGuardian,positions:Array[Vector3],radius:float,_duration:float)->void:
	for pos in positions:
		var ring:=MeshInstance3D.new();var mesh:=CylinderMesh.new();mesh.top_radius=radius;mesh.bottom_radius=radius;mesh.height=0.12
		ring.mesh=mesh;ring.global_position=pos+Vector3(0,0.05,0);ring.material_override=PrimalPalette.material(Color("8e47ba"));ring.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF;ring.add_to_group("mutant_hazard_visual");zone_root.add_child(ring)
		get_tree().create_timer(6.0).timeout.connect(func():if is_instance_valid(ring):ring.queue_free())
	player.emit_status("Abyss pools remain active for 6 seconds. Move out of the violet circles.")

func mutant_hazard_tick(enemy:MutantGuardian,positions:Array[Vector3],damage:float)->void:
	for pos in positions:
		if player.global_position.distance_to(pos)<3.0:
			if enemy.mutant_id=="abyss-splicer":_mutant_player_damage(damage,enemy);apply_mutant_slow(1.2,0.75)
			else:apply_mutant_slow(1.2,0.70)
			break

func apply_mutant_fracture(seconds:float)->void:
	mutant_fractured_remaining=maxf(mutant_fractured_remaining,seconds)
	if is_instance_valid(active_mutant):active_mutant.fracture_remaining=maxf(active_mutant.fracture_remaining,seconds)
	player.emit_status("Fractured: take 20% more Guardian damage for 6 seconds.")

func apply_mutant_slow(seconds:float,factor:float)->void:
	if mutant_slow_remaining<=0:mutant_original_move_speed=player.move_speed
	mutant_slow_remaining=maxf(mutant_slow_remaining,seconds);mutant_slow_factor=minf(mutant_slow_factor,factor)
	player.move_speed=mutant_original_move_speed*mutant_slow_factor

func _mutant_player_damage(amount:float,enemy:MutantGuardian)->void:
	player.take_area_damage(amount*(1.20 if mutant_fractured_remaining>0 else 1.0),enemy)

func damage_mutant_cone(enemy:MutantGuardian,origin:Vector3,target:Vector3,range:float,damage:float)->void:
	var direction:=target-origin;direction.y=0;direction=direction.normalized()
	var offset:=player.global_position-origin;offset.y=0
	if offset.length()<=range and direction.dot(offset.normalized())>=0.68:_mutant_player_damage(damage,enemy)

func damage_mutant_ring(enemy:MutantGuardian,origin:Vector3,radius:float,damage:float)->void:
	if player.global_position.distance_to(origin)<radius:_mutant_player_damage(damage,enemy)

func show_mutant_frost_zones(enemy:MutantGuardian,origin:Vector3,late:bool)->void:
	var count:=8 if late else 4
	enemy.hazard_positions.clear()
	for i in count:
		var angle:=TAU*float(i)/float(count)
		var pos:=origin+Vector3(cos(angle)*4.0,0,sin(angle)*4.0)
		enemy.hazard_positions.append(pos)
		var zone:=MeshInstance3D.new();var mesh:=CylinderMesh.new();mesh.top_radius=1.25;mesh.bottom_radius=1.25;mesh.height=0.08
		zone.mesh=mesh;zone.global_position=pos+Vector3(0,0.04,0);zone.material_override=PrimalPalette.material(Color("8fc7e1"));zone.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF;zone.add_to_group("mutant_hazard_visual");zone_root.add_child(zone)
		get_tree().create_timer(8.0).timeout.connect(func():if is_instance_valid(zone):zone.queue_free())
	enemy.hazard_remaining=8.0;enemy.hazard_tick=0.2

func mutant_encounter_defeated(enemy:MutantGuardian)->void:
	if enemy!=active_mutant or enemy.hunt_token!=active_mutant_token or enemy.terminal_state!="defeated":return
	var state:=fstate as MutantState
	if not state.mark_mutant_encounter_defeated(active_mutant_id,tier,active_mutant_token):
		player.emit_status("This Guardian defeat does not match the live hunt. No reward was claimed.");mutant_encounter_reset(enemy);return
	var before:=state.snapshot()
	var result:=MutantRewardState.commit_mutant_victory(state,active_mutant_id,tier,active_mutant_token,active_mutant_reward)
	if not result.ok:
		state.restore(before);player.emit_status(str(result.reason));mutant_encounter_reset(enemy);return
	if not save_progress(false):
		state.restore(before);player.emit_status("Victory reward save failed; the Guardian has returned and no reward was claimed. "+frontier_store.last_error);mutant_encounter_reset(enemy);return
	if is_instance_valid(audio):audio.play("victory")
	player.combat_target=null;player.emit_status(str(result.reason));hud.refresh()
	active_mutant=null;active_mutant_id="";active_mutant_token="";active_mutant_reward.clear()

func mutant_encounter_reset(enemy:MutantGuardian)->void:
	if enemy!=active_mutant:return
	(fstate as MutantState).cancel_mutant_encounter(active_mutant_token)
	if is_instance_valid(player):player.combat_target=null
	var id:=active_mutant_id
	if is_instance_valid(enemy):
		if enemies.has(enemy):enemies.erase(enemy)
		enemy.queue_free()
	active_mutant=null;active_mutant_id="";active_mutant_token="";active_mutant_reward.clear();mutant_last_engagement=0.0
	mutant_fractured_remaining=0.0
	if mutant_slow_remaining>0 and is_instance_valid(player):player.move_speed=mutant_original_move_speed
	mutant_slow_remaining=0.0;mutant_slow_factor=1.0
	for visual in get_tree().get_nodes_in_group("mutant_hazard_visual"):
		if is_instance_valid(visual):visual.queue_free()
	if is_instance_valid(player):player.emit_status("The Guardian returned to its lair. The reset awarded no rewards.")
	if is_instance_valid(hud):hud.refresh()

func _process(delta:float)->void:
	super._process(delta)
	mutant_fractured_remaining=maxf(0.0,mutant_fractured_remaining-delta)
	if mutant_slow_remaining>0:
		mutant_slow_remaining=maxf(0.0,mutant_slow_remaining-delta)
		if mutant_slow_remaining<=0:player.move_speed=mutant_original_move_speed;mutant_slow_factor=1.0
	if not is_instance_valid(active_mutant) or active_mutant.dead:return
	if player.health<=0:active_mutant.reset_without_rewards();return
	var home:=mutant_lair_point.global_position if is_instance_valid(mutant_lair_point) else active_mutant.home
	if player.global_position.distance_to(home)>34.0 or active_mutant.global_position.distance_to(home)>28.0:
		active_mutant.reset_without_rewards();return
	if active_mutant.engaged and player.global_position.distance_to(active_mutant.global_position)<=20.0:mutant_last_engagement=0.0
	else:mutant_last_engagement+=delta
	if mutant_last_engagement>=10.0:active_mutant.reset_without_rewards()

func encounter_defeated(enemy:FrontierEnemy)->void:
	if enemy is MutantGuardian:return
	super.encounter_defeated(enemy)

func snapshot()->Dictionary:
	var data:=super.snapshot();data.version=MutantSave.MUTANT_VERSION;return data

func save_progress(manual:bool=true)->bool:
	if raid_active or transitioning or not ready_for_play or pending_spawn or in_combat():return false
	if testing:return true
	if save_blocked:return false
	(fstate as MutantState).effective_now()
	var ok:bool=(frontier_store as MutantSave).write_save(snapshot(),MutantSave.MUTANT_PATH)
	hud.save_status="M25 saved locally" if ok else "SAVE FAILED"
	if manual or not ok:player.emit_status(hud.save_status if ok else frontier_store.last_error)
	return ok

func load_progress(manual:bool=false)->bool:
	if transitioning or pending_spawn or in_combat():return false
	var store:=frontier_store as MutantSave;var data:=store.load_save(MutantSave.MUTANT_PATH)
	if data.is_empty():
		save_blocked=FileAccess.file_exists(MutantSave.MUTANT_PATH) or FileAccess.file_exists(MutantSave.MUTANT_PATH+".bak")
		if manual or save_blocked:player.emit_status(store.last_error)
		return false
	if store.migrated_legacy and not store.write_save(data,MutantSave.MUTANT_PATH):
		save_blocked=true
		if manual:player.emit_status(store.last_error)
		return false
	save_blocked=false;return apply_snapshot(data)

func apply_snapshot(data:Dictionary)->bool:
	if not MutantSave.valid(data) or raid_active or transitioning or pending_spawn or in_combat():return false
	transitioning=true;call_deferred("_restore_progress",data.duplicate(true));return true

func import_m24()->bool:
	if testing or not can_change_gear():return false
	var source:=GeneticsSave.new().load_save(GeneticsSave.GENETICS_PATH)
	if source.is_empty():player.emit_status("No valid M24 or earlier progress found; source saves remain unchanged.");return false
	var data:=MutantSave.migrate_m24(source)
	if data.is_empty():player.emit_status("M24 import failed validation; source saves remain unchanged.");return false
	if not (frontier_store as MutantSave).write_save(data,MutantSave.MUTANT_PATH):player.emit_status(frontier_store.last_error);return false
	save_blocked=false;return apply_snapshot(data)

func _restore_progress(data:Dictionary)->void:
	await super._restore_progress(data)
	hud.save_status="M25 backup recovered" if frontier_store.recovered_backup else "M25 Mutant Lairs loaded"
	player.emit_status(hud.save_status+" / Guardian research, DNA and set pieces restored.");hud.refresh()

func new_expedition()->void:
	if not can_change_gear():return
	save_blocked=false;active_mutant=null;active_mutant_id="";active_mutant_token="";active_mutant_reward.clear();_clear_raid_runtime()
	fstate.restore(MutantState.new().snapshot());tier=1;region=0;hud.pause_panel.hide();hud.gear_panel.hide();player.health=100
	await _switch_zone(0,false);apply_party_runtime();player.sync_equipment()
	if companion is WorldPolishCompanion:(companion as WorldPolishCompanion).set_summoned(false,false)
	(fstate as WorldResourcesState).set_companion_summoned(false);apply_party_runtime();hud.refresh();save_progress(true)


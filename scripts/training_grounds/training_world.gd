class_name TrainingWorld
extends "res://scripts/growth/growth_world.gd"

const TRAINING_YARD_POSITION := Vector3(-64, 0, -14)
const TRAINING_ARENA_CENTER := Vector3(18, 0, 6)
const TRAINING_ARENA_SIZE := Vector2(18, 16)

var training_point: TrainingGroundPoint
var training_art: TrainingGroundArt
var training_session_active := false
var training_mode := "practice"
var training_target: Dictionary = {}
var training_enemy: FrontierEnemy
var training_reports: Array[Dictionary] = []
var training_started_at_msec := 0
var training_metrics: Dictionary = {}
var _saved_training_state: GrowthState
var _saved_training_tier := 1
var _saved_training_region := 0
var _saved_training_dungeon := false
var _saved_training_player_position := Vector3.ZERO
var _saved_training_player_health := 100.0
var _saved_training_player_speed := 8.0
var _saved_mutant_slow_end_msec := 0
var _saved_mutant_fracture_end_msec := 0
var _saved_mutant_slow_was_active := false
var _saved_mutant_fracture_was_active := false
var _saved_mutant_original_speed := 8.0
var _saved_mutant_slow_factor := 1.0
var _saved_training_actor_positions: Array[Dictionary] = []
var _saved_training_enemies: Array[Dictionary] = []
var _last_player_health := 100.0
var _last_target_health := 0.0
var _last_companion_damage := 0.0
var _last_party_health: Dictionary = {}

func _make_mission_hud() -> MissionLodgeHUD:
	return TrainingHUD.new()

func _build_zone() -> void:
	training_point = null
	training_art = null
	super._build_zone()
	if tier != 1 or region != 0 or in_dungeon:
		return
	training_point = TrainingGroundPoint.new()
	training_point.kind = "training_grounds"
	training_point.display_name = "Training Grounds / Practice & Assessment"
	training_point.position = TRAINING_YARD_POSITION
	training_point.adventure = self
	zone_root.add_child(training_point)
	points.append(training_point)
	training_art = TrainingGroundArt.new()
	training_art.position = TRAINING_YARD_POSITION + Vector3(0,0,-2)
	zone_root.add_child(training_art)
	for route in _mosswatch_service_paths():
		map_paths.append(route)
		scenery.path_strip(route)
	_build_training_arena_art()

func _service_route(destination: Vector3) -> Array:
	var hub := Vector3(-48, 0, 44)
	if destination.is_equal_approx(GROWTH_FOCUS_POSITION): return [hub, destination]
	if destination.x <= -52:
		return [hub, Vector3(-69.5, 0, 44), Vector3(-69.5, 0, destination.z), destination]
	if destination.z < 24:
		return [hub, Vector3(-42, 0, 44), Vector3(-42, 0, destination.z), destination]
	return [hub, destination]

func _mosswatch_service_paths() -> Array:
	var routes: Array = []
	for destination in [LODGE_POSITION, ARMOURY_POSITION, NURSERY_POSITION, GROWTH_FOCUS_POSITION, GENETICS_LAB_POSITION, TRAINING_YARD_POSITION]:
		routes.append(_service_route(destination))
	return routes

func _near_mosswatch_service_route(pos: Vector3, clearance: float = 9.0) -> bool:
	if tier != 1 or region != 0 or in_dungeon:
		return false
	for route in _mosswatch_service_paths():
		for index in range(route.size() - 1):
			if pos.distance_to(Geometry3D.get_closest_point_to_segment(pos,route[index],route[index + 1])) < clearance:
				return true
	return false

func _near_route(pos: Vector3) -> bool:
	return _near_mosswatch_service_route(pos) or super._near_route(pos)

func placement_clear(pos: Vector3, ignore: ResourceNode = null) -> bool:
	return not _near_mosswatch_service_route(pos,11.0) and super.placement_clear(pos,ignore)

func _build_training_arena_art() -> void:
	var floor := VisualFactory.add_box(zone_root,"TrainingArenaFloor",Vector3(TRAINING_ARENA_SIZE.x,0.045,TRAINING_ARENA_SIZE.y),TRAINING_ARENA_CENTER+Vector3(0,0.035,0),Color("78704e"))
	floor.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	for side in [-1.0,1.0]:
		for offset in [-7.0,7.0]:
			var post_pos := TRAINING_ARENA_CENTER+Vector3(offset,0.9,side*7.7)
			VisualFactory.add_cylinder(zone_root,"TrainingYardPost",0.16,1.8,post_pos,Color("76563a"))
		var rail_pos := TRAINING_ARENA_CENTER+Vector3(0,0.55,side*7.7)
		VisualFactory.add_box(zone_root,"TrainingYardRail",Vector3(14.2,0.16,0.22),rail_pos,Color("92724a"))
	for side in [-1.0,1.0]:
		for offset in [-5.0,5.0]:
			var post_pos := TRAINING_ARENA_CENTER+Vector3(side*8.7,0.9,offset)
			VisualFactory.add_cylinder(zone_root,"TrainingYardPost",0.16,1.8,post_pos,Color("76563a"))
		var rail_pos := TRAINING_ARENA_CENTER+Vector3(side*8.7,0.55,0)
		VisualFactory.add_box(zone_root,"TrainingYardRail",Vector3(0.22,0.16,10.2),rail_pos,Color("92724a"))
	var title := Label3D.new()
	title.text = "TRAINING GROUNDS"
	title.position = TRAINING_YARD_POSITION+Vector3(0,4.2,0)
	title.font_size = 30
	title.pixel_size = 0.016
	title.outline_size = 6
	title.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	title.modulate = PrimalPalette.AMBER_PALE
	zone_root.add_child(title)

func training_yard_available() -> bool:
	return ready_for_play and not save_blocked and not transitioning and not pending_spawn and not raid_active and not training_session_active and not is_instance_valid(active_mutant) and not in_combat() and not get_tree().paused and tier == 1 and region == 0 and not in_dungeon and is_instance_valid(training_point) and player.global_position.distance_to(training_point.global_position) <= 4.0

func open_training_grounds() -> void:
	if training_session_active:
		if hud.has_method("open_training_session"):
			hud.open_training_session()
		return
	if not training_yard_available():
		player.emit_status("Approach the physical Training Grounds in Mosswatch, outside combat, to start a practice or assessment.")
		return
	if hud.has_method("open_training_grounds"):
		hud.open_training_grounds()

func start_training_session(target_id: String, mode: String, requested_team: Array) -> Dictionary:
	if not training_yard_available():
		return {"ok":false,"reason":"Return to the physical Mosswatch Training Grounds outside combat."}
	if mode not in ["practice","assessment"]:
		return {"ok":false,"reason":"Choose Practice Session or Assessment."}
	var state := fstate as GrowthState
	var choice: Dictionary = {}
	for candidate in TrainingCatalog.available_targets(state,tier):
		if str(candidate.get("id","")) == target_id:
			choice = candidate
			break
	if choice.is_empty():
		return {"ok":false,"reason":"That target has not been reached or discovered yet."}
	var party := state as CompanionPartyState
	if not state.companion_summoned():
		return {"ok":false,"reason":"Summon your current companions before starting a training session."}
	return _begin_training_sandbox(state,choice,mode,requested_team)


func _begin_training_sandbox(source: GrowthState, target: Dictionary, mode: String, team: Array) -> Dictionary:
	var sandbox := GrowthState.new()
	sandbox.restore(_training_source_snapshot(source))
	var team_quote := sandbox.party_quote(team)
	if not team_quote.ok:
		return {"ok":false,"reason":str(team_quote.reason)}
	training_session_active = true
	training_mode = mode
	training_target = target.duplicate(true)
	_saved_training_state = source
	_saved_training_tier = tier
	_saved_training_region = region
	_saved_training_dungeon = in_dungeon
	_saved_training_player_position = player.global_position
	_saved_training_player_health = player.health
	_saved_training_player_speed = player.move_speed
	_saved_mutant_slow_end_msec = Time.get_ticks_msec()+int(mutant_slow_remaining*1000.0)
	_saved_mutant_fracture_end_msec = Time.get_ticks_msec()+int(mutant_fractured_remaining*1000.0)
	_saved_mutant_slow_was_active = mutant_slow_remaining > 0.0
	_saved_mutant_fracture_was_active = mutant_fractured_remaining > 0.0
	_saved_mutant_original_speed = mutant_original_move_speed
	_saved_mutant_slow_factor = mutant_slow_factor
	_saved_training_actor_positions.clear()
	_saved_training_actor_positions.append({"actor":companion,"position":companion.global_position})
	for follower in party_followers:
		if is_instance_valid(follower):
			_saved_training_actor_positions.append({"actor":follower,"position":follower.global_position})
	_saved_training_enemies.clear()
	for enemy in enemies:
		if not is_instance_valid(enemy):
			continue
		_saved_training_enemies.append({"actor":enemy,"physics":enemy.is_physics_processing(),"process":enemy.is_processing()})
		enemy.set_physics_process(false)
		enemy.set_process(false)
	sandbox.active_party = team.duplicate(true)
	sandbox._sync_legacy_mirrors()
	fstate = sandbox
	state = sandbox
	player.state = sandbox
	training_started_at_msec = Time.get_ticks_msec()
	training_metrics = {"player_damage":0.0,"companion_damage":0.0,"player_taken":0.0,"companion_taken":0.0,"healing":0.0,"downs":0,"abilities":0,"aether_used":0.0}
	_last_player_health = player.health
	_last_party_health.clear()
	for actor in _training_party_actors():
		_last_party_health[actor.get_instance_id()] = int(actor.health)
	player.cancel_action()
	if hud.modal.visible:
		hud.modal.hide()
	player.global_position = WorldNavigation.nearest(player,TRAINING_ARENA_CENTER+Vector3(-3,0.15,2))+Vector3(0,0.1,0)
	apply_party_runtime()
	player.health = _saved_training_player_health
	player.move_speed = _saved_training_player_speed
	var info: Dictionary = training_target.get("encounter",{})
	var spawn := TRAINING_ARENA_CENTER+Vector3(4,0,0)
	if str(target.get("kind","")) == "mutant":
		var profile := MutantCatalog.profile(str(target.mutant_id))
		var stage := int(target.get("tier",tier))
		var token := Crypto.new().generate_random_bytes(20).hex_encode()
		var enemy := MutantGuardian.new()
		enemy.configure(self,str(target.mutant_id),stage,token,float(info.get("hp",100))*2.0*float(profile.get("threat",1.0)),float(info.get("damage",6))*float(profile.get("threat",1.0)))
		enemy.position = spawn
		zone_root.add_child(enemy)
		enemies.append(enemy)
		training_enemy = enemy
		active_mutant = enemy
		active_mutant_id = str(target.mutant_id)
		active_mutant_token = token
		active_mutant_reward.clear()
		mutant_last_engagement = 0.0
	else:
		var enemy := FrontierEnemy.new()
		enemy.adventure = self
		enemy.stage = int(target.get("stage",0))
		enemy.boss = bool(info.get("boss",false))
		enemy.enemy_id = "training_"+str(target.id).replace(":","_")
		enemy.display_name = str(target.name)
		enemy.configured_hp = float(info.get("hp",40.0))
		enemy.hit_damage = float(info.get("damage",4.0))
		enemy.position = spawn
		zone_root.add_child(enemy)
		enemies.append(enemy)
		training_enemy = enemy
	_last_target_health = training_enemy.max_health
	_last_companion_damage = 0.0
	player.emit_status("%s / %s. No campaign, reward or save progress is recorded." % ["ASSESSMENT SAMPLE" if mode == "assessment" else "PRACTICE SESSION",str(target.name)])
	if hud.has_method("open_training_session"):
		hud.open_training_session()
	return {"ok":true,"reason":"%s started. This session is isolated from campaign progress and rewards." % ("Assessment sample" if mode == "assessment" else "Practice session")}

func _training_party_actors() -> Array[PartyCompanion]:
	var actors: Array[PartyCompanion] = []
	if is_instance_valid(companion) and companion is PartyCompanion:
		actors.append(companion as PartyCompanion)
	for follower in party_followers:
		if not is_instance_valid(follower) or not follower is PartyCompanion:
			continue
		var party_actor := follower as PartyCompanion
		var selected := training_session_active and str(party_actor.creature_id) in (fstate as GrowthState).active_party
		if party_actor.summoned or selected:
			actors.append(party_actor)
	return actors

func _process(delta: float) -> void:
	super._process(delta)
	if not training_session_active:
		return
	var player_delta := player.health-_last_player_health
	if player_delta < 0:
		training_metrics.player_taken += -player_delta
	elif player_delta > 0:
		training_metrics.healing += player_delta
	_last_player_health = player.health
	for actor in _training_party_actors():
		var actor_id := actor.get_instance_id()
		var current_health := int(actor.health)
		var previous_health := int(_last_party_health.get(actor_id,current_health))
		if current_health < previous_health:
			training_metrics.companion_taken += previous_health-current_health
		elif current_health > previous_health:
			training_metrics.healing += current_health-previous_health
		if actor.downed and previous_health > 0:
			training_metrics.downs += 1
		_last_party_health[actor_id] = current_health
	if is_instance_valid(training_enemy) and not training_enemy.dead:
		_collect_training_target_damage()
	if hud.has_method("refresh_training_session"):
		hud.refresh_training_session(Time.get_ticks_msec()-training_started_at_msec)

func cast_spell(spell_id: String, target: Node3D = null) -> bool:
	var aether_before := float((fstate as MagicState).aether) if training_session_active and fstate is MagicState else 0.0
	var cast := super.cast_spell(spell_id,target)
	if cast and training_session_active and fstate is MagicState:
		training_metrics.aether_used += maxf(0.0,aether_before-float((fstate as MagicState).aether))
	return cast

func record_event(message: String) -> void:
	if training_session_active and "activated" in message:
		training_metrics.abilities += 1
	super.record_event(message)

func show_mutant_warning(enemy: MutantGuardian, position: Vector3, radius: float, text: String) -> void:
	if training_session_active and enemy == training_enemy:
		training_metrics.abilities += 1
	super.show_mutant_warning(enemy,position,radius,text)

func encounter_defeated(enemy: FrontierEnemy) -> void:
	if training_session_active and enemy == training_enemy:
		_commit_training_trial(true,"Clear")
		return
	super.encounter_defeated(enemy)

func mutant_encounter_defeated(enemy: MutantGuardian) -> void:
	if training_session_active and enemy == training_enemy:
		_commit_training_trial(true,"Clear")
		return
	super.mutant_encounter_defeated(enemy)

func mutant_encounter_reset(enemy: MutantGuardian) -> void:
	if training_session_active and enemy == training_enemy:
		_commit_training_trial(false,"Retreated or rescued")
		return
	super.mutant_encounter_reset(enemy)

func respawn_player() -> void:
	if training_session_active:
		_commit_training_trial(false,"Rescued after defeat")
		return
	super.respawn_player()

func finish_training_session(reason: String = "Stopped by player") -> void:
	if training_session_active:
		_commit_training_trial(false,reason)

func save_progress(manual: bool = true) -> bool:
	if training_session_active:
		return true
	return super.save_progress(manual)

func _commit_training_trial(won: bool, result: String) -> void:
	if not training_session_active:
		return
	_collect_training_party_changes()
	_collect_training_target_damage()
	var elapsed := float(Time.get_ticks_msec()-training_started_at_msec)/1000.0
	var report := {
		"mode":training_mode,
		"target":str(training_target.get("name","Unknown")),
		"target_kind":TrainingCatalog.kind_label(str(training_target.get("kind",""))),
		"result":result,
		"won":won,
		"elapsed_seconds":snappedf(elapsed,0.1),
		"explorer_damage_dealt":snappedf(float(training_metrics.player_damage),0.1),
		"companion_damage_dealt":snappedf(float(training_metrics.companion_damage),0.1),
		"explorer_damage_received":snappedf(float(training_metrics.player_taken),0.1),
		"companion_damage_received":snappedf(float(training_metrics.companion_taken),0.1),
		"healing":snappedf(float(training_metrics.healing),0.1),
		"downs":int(training_metrics.downs),
		"abilities_used":int(training_metrics.abilities),
		"ammunition_used":_session_resource_use("ammunition"),
		"aether_used":snappedf(float(training_metrics.aether_used),0.1)
	}
	training_reports.push_front(report)
	while training_reports.size() > 12:
		training_reports.pop_back()
	var old_enemy := training_enemy
	training_session_active = false
	training_enemy = null
	if is_instance_valid(old_enemy):
		if enemies.has(old_enemy):
			enemies.erase(old_enemy)
		old_enemy.queue_free()
	if is_instance_valid(active_mutant) and active_mutant == old_enemy:
		active_mutant = null
	active_mutant_id = ""
	active_mutant_token = ""
	active_mutant_reward.clear()
	mutant_last_engagement = 0.0
	mutant_fractured_remaining = maxf(0.0,float(_saved_mutant_fracture_end_msec-Time.get_ticks_msec())/1000.0) if _saved_mutant_fracture_was_active else 0.0
	mutant_slow_remaining = maxf(0.0,float(_saved_mutant_slow_end_msec-Time.get_ticks_msec())/1000.0) if _saved_mutant_slow_was_active else 0.0
	mutant_original_move_speed = _saved_mutant_original_speed
	mutant_slow_factor = _saved_mutant_slow_factor if mutant_slow_remaining > 0.0 else 1.0
	if _saved_mutant_slow_was_active and mutant_slow_remaining > 0.0:
		player.move_speed = _saved_mutant_original_speed*mutant_slow_factor
	elif _saved_mutant_slow_was_active:
		player.move_speed = _saved_mutant_original_speed
	else:
		player.move_speed = _saved_training_player_speed
	for visual in get_tree().get_nodes_in_group("mutant_hazard_visual"):
		if is_instance_valid(visual):
			visual.queue_free()
	player.cancel_action()
	fstate = _saved_training_state
	state = _saved_training_state
	player.state = _saved_training_state
	tier = _saved_training_tier
	region = _saved_training_region
	in_dungeon = _saved_training_dungeon
	player.move_speed = _saved_training_player_speed
	player.health = _saved_training_player_health
	player.global_position = WorldNavigation.nearest(player,_saved_training_player_position)+Vector3(0,0.1,0)
	apply_party_runtime()
	for saved in _saved_training_actor_positions:
		var actor: Node3D = saved.actor
		if is_instance_valid(actor):
			actor.global_position = WorldNavigation.nearest(actor,saved.position)+Vector3(0,0.1,0)
	for saved in _saved_training_enemies:
		var enemy: Node = saved.actor
		if is_instance_valid(enemy):
			enemy.set_physics_process(bool(saved.physics))
			enemy.set_process(bool(saved.process))
	_saved_training_enemies.clear()
	player.sync_equipment()
	if hud.has_method("show_training_report"):
		hud.show_training_report(report,training_target.duplicate(true),training_mode)
	player.emit_status("%s sample complete. No campaign reward, progress or save data changed." % ("Assessment" if training_mode == "assessment" else "Practice"))

func _collect_training_target_damage() -> void:
	if not is_instance_valid(training_enemy):
		return
	var current_health := maxf(0.0,training_enemy.health)
	var lost := maxf(0.0,_last_target_health-current_health)
	if lost <= 0:
		return
	var total_companion_damage := float(training_enemy.damage_from_companion)
	var companion_delta := maxf(0.0,total_companion_damage-_last_companion_damage)
	var companion_damage := minf(lost,companion_delta)
	training_metrics.companion_damage += companion_damage
	training_metrics.player_damage += lost-companion_damage
	_last_companion_damage = total_companion_damage
	_last_target_health = current_health

func _collect_training_party_changes() -> void:
	var player_delta := player.health-_last_player_health
	if player_delta < 0:
		training_metrics.player_taken += -player_delta
	elif player_delta > 0:
		training_metrics.healing += player_delta
	_last_player_health = player.health
	for actor in _training_party_actors():
		var actor_id := actor.get_instance_id()
		var current_health := int(actor.health)
		var previous_health := int(_last_party_health.get(actor_id,current_health))
		if current_health < previous_health:
			training_metrics.companion_taken += previous_health-current_health
		elif current_health > previous_health:
			training_metrics.healing += current_health-previous_health
		if actor.downed and previous_health > 0:
			training_metrics.downs += 1
		_last_party_health[actor_id] = current_health

func _session_resource_use(key: String) -> int:
	if not training_session_active or _saved_training_state == null:
		return 0
	var original := _training_source_snapshot(_saved_training_state)
	var sandbox := _training_source_snapshot(fstate as GrowthState)
	var before: Variant = original.get(key)
	var after: Variant = sandbox.get(key)
	if before is Dictionary and after is Dictionary:
		var total := 0
		var ids: Array = before.keys()
		for id in after.keys():
			if id not in ids:
				ids.append(id)
		for id in ids:
			total += maxi(0,int(before.get(id,0))-int(after.get(id,0)))
		return total
	return 0

func _training_source_snapshot(source: GrowthState) -> Dictionary:
	# M22 snapshotting settles stamina and advances the monotonic clock. Preserve
	# those live fields so opening a disposable M27 trial cannot mutate M26 state.
	var previous_stamina: Dictionary = source.stamina.duplicate(true)
	var previous_clock := float(source.mission_lodge.last_clock_ms)
	var data := source.snapshot()
	source.stamina = previous_stamina
	source.mission_lodge.last_clock_ms = previous_clock
	return data

func training_duration_text() -> String:
	if not training_session_active:
		return ""
	var elapsed := float(Time.get_ticks_msec()-training_started_at_msec)/1000.0
	return "%02d:%02d" % [int(elapsed/60.0),int(elapsed)%60]

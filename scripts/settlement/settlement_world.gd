extends "res://scripts/riding/riding_world.gd"
## M11 adds a plot village and random kill rewards; prior scenes remain unchanged.
var village_refresh_queued := false
var companion_selected := false

func _ready() -> void:
	process_mode=Node.PROCESS_MODE_PAUSABLE
	name = "PrimalboundSettlement"
	fstate = SettlementState.new()
	frontier_store = SettlementSave.new()
	state = fstate
	var args := OS.get_cmdline_user_args()
	testing = (
		args.has("--settlement-test") or args.has("--settlement-reload") or args.has("--settlement-capture") or args.has("--homestead-test") or args.has("--homestead-reload") or args.has("--homestead-capture") or args.has("--wasd-test") or args.has("--riding-test") or args.has("--riding-reload") or args.has("--riding-capture") or args.has("--squad-test") or args.has("--squad-reload") or args.has("--squad-capture") or args.has("--gear-test") or args.has("--gear-reload") or args.has("--gear-capture") or
		args.has("--expedition-test") or args.has("--expedition-reload") or args.has("--expedition-capture") or args.has("--expedition-travel-test")
		or args.has("--frontier-reload")
		or args.has("--frontier-capture")
		or args.has("--sanctuary-test")
		or args.has("--sanctuary-reload")
		or args.has("--sanctuary-capture")
	)
	_create_environment()
	_build_zone()
	_create_actors()
	_add_companion_pick_area()
	player.state = fstate
	player.move_speed = 8.0
	player.acceleration = 24.0
	player.chase_distance = 85
	companion.teleport_distance = 38
	apply_active_companion()
	_reset_actor_positions()
	_create_camera()
	camera_controller.max_zoom = 38
	camera_controller.min_zoom = 7
	camera_controller.set_zoom(26)
	hud = SettlementHUD.new()
	add_child(hud)
	hud.setup(self)
	audio = FeedbackAudio.new()
	audio.world = self
	add_child(audio)
	feedback = InteractionFeedback.new()
	feedback.world = self
	add_child(feedback)
	player.status_changed.connect(_on_status_audio)
	fstate.changed.connect(_on_progress_changed)
	(fstate as GearState).equipment_changed.connect(_on_equipment_changed)
	get_tree().auto_accept_quit = false
	if not await _await_navigation():
		return
	ready_for_play = true
	if not testing:
		load_progress(false)


func snapshot() -> Dictionary:
	var p := player.global_position
	return {"version":SettlementSave.SETTLEMENT_VERSION,"tier":tier,"region":region,"dungeon":in_dungeon,"state":fstate.snapshot(),"position":[p.x,p.y,p.z],"health":maxf(1,player.health)}

func save_progress(manual: bool = true) -> bool:
	if transitioning or not ready_for_play or pending_spawn or in_combat():
		if manual: player.emit_status("Leave combat before saving. Your last checkpoint is safe.")
		return false
	if testing: return true
	if save_blocked:
		if manual: player.emit_status("Unreadable M11 save protected. New expedition requires confirmation.")
		return false
	var ok := frontier_store.write_save(snapshot(),SettlementSave.SETTLEMENT_PATH)
	hud.save_status = "M11 saved locally / " + Time.get_time_string_from_system() if ok else "SAVE FAILED / Previous save retained"
	if manual or not ok: player.emit_status(hud.save_status if ok else frontier_store.last_error)
	return ok

func load_progress(manual: bool = true) -> bool:
	if transitioning or pending_spawn or in_combat(): return false
	var data := frontier_store.load_save(SettlementSave.SETTLEMENT_PATH)
	if data.is_empty():
		save_blocked = FileAccess.file_exists(SettlementSave.SETTLEMENT_PATH) or FileAccess.file_exists(SettlementSave.SETTLEMENT_PATH+".bak")
		if manual or save_blocked: player.emit_status(frontier_store.last_error)
		if save_blocked: hud.save_status = "Unreadable M11 save / autosave blocked"
		return false
	save_blocked = false
	return apply_snapshot(data)

func apply_snapshot(data: Dictionary) -> bool:
	if not SettlementSave.valid(data) or transitioning or pending_spawn or in_combat(): return false
	transitioning = true
	call_deferred("_restore_progress",data.duplicate(true))
	return true

func _restore_progress(data: Dictionary) -> void:
	_end_ride(player.global_position)
	command_queued=false
	(companion as SquadCompanion).cancel_skill(false)
	fstate.restore(data.state)
	tier = int(data.tier)
	await _switch_zone(int(data.region),false,false)
	if transitioning: return
	if not data.dungeon:
		var p := Vector3(float(data.position[0]),float(data.position[1]),float(data.position[2]))
		player.global_position = WorldNavigation.nearest(player,p)+Vector3(0,0.1,0)
		companion.global_position = WorldNavigation.nearest(player,player.global_position+Vector3(2,0,1))+Vector3(0,0.2,0)
	player.health = float(data.health)
	apply_active_companion()
	player.sync_equipment()
	camera_controller.setup(player)
	hud.save_status = "M11 backup recovered" if frontier_store.recovered_backup else "M11 checkpoint loaded"
	player.emit_status(hud.save_status+" / tier, biome, progress and companions restored.")


func import_m10() -> bool:
	if testing or not can_change_gear(): return false
	return _import_m10_checkpoint(HomesteadSave.HOMESTEAD_PATH,SettlementSave.SETTLEMENT_PATH)

func _import_m10_checkpoint(source_path: String, target_path: String) -> bool:
	if not can_change_gear() or source_path==target_path or target_path==HomesteadSave.HOMESTEAD_PATH: return false
	var old:=HomesteadSave.new().load_save(source_path)
	var data:=SettlementSave.migrate_m10(old)
	if data.is_empty():
		player.emit_status("No valid M10 checkpoint found. Nothing was changed.")
		return false
	if not frontier_store.write_save(data,target_path):
		player.emit_status(frontier_store.last_error)
		return false
	save_blocked=false
	return apply_snapshot(data)

func new_expedition() -> void:
	if not can_change_gear(): return
	save_blocked=false
	fstate.restore(SettlementState.new().snapshot())
	tier=1
	hud.pause_panel.hide();hud.gear_panel.hide()
	player.health=100
	await _switch_zone(0,false)
	apply_active_companion();player.sync_equipment()
	save_progress(true)


func import_m8() -> bool:
	return false

func _point(kind: String, title: String, pos: Vector3, index: int=0) -> FrontierPoint:
	var point:=HomesteadPoint.new()
	point.kind=kind;point.display_name=title;point.position=pos;point.index=index;point.adventure=self
	zone_root.add_child(point);points.append(point)
	return point

func _build_town() -> void:
	super._build_town()
	if tier==1 and region==0 and not in_dungeon:
		_point("village","Village Board / Build & Recruit [B]",HomesteadCatalog.BOARD)
		SettlementArt.build(self)

func _near_route(pos: Vector3) -> bool:
	if tier==1 and region==0 and Rect2(-79,63,65,25).has_point(Vector2(pos.x,pos.z)): return true
	return super._near_route(pos)

func village_near() -> bool:
	return tier==1 and region==0 and not in_dungeon and is_instance_valid(player) and player.global_position.distance_to(HomesteadCatalog.BOARD)<=4.5

func village_action(action: String, value: String="", plot: int=-1) -> bool:
	if not can_change_gear() or village_refresh_queued:
		player.emit_status("Dismount and finish combat before managing your village.")
		return false
	var s:=fstate as SettlementState
	if action=="loot":
		var n:=s.collect_loot()
		player.emit_status("Collected %d waiting loot units. Full packs keep their remaining rewards." % n)
		save_progress(false)
		return true
	if not village_near():
		player.emit_status("Approach the Village Board south of Mosswatch (Tier 1). B shows travel directions.")
		return false
	var ok:=false
	match action:
		"build": ok=s.build(plot,value)
		"demolish": ok=s.demolish(plot)
		"remove_plot": ok=s.remove_plot(plot)
		"restore_plot": ok=s.restore_plot(plot)
		"upgrade": ok=s.upgrade_building(plot)
		"recruit": ok=s.recruit(value)
		"assign":
			var parts:=value.split(":")
			if parts.size()==2: ok=s.assign_job(parts[0],parts[1])
		"deposit","withdraw": ok=s.transfer_stock(value,plot,action=="deposit")
		_: return false
	player.emit_status(s.last_result)
	if ok and action in ["build","demolish","remove_plot","restore_plot","upgrade","recruit"]:
		village_refresh_queued=true
		player.cancel_action();hud.modal.hide()
		transitioning=true
		call_deferred("_refresh_village")
	elif ok:
		save_progress(false)
	return ok

func _refresh_village() -> void:
	# Rebuild collisions AND navigation from the same placed buildings.
	if not village_refresh_queued or not village_near():
		village_refresh_queued=false
		return
	await _switch_zone(0,false,false)
	if transitioning: village_refresh_queued=false;return
	player.global_position=WorldNavigation.nearest(player,HomesteadCatalog.BOARD+Vector3(0,0,-2))+Vector3(0,0.1,0)
	companion.global_position=WorldNavigation.nearest(player,player.global_position+Vector3(2,0,0))+Vector3(0,0.1,0)
	camera_controller.setup(player)
	village_refresh_queued=false
	save_progress(false)
	hud.open_village()

func encounter_defeated(enemy: FrontierEnemy) -> void:
	if not is_instance_valid(enemy) or not enemy.dead or not enemies.has(enemy) or enemy.has_meta("homestead_rewarded"): return
	var eligible: bool=tier<=(fstate as SettlementState).earned_tier()
	if enemy.dungeon_room<0:
		var info:=ExpeditionCatalog.encounter(enemy.stage)
		eligible=eligible and not info.is_empty() and enemy.stage<=fstate.frontier and int(info.tier)==tier and int(info.biome)==region
	else: eligible=eligible and in_dungeon and enemy.dungeon_room in [0,1,2]
	if not eligible: return
	enemy.set_meta("homestead_rewarded",true)
	super.encounter_defeated(enemy)
	var drop: Dictionary=(fstate as SettlementState).award_random_loot(tier,region,enemy.boss,enemy.dungeon_room>=0)
	if not drop.is_empty(): record_event("LOOT / "+HomesteadCatalog.describe(drop)+" / [L] details")
	save_progress(false)

func _physics_process(delta: float) -> void:
	super._physics_process(delta)
	if ready_for_play and not transitioning and not village_refresh_queued and not get_tree().paused:
		(fstate as SettlementState).tick_village(delta)

func direction_hint() -> String:
	var hint:=super.direction_hint()
	if tier==1 and region==0 and not in_dungeon: hint+="\n[B] Village / south of town / [L] Loot"
	return hint

func _add_companion_pick_area() -> void:
	var area := Area3D.new()
	area.name = "CompanionSelection"
	area.collision_layer = 8
	area.collision_mask = 0
	var shape := CollisionShape3D.new()
	var capsule := CapsuleShape3D.new()
	capsule.radius = 0.75
	capsule.height = 2.4
	shape.shape = capsule
	shape.position.y = 1.2
	area.add_child(shape)
	companion.add_child(area)

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT and event.pressed:
		if transitioning or not ready_for_play or hud.modal.visible or hud.atlas_panel.visible or hud.gear_panel.visible or get_tree().paused: return
		var camera := camera_controller.get_camera()
		var origin := camera.project_ray_origin(event.position)
		var query := PhysicsRayQueryParameters3D.create(origin, origin + camera.project_ray_normal(event.position) * 500, 11)
		query.collide_with_areas = true
		var hit := get_world_3d().direct_space_state.intersect_ray(query)
		if not hit.is_empty() and hit.collider is Area3D and hit.collider.name == "CompanionSelection":
			companion_selected = true
			hud.refresh()
			get_viewport().set_input_as_handled()
			return
		companion_selected = false
		hud.refresh()
	super._unhandled_input(event)

func storage_action(destination: String, item: String, amount: Variant, deposit: bool, all_items: bool = false) -> bool:
	if not can_change_gear() or village_refresh_queued: return false
	if (destination == "village" and not village_near()) or (destination == "bank" and not service_near("bank")):
		player.emit_status("Approach the village board or town storage before transferring materials.")
		return false
	var s := fstate as SettlementState
	var ok := s.transfer_materials(destination, item, amount, deposit, all_items)
	player.emit_status(s.last_result)
	if ok: save_progress(false)
	return ok

func _switch_zone(index: int, dungeon: bool, persist: bool = true) -> void:
	companion_selected = false
	await super._switch_zone(index, dungeon, persist)

func select_companion(id: String) -> String:
	companion_selected = false
	return super.select_companion(id)

func claim_companion(id: String) -> String:
	companion_selected = false
	return super.claim_companion(id)

extends "res://scripts/settlement/settlement_world.gd"
## M12: every expedition map has its own independent homestead and local workforce.

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_PAUSABLE
	name = "PrimalboundFrontierHomesteads"
	fstate = FrontierHomesteadState.new()
	frontier_store = FrontierHomesteadSave.new()
	state = fstate
	var args := OS.get_cmdline_user_args()
	testing = (
		args.has("--frontier-home-test") or args.has("--frontier-home-reload") or args.has("--frontier-home-capture") or
		args.has("--settlement-test") or args.has("--settlement-reload") or args.has("--settlement-capture") or
		args.has("--homestead-test") or args.has("--homestead-reload") or args.has("--homestead-capture") or
		args.has("--wasd-test") or args.has("--riding-test") or args.has("--riding-reload") or args.has("--riding-capture") or
		args.has("--squad-test") or args.has("--squad-reload") or args.has("--squad-capture") or
		args.has("--gear-test") or args.has("--gear-reload") or args.has("--gear-capture") or
		args.has("--expedition-test") or args.has("--expedition-reload") or args.has("--expedition-capture") or args.has("--expedition-travel-test") or
		args.has("--frontier-reload") or args.has("--frontier-capture") or
		args.has("--sanctuary-test") or args.has("--sanctuary-reload") or args.has("--sanctuary-capture")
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
	hud = FrontierHomesteadHUD.new()
	add_child(hud)
	hud.setup(self)
	audio = FeedbackAudio.new(); audio.world = self; add_child(audio)
	feedback = InteractionFeedback.new(); feedback.world = self; add_child(feedback)
	player.status_changed.connect(_on_status_audio)
	fstate.changed.connect(_on_progress_changed)
	(fstate as GearState).equipment_changed.connect(_on_equipment_changed)
	get_tree().auto_accept_quit = false
	if not await _await_navigation(): return
	ready_for_play = true
	if not testing: load_progress(false)

func snapshot() -> Dictionary:
	var p := player.global_position
	return {
		"version":FrontierHomesteadSave.FRONTIER_HOME_VERSION,
		"tier":tier,
		"region":region,
		"dungeon":in_dungeon,
		"state":fstate.snapshot(),
		"position":[p.x,p.y,p.z],
		"health":maxf(1,player.health)
	}

func save_progress(manual: bool = true) -> bool:
	if transitioning or not ready_for_play or pending_spawn or in_combat():
		if manual: player.emit_status("Leave combat before saving. Your last checkpoint is safe.")
		return false
	if testing: return true
	if save_blocked:
		if manual: player.emit_status("Unreadable M12 save protected. New expedition requires confirmation.")
		return false
	var ok := frontier_store.write_save(snapshot(), FrontierHomesteadSave.FRONTIER_HOME_PATH)
	hud.save_status = "M12 saved locally / " + Time.get_time_string_from_system() if ok else "SAVE FAILED / Previous save retained"
	if manual or not ok: player.emit_status(hud.save_status if ok else frontier_store.last_error)
	return ok

func load_progress(manual: bool = true) -> bool:
	if transitioning or pending_spawn or in_combat(): return false
	var data := frontier_store.load_save(FrontierHomesteadSave.FRONTIER_HOME_PATH)
	if data.is_empty():
		save_blocked = FileAccess.file_exists(FrontierHomesteadSave.FRONTIER_HOME_PATH) or FileAccess.file_exists(FrontierHomesteadSave.FRONTIER_HOME_PATH + ".bak")
		if manual or save_blocked: player.emit_status(frontier_store.last_error)
		if save_blocked: hud.save_status = "Unreadable M12 save / autosave blocked"
		return false
	save_blocked = false
	return apply_snapshot(data)

func apply_snapshot(data: Dictionary) -> bool:
	if not FrontierHomesteadSave.valid(data) or transitioning or pending_spawn or in_combat(): return false
	transitioning = true
	call_deferred("_restore_progress", data.duplicate(true))
	return true

func _restore_progress(data: Dictionary) -> void:
	_end_ride(player.global_position)
	command_queued = false
	(companion as SquadCompanion).cancel_skill(false)
	fstate.restore(data.state)
	tier = int(data.tier)
	await _switch_zone(int(data.region), false, false)
	if transitioning: return
	if not data.dungeon:
		var p := Vector3(float(data.position[0]), float(data.position[1]), float(data.position[2]))
		player.global_position = WorldNavigation.nearest(player, p) + Vector3(0,0.1,0)
		companion.global_position = WorldNavigation.nearest(player, player.global_position + Vector3(2,0,1)) + Vector3(0,0.2,0)
	player.health = float(data.health)
	apply_active_companion(); player.sync_equipment(); camera_controller.setup(player)
	hud.save_status = "M12 backup recovered" if frontier_store.recovered_backup else "M12 checkpoint loaded"
	player.emit_status(hud.save_status + " / map-local homesteads, workers and expedition progress restored.")

func import_m11() -> bool:
	if testing or not can_change_gear(): return false
	return _import_m11_checkpoint(SettlementSave.SETTLEMENT_PATH, FrontierHomesteadSave.FRONTIER_HOME_PATH)

func _import_m11_checkpoint(source_path: String, target_path: String) -> bool:
	if not can_change_gear() or source_path == target_path or target_path == SettlementSave.SETTLEMENT_PATH: return false
	var old := SettlementSave.new().load_save(source_path)
	var data := FrontierHomesteadSave.migrate_m11(old)
	if data.is_empty():
		player.emit_status("No valid M11 checkpoint found. Nothing was changed.")
		return false
	if not frontier_store.write_save(data, target_path):
		player.emit_status(frontier_store.last_error)
		return false
	save_blocked = false
	return apply_snapshot(data)

func import_m10() -> bool:
	return false

func new_expedition() -> void:
	if not can_change_gear(): return
	save_blocked = false
	fstate.restore(FrontierHomesteadState.new().snapshot())
	tier = 1
	hud.pause_panel.hide(); hud.gear_panel.hide()
	player.health = 100
	await _switch_zone(0, false)
	apply_active_companion(); player.sync_equipment()
	save_progress(true)

func _switch_zone(index: int, dungeon: bool, persist: bool = true) -> void:
	companion_selected = false
	if not dungeon:
		(fstate as FrontierHomesteadState).activate_map(tier, index)
	await super._switch_zone(index, dungeon, persist)

func _build_town() -> void:
	super._build_town()
	if in_dungeon: return
	if not (tier == 1 and region == 0):
		_point("village", "%s Homestead Board / Build & Recruit [B]" % ExpeditionCatalog.TOWNS[region], HomesteadCatalog.BOARD)
		SettlementArt.build(self)
	# Rename the shared prototype art and dress each map with extra local gathering nodes.
	for label in zone_root.find_children("*", "Label3D", true, false):
		if label.text == "MOSSWATCH HOMESTEAD": label.text = "%s HOMESTEAD" % ExpeditionCatalog.TOWNS[region].to_upper()
	_add_frontier_resources()

func _add_frontier_resources() -> void:
	var count := FrontierHomesteadCatalog.extra_resource_count(tier)
	for i in range(count):
		var item := FrontierHomesteadCatalog.extra_resource_item(tier, region, i)
		var x := -10.0 + float(i % 3) * 7.0
		var z := 68.0 + float(i / 3) * 8.0
		_resource(
			"homestead_%d_%d_%d" % [tier, region, i],
			item,
			FrontierHomesteadCatalog.resource_skill(item),
			FrontierHomesteadCatalog.resource_name(item),
			Vector3(x, 0, z)
		)

func _near_route(pos: Vector3) -> bool:
	if not in_dungeon and Rect2(-84, 62, 84, 28).has_point(Vector2(pos.x, pos.z)): return true
	return super._near_route(pos)

func village_near() -> bool:
	return not in_dungeon and is_instance_valid(player) and player.global_position.distance_to(HomesteadCatalog.BOARD) <= 4.5

func village_action(action: String, value: String = "", plot: int = -1) -> bool:
	if action != "loot" and not village_near():
		player.emit_status("Approach the local Homestead Board in %s. B shows directions." % ExpeditionCatalog.TOWNS[region])
		return false
	return super.village_action(action, value, plot)

func _refresh_village() -> void:
	if not village_refresh_queued or not village_near():
		village_refresh_queued = false
		return
	var current_region := region
	await _switch_zone(current_region, false, false)
	if transitioning:
		village_refresh_queued = false
		return
	player.global_position = WorldNavigation.nearest(player, HomesteadCatalog.BOARD + Vector3(0,0,-2)) + Vector3(0,0.1,0)
	companion.global_position = WorldNavigation.nearest(player, player.global_position + Vector3(2,0,0)) + Vector3(0,0.1,0)
	camera_controller.setup(player)
	village_refresh_queued = false
	save_progress(false)
	hud.open_village()

func direction_hint() -> String:
	var hint := super.direction_hint()
	if not in_dungeon:
		hint += "\n[B] %s homestead / local plots & workers / %s" % [ExpeditionCatalog.TOWNS[region], FrontierHomesteadCatalog.production_note(ExpeditionCatalog.map_id(tier, region))]
	return hint

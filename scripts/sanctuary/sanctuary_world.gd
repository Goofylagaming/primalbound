extends "res://scripts/frontier/frontier_world.gd"
## M5 world layer. M4 remains intact on its own branch and in its own save file.

func _ready() -> void:
	name = "PrimalboundSanctuary"
	fstate = SanctuaryState.new()
	frontier_store = SanctuarySave.new()
	state = fstate
	var args := OS.get_cmdline_user_args()
	testing = (
		args.has("--frontier-test")
		or args.has("--frontier-reload")
		or args.has("--frontier-capture")
		or args.has("--sanctuary-test")
		or args.has("--sanctuary-reload")
		or args.has("--sanctuary-capture")
	)
	_create_environment()
	_build_zone()
	_create_actors()
	player.state = fstate
	player.move_speed = 8.0
	player.acceleration = 24.0
	player.chase_distance = 85
	companion.teleport_distance = 38
	apply_active_companion()
	_reset_actor_positions()
	_create_camera()
	camera_controller.max_zoom = 28
	camera_controller.min_zoom = 7
	camera_controller.set_zoom(19)
	hud = SanctuaryHUD.new()
	add_child(hud)
	hud.setup(self)
	audio = FeedbackAudio.new()
	audio.world = self
	add_child(audio)
	feedback = InteractionFeedback.new()
	feedback.world = self
	add_child(feedback)
	player.status_changed.connect(_on_status_audio)
	fstate.changed.connect(func(): dirty = true)
	get_tree().auto_accept_quit = false
	if not await _await_navigation():
		return
	ready_for_play = true
	if not testing:
		load_progress(false)

func _create_actors() -> void:
	player = RosterPlayerController.new()
	player.state = state
	player.adventure = self
	player.position = CampaignCatalog.TOWN_SPAWN
	add_child(player)
	companion = RosterCompanionController.new()
	companion.position = CampaignCatalog.TOWN_SPAWN + Vector3(2, 0.1, 1)
	add_child(companion)
	companion.setup(player)

func _point(kind: String, title: String, pos: Vector3, index: int = 0) -> FrontierPoint:
	var point := SanctuaryPoint.new()
	point.kind = kind
	point.display_name = title
	point.position = pos
	point.index = index
	point.adventure = self
	zone_root.add_child(point)
	points.append(point)
	return point

func _build_town() -> void:
	super._build_town()
	if region != 0:
		return
	var sanctuary_position := Vector3(-66, 0, 52)
	_point("sanctuary", "Sanctuary Lodge / Companion Roster", sanctuary_position)
	scenery.box(
		scenery,
		sanctuary_position + Vector3(0, 0.02, 0),
		Vector3(9, 0.04, 7),
		Color("59664b")
	)
	for x in [-4.0, 4.0]:
		for z in [-3.0, 3.0]:
			scenery.post(scenery, sanctuary_position + Vector3(x, 0.75, z), 0.08, 1.5, Color("76573d"))
	_label3("THE SANCTUARY", sanctuary_position + Vector3(0, 4.2, -2.8), Color("f0d99f"), 32)

func apply_active_companion() -> void:
	if not is_instance_valid(companion) or not companion is RosterCompanionController:
		return
	(companion as RosterCompanionController).configure_profile((fstate as SanctuaryState).active_profile())

func claim_companion(id: String) -> String:
	var result := "Approach the Mosswatch Sanctuary outside combat."
	if service_near("sanctuary"):
		result = (fstate as SanctuaryState).claim_companion(id)
		if (fstate as SanctuaryState).unlocked_companions.has(id):
			apply_active_companion()
	player.emit_status(result)
	save_progress(false)
	return result

func select_companion(id: String) -> String:
	var result := "Approach the Mosswatch Sanctuary outside combat."
	if service_near("sanctuary"):
		result = (fstate as SanctuaryState).select_companion(id)
		apply_active_companion()
	player.emit_status(result)
	save_progress(false)
	return result

func direction_hint() -> String:
	var hint := super.direction_hint()
	var sanctuary_hint := (fstate as SanctuaryState).next_sanctuary_hint()
	if not sanctuary_hint.is_empty():
		hint += "\n" + sanctuary_hint
	return hint

func claim_dungeon_cache() -> bool:
	if not in_dungeon or dungeon_wins.size() != 3 or cache_claimed or not service_near("cache"):
		player.emit_status("Defeat both sentries and the guardian, then approach the reliquary. One claim per run.")
		return false
	cache_claimed = true
	var first := fstate.clear_dungeon(region)
	var companion_name: String = str((fstate as SanctuaryState).active_profile().get("name", "Ember"))
	hud.show_dialogue(
		"Dungeon complete! "
		+ (
			"First-clear seal, 150 coins and 50 %s XP earned." % companion_name
			if first
			else "Replay reward: 20 coins."
		)
		+ "\n\nReturn through the entrance or use the world atlas outside combat."
	)
	save_progress(false)
	return true

func respawn_player() -> void:
	player.cancel_action()
	player.health = 100
	var companion_name: String = str((fstate as SanctuaryState).active_profile().get("name", "Ember"))
	player.emit_status("%s rescued you. Returning to town; inventory retained." % companion_name)
	transitioning = true
	call_deferred("_switch_zone", region, false)

func snapshot() -> Dictionary:
	var position := player.global_position
	return {
		"version": SanctuarySave.SAVE_VERSION,
		"state": fstate.snapshot(),
		"region": region,
		"dungeon": in_dungeon,
		"position": [position.x, position.y, position.z],
		"health": maxf(1, player.health)
	}

func save_progress(manual: bool = true) -> bool:
	if testing:
		return true
	if transitioning or not ready_for_play:
		return false
	if save_blocked:
		if manual:
			player.emit_status("Unreadable M5 save protected. Confirm New expedition before overwriting it.")
		return false
	var ok: bool = frontier_store.write_save(snapshot())
	if is_instance_valid(hud):
		hud.save_status = (
			"Saved locally / " + Time.get_time_string_from_system()
			if ok
			else "SAVE FAILED / previous save retained"
		)
	if manual or not ok:
		player.emit_status("M5 progress saved locally." if ok else frontier_store.last_error)
	return ok

func load_progress(manual: bool = true) -> bool:
	if transitioning or in_combat():
		if manual:
			player.emit_status("Leave combat before loading progress.")
		return false
	var data := frontier_store.load_save()
	if data.is_empty():
		save_blocked = (
			FileAccess.file_exists(SanctuarySave.SAVE_PATH)
			or FileAccess.file_exists(SanctuarySave.SAVE_PATH + ".bak")
		)
		if manual or save_blocked:
			player.emit_status(frontier_store.last_error)
		if save_blocked:
			hud.save_status = "Unreadable save / autosave blocked"
		return false
	save_blocked = false
	apply_snapshot(data)
	return true

func apply_snapshot(data: Dictionary) -> bool:
	if not SanctuarySave.valid(data) or transitioning:
		return false
	transitioning = true
	call_deferred("_restore_progress", data)
	return true

func _restore_progress(data: Dictionary) -> void:
	fstate.restore(data.state)
	await _switch_zone(int(data.region), false, false)
	if not data.dungeon:
		var position := Vector3(float(data.position[0]), float(data.position[1]), float(data.position[2]))
		player.global_position = WorldNavigation.nearest(player, position) + Vector3(0, 0.1, 0)
		companion.global_position = WorldNavigation.nearest(
			player,
			player.global_position + Vector3(2, 0, 1)
		) + Vector3(0, 0.2, 0)
	player.health = float(data.health)
	apply_active_companion()
	camera_controller.setup(player)
	hud.save_status = "Recovered M5 backup" if frontier_store.recovered_backup else "M5 save loaded"
	player.emit_status(
		hud.save_status
		+ ". Unfinished encounters reset; companion roster, XP and completed rewards retained."
	)

func new_expedition() -> void:
	if transitioning:
		return
	save_blocked = false
	fstate.restore(SanctuaryState.new().snapshot())
	hud.pause_panel.hide()
	transitioning = true
	await _switch_zone(0, false)
	player.health = 100
	apply_active_companion()
	save_progress(true)

extends Node
var world: Node
var checks := 0
var failures: Array[String] = []
const HOME := Vector3(-49, 0, 46)

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	var timer := Timer.new()
	timer.wait_time = 60
	timer.one_shot = true
	timer.timeout.connect(func(): push_error("FAIL: WASD watchdog"); get_tree().quit(1))
	add_child(timer)
	timer.start()
	call_deferred("run")

func check(ok: bool, message: String) -> void:
	checks += 1
	if ok: print("  PASS: " + message)
	else: failures.append(message); push_error("FAIL: " + message)

func frames(count: int) -> void:
	for _i in range(count): await get_tree().physics_frame

func key(code: int, pressed: bool = true, echo: bool = false, ctrl: bool = false) -> void:
	var event := InputEventKey.new()
	event.physical_keycode = code
	event.keycode = code
	event.pressed = pressed
	event.echo = echo
	event.ctrl_pressed = ctrl
	get_tree().root.push_input(event, true)

func tap(code: int) -> void:
	key(code)
	key(code, false)

func release_keys() -> void:
	for code in TravelInput.KEYS: key(code, false)

func flat_distance(a: Vector3, b: Vector3) -> float:
	return Vector2(a.x - b.x, a.z - b.z).length()

func place(position: Vector3 = HOME, yaw: float = 0.0) -> void:
	release_keys()
	world._end_ride(world.player.global_position)
	world.close_companion_menu()
	world.hud.modal.hide(); world.hud.gear_panel.hide(); world.hud.atlas_panel.hide(); world.hud.pause_panel.hide()
	world.player.cancel_action()
	world.player.global_position = WorldNavigation.nearest(world.player, position) + Vector3(0, 0.1, 0)
	world.player.velocity = Vector3.ZERO
	world.companion.global_position = world.player.global_position + Vector3(1.7, 0, 0)
	world.companion.velocity = Vector3.ZERO
	world.camera_controller._yaw = yaw
	world.camera_controller.setup(world.player)
	await frames(8)

func mount() -> void:
	tap(KEY_F); await frames(5)
	if not world.fstate.saddled_companions.has(world.fstate.active_companion):
		world.request_mount_action("attach"); await frames(4)
	world.request_mount_action("ride"); await frames(6)
	check(world.is_riding(), "F menu and saddle still mount the explorer")

func mouse_ground(position: Vector3) -> void:
	var screen: Vector2 = world.camera_controller.get_camera().unproject_position(position)
	check(get_viewport().get_visible_rect().has_point(screen), "mouse destination visible")
	for pressed in [true, false]:
		var event := InputEventMouseButton.new()
		event.button_index = MOUSE_BUTTON_LEFT
		event.position = screen; event.global_position = screen; event.pressed = pressed
		event.button_mask = MOUSE_BUTTON_MASK_LEFT if pressed else 0
		get_tree().root.push_input(event, true)

func run() -> void:
	print("[Primalbound World] M9.1 keyboard movement regression")
	world = load("res://scenes/riding.tscn").instantiate()
	add_child(world)
	for _i in range(700):
		await frames(1)
		if world.ready_for_play: break
	check(world.ready_for_play and world.testing, "WASD suite isolates personal progress")
	if not world.ready_for_play: get_tree().quit(1); return
	var player := world.player as RidingPlayer
	check(RidingSave.RIDING_PATH == "user://m9_progress.json", "M9.1 retains the existing M9 save path")
	var version_parts := str(ProjectSettings.get_setting("application/config/version")).split(".")
	var world_release_line := version_parts.size() == 3 and version_parts[0] == "0" and int(version_parts[1]) >= 30
	check(world_release_line, "build remains on the M30+ World release line while testing retained movement")
	for spec in [[KEY_W, Vector3.FORWARD], [KEY_A, Vector3.LEFT], [KEY_S, Vector3.BACK], [KEY_D, Vector3.RIGHT]]:
		await place()
		var start: Vector3 = player.global_position
		key(spec[0]); await frames(32)
		var delta: Vector3 = player.global_position - start
		check(delta.dot(spec[1]) > 2.5, "physical key moves in expected direction: " + OS.get_keycode_string(spec[0]))
		check(player.is_moving() and player._visual_root.current_state == "run", "keyboard movement drives locomotion animation")
		key(spec[0], false); await frames(3)
		var stopped: Vector3 = player.global_position
		await frames(20)
		check(flat_distance(player.global_position, stopped) < 0.01 and not player.is_moving(), "key release stops with no stale destination")
		check(player._visual_root.current_state == "idle", "key release returns the explorer to idle")

	await place()
	var start: Vector3 = player.global_position
	key(KEY_W); await frames(35)
	var straight := flat_distance(start, player.global_position)
	await place()
	start = player.global_position
	key(KEY_W); key(KEY_D); await frames(35)
	var diagonal := flat_distance(start, player.global_position)
	check(absf(straight - diagonal) < 0.15, "diagonal travel has the same speed as straight travel")
	key(KEY_D, false); await frames(2)
	check(player.keyboard_direction.is_equal_approx(Vector3.FORWARD), "releasing one diagonal key retains the other direction")
	key(KEY_S); await frames(3)
	check(not player.is_moving(), "opposite keys cancel instead of choosing a direction")
	key(KEY_S, false); await frames(5)
	check(player.is_moving(), "releasing the opposing key resumes the remaining held direction")

	for yaw in [PI / 2, -PI / 2, PI]:
		await place(HOME, yaw)
		start = player.global_position
		key(KEY_W); await frames(25)
		var expected := Basis(Vector3.UP, yaw) * Vector3.FORWARD
		check((player.global_position - start).dot(expected) > 1.8, "W follows rotated camera yaw %.2f" % yaw)
		check(is_zero_approx(player.keyboard_direction.y) and absf(player.global_position.y) < 0.1, "camera pitch produces horizontal input while gravity keeps the explorer grounded")
	await place()
	key(KEY_W); await frames(10)
	world.camera_controller._yaw = PI / 2; await frames(15)
	check(player.keyboard_direction.distance_to(Vector3.LEFT) < 0.01, "held W tracks a camera rotation without a new keypress")

	await place()
	mouse_ground(player.global_position + Vector3(0, 0, -8)); await frames(10)
	check(player._has_destination and player.is_moving(), "original click-to-move remains active")
	key(KEY_D); await frames(12)
	check(not player._has_destination and player.keyboard_active and not world.marker.visible, "WASD takes over mouse path and hides old marker")
	key(KEY_D, false); await frames(4)
	start = player.global_position; await frames(20)
	check(flat_distance(start, player.global_position) < 0.01, "releasing WASD never resumes the old click path")
	mouse_ground(player.global_position + Vector3(0, 0, -5)); await frames(15)
	check(player._has_destination and not player.keyboard_active, "mouse movement works again after keyboard travel")
	key(KEY_W); await frames(4)
	player.set_destination(player.global_position + Vector3(3, 0, 0)); await frames(5)
	check(not player.keyboard_active and player._has_destination, "a new mouse command supersedes a held keyboard command")

	for panel_name in ["modal", "gear_panel", "atlas_panel", "pause_panel"]:
		await place()
		key(KEY_W); await frames(6)
		var panel: Control = world.hud.get(panel_name)
		panel.show(); await frames(4)
		start = player.global_position
		key(KEY_D); await frames(10)
		check(flat_distance(start, player.global_position) < 0.01, "movement is suppressed by " + panel_name)
		panel.hide(); await frames(10)
		check(not player.keyboard_active, "closing " + panel_name + " cannot resume a stale held key")
		key(KEY_W, false); key(KEY_W); await frames(5)
		check(player.keyboard_active, "fresh press restores movement after closing " + panel_name)

	await place()
	key(KEY_W); await frames(6)
	get_tree().paused = true; await frames(5)
	start = player.global_position
	key(KEY_D); await frames(8)
	check(flat_distance(start, player.global_position) < 0.01, "pause freezes keyboard movement")
	get_tree().paused = false; await frames(8)
	check(not player.keyboard_active and flat_distance(start, player.global_position) < 0.01, "unpausing does not restart held movement")

	await place()
	key(KEY_W); await frames(6)
	player.travel_input.notification(NOTIFICATION_APPLICATION_FOCUS_OUT)
	await frames(6); start = player.global_position
	key(KEY_D); await frames(6)
	check(flat_distance(start, player.global_position) < 0.01, "focus loss clears movement and blocks new keys")
	player.travel_input.notification(NOTIFICATION_APPLICATION_FOCUS_IN)
	key(KEY_W, true, true); await frames(5)
	check(not player.keyboard_active, "key-repeat after refocus cannot restart stale movement")
	key(KEY_W, false); key(KEY_W); await frames(6)
	check(player.keyboard_active, "fresh keypress works after refocus")

	await place()
	var text := LineEdit.new(); world.hud.root_control.add_child(text); text.grab_focus()
	start = player.global_position; key(KEY_W); await frames(10)
	check(flat_distance(start, player.global_position) < 0.01, "typing into a focused text field never moves the player")
	text.release_focus(); text.queue_free(); await frames(3)
	key(KEY_W, false); key(KEY_S, true, false, true); await frames(5)
	check(not player.keyboard_active, "Ctrl+S is not treated as backwards movement")

	await place()
	player.set_guard(true)
	check(player.guarding, "shield stance remains available")
	key(KEY_W); await frames(10)
	check(not player.guarding and player.keyboard_active, "WASD cancels guard so the player can retreat")
	tap(KEY_SPACE); await frames(4)
	check(not player.keyboard_active, "raising a shield stops held keyboard travel")

	await place()
	var resource: ResourceNode = world.resources[0]
	player.request_interaction(resource)
	player.gathering = true
	var token: int = player.action_token
	key(KEY_W); await frames(5)
	check(not player.gathering and player._pending_interactable == null and player.action_token > token, "WASD cancels gathering and queued interaction")
	var enemy := SquadEnemy.new()
	enemy.adventure = world; enemy.configured_hp = 1000
	enemy.position = player.global_position + Vector3(0, 0, -1.8)
	world.zone_root.add_child(enemy); world.enemies.append(enemy)
	enemy.set_physics_process(false)
	player.cancel_action(); player.attack(enemy)
	player.pending_hit = enemy; player.hit_clock = 0.001
	var hp: float = enemy.health
	key(KEY_D); await frames(8)
	check(player.combat_target == null and player.pending_hit == null and enemy.health == hp, "WASD cancels attack wind-up before damage lands")
	player.take_damage(1, enemy); await frames(4)
	check(player.keyboard_active and player.combat_target == null, "taking damage does not auto-attack or stop manual retreat")
	world.enemies.erase(enemy); enemy.queue_free(); await frames(4)

	# A real collider, not a mocked navigation result, blocks keyboard movement.
	await place()
	var wall := StaticBody3D.new(); wall.collision_layer = 1; wall.collision_mask = 0
	wall.position = player.global_position + Vector3(0, 1, -2)
	var collider := CollisionShape3D.new(); var box := BoxShape3D.new()
	box.size = Vector3(10, 2, 0.5); collider.shape = box; wall.add_child(collider)
	world.zone_root.add_child(wall); await frames(3)
	start = player.global_position; key(KEY_W); await frames(75)
	check(start.z - player.global_position.z < 1.5, "on-foot WASD respects solid walls")
	wall.queue_free(); await frames(3)

	await place()
	await mount()
	start = world.companion.global_position
	key(KEY_W); await frames(35)
	check(start.z - world.companion.global_position.z > straight + 0.5, "WASD drives the mount at its faster riding speed")
	check(player.global_position.distance_to(world.companion.global_position) < 0.03, "rider stays attached during manual mounted travel")
	check(player._visual_root.riding and world.companion._visual_root.current_state == "run", "mounted manual movement keeps seated pose and running mount")
	key(KEY_W, false); await frames(3); start = world.companion.global_position
	await frames(20)
	check(flat_distance(start, world.companion.global_position) < 0.01, "releasing the key stops the mount")
	world.camera_controller._yaw = PI / 2; await frames(3)
	start = world.companion.global_position
	key(KEY_W); await frames(25)
	check(start.x - world.companion.global_position.x > 1.2, "mounted W is camera-relative too")
	world.hud.atlas_panel.show(); await frames(4); start = world.companion.global_position
	await frames(10)
	check(flat_distance(start, world.companion.global_position) < 0.01, "atlas blocks mounted keyboard movement")
	world.hud.atlas_panel.hide(); release_keys(); await frames(3)
	tap(KEY_F); await frames(6)
	check(not world.is_riding(), "F still safely dismounts after WASD travel")
	start = player.global_position; key(KEY_D); await frames(25)
	check(flat_distance(start, player.global_position) > 0.8 and player.keyboard_active, "on-foot keyboard control resumes after dismount")

	await place()
	key(KEY_W); await frames(5)
	check(world.request_travel(10, 19), "Tier 10 travel accepts keyboard-moving explorer outside combat")
	for _i in range(700):
		await frames(1)
		if not world.transitioning: break
	await frames(10)
	check(world.tier == 10 and world.region == 19 and not player.keyboard_active, "map transition clears held movement without altering destination")
	start = player.global_position; key(KEY_D, false); key(KEY_D); await frames(25)
	check(flat_distance(start, player.global_position) > 0.8, "WASD works on Tier 10 map")
	release_keys(); await frames(4)
	check(RidingSave.valid(world.snapshot()), "keyboard travel produces a valid unchanged M9 save format")
	var gate: FrontierPoint
	for point in world.points:
		if point.kind == "dungeon": gate = point
	await place(gate.global_position + Vector3(0, 0, 1.5))
	gate.interact(player)
	check(world.request_zone(19, true), "survey dungeon still opens through its physical entrance")
	for _i in range(700):
		await frames(1)
		if not world.transitioning: break
	await frames(5)
	check(world.in_dungeon, "dungeon movement test is running in the actual dungeon")
	world.camera_controller._yaw = 0; await frames(3)
	start = player.global_position; key(KEY_W); await frames(35)
	check(start.z - player.global_position.z > 2.5, "WASD works through dungeon corridor")
	key(KEY_W, false); key(KEY_D); await frames(100)
	check(player.global_position.x < 5.3, "keyboard movement cannot pass through dungeon side wall")
	release_keys(); await frames(3)
	world.queue_free(); await frames(5)
	print("[Primalbound World] WASD %s: %d checks completed" % ["PASS" if failures.is_empty() else "FAIL", checks])
	get_tree().quit(0 if failures.is_empty() else 1)

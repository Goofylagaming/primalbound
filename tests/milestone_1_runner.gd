extends Node

var failures: Array[String] = []
var checks := 0
var destination_events := 0
var root: Window

func _ready() -> void:
	root = get_tree().root
	call_deferred("_run")

func _run() -> void:
	print("[Primalbound World] Starting Milestone 1 gameplay and single-click regression tests")
	root.size = Vector2i(1280, 720)
	var packed_scene := load("res://scenes/main.tscn") as PackedScene
	_check(packed_scene != null, "main scene loads")
	if packed_scene == null:
		_finish()
		return
	var world := packed_scene.instantiate()
	root.add_child(world)
	await _wait_process_frames(4)
	await _wait_physics_frames(8)

	var player := get_tree().get_first_node_in_group("player") as PlayerController
	var companion := get_tree().get_first_node_in_group("companion") as CompanionController
	var gather_node := get_tree().get_first_node_in_group("gathering_node") as GatheringNode
	var camera_controller := get_tree().get_first_node_in_group("camera_controller") as CameraController
	var hud := get_tree().get_first_node_in_group("hud") as WorldHUD

	_check(player != null, "player exists")
	_check(companion != null, "raptor companion exists")
	_check(gather_node != null, "gathering node exists")
	_check(camera_controller != null, "camera controller exists")
	_check(hud != null, "HUD exists")
	if player == null or companion == null or gather_node == null or camera_controller == null:
		_finish()
		return

	camera_controller.set_zoom(999.0)
	_check(is_equal_approx(camera_controller.get_zoom(), camera_controller.max_zoom), "camera zoom clamps to maximum")
	camera_controller.set_zoom(-999.0)
	_check(is_equal_approx(camera_controller.get_zoom(), camera_controller.min_zoom), "camera zoom clamps to minimum")

	# Reproduce the reported bug where players actually spawn: the raised outpost.
	# Do not teleport onto the flat ground before checking the mouse-input path.
	camera_controller.set_zoom(18.0)
	await _wait_process_frames(2)
	player.destination_changed.connect(_on_destination_changed)
	_check(player.global_position.y > 0.20 and player.global_position.y < 0.30, "regression starts on raised spawn platform")
	var spawn_start: Vector3 = player.global_position
	var platform_target := Vector3(-10.0, 0.245, 5.5)
	_click_world(camera_controller.get_camera(), platform_target)
	_check(destination_events == 1, "one mouse press/release issues exactly one destination")
	_check(_distance_xz(player.get_destination(), platform_target) < 0.05, "mouse ray selects clicked platform point")
	await _wait_physics_frames(30)
	_check(_distance_xz(player.global_position, spawn_start) > 0.50, "movement continues after mouse release without more clicks")
	await _wait_physics_frames(210)
	print("  INFO: spawn click moved %.3f m; remaining %.3f m; feet y=%.3f; waypoint=%s" % [_distance_xz(player.global_position, spawn_start), _distance_xz(player.global_position, platform_target), player.global_position.y, player.get_node("NavigationAgent").get_current_navigation_path()])
	_check(_distance_xz(player.global_position, platform_target) <= 0.40, "single click reaches destination on raised platform")
	_check(not player.is_moving(), "explorer stops after reaching platform destination")
	var settled_position: Vector3 = player.global_position
	await _wait_physics_frames(30)
	_check(_distance_xz(player.global_position, settled_position) < 0.05, "explorer stays still at destination")
	var exit_target := Vector3(-5.0, 0.0, 4.8)
	_click_world(camera_controller.get_camera(), exit_target)
	_check(destination_events == 2, "second click replaces the previous destination once")
	await _wait_physics_frames(240)
	_check(_distance_xz(player.global_position, exit_target) <= 0.40, "single click walks off outpost onto wilderness ground")
	_check(player.global_position.y < 0.05, "explorer lands on wilderness floor")
	_check(not player.is_moving(), "explorer stops on wilderness ground")

	player.global_position = Vector3(0, 0.40, 0)
	player.velocity = Vector3.ZERO
	await _wait_physics_frames(8)
	var player_start := player.global_position
	player.set_destination(player_start + Vector3(6.0, 0, -1.0))
	await _wait_physics_frames(150)
	var player_distance := Vector2(player.global_position.x - player_start.x, player.global_position.z - player_start.z).length()
	print("  INFO: explorer moved %.3f m from %s to %s" % [player_distance, player_start, player.global_position])
	_check(player_distance > 3.0, "click-to-move controller advances the explorer")
	_check(_distance_xz(player.global_position, player.get_destination()) <= 0.40, "ground movement reaches destination, not just a small displacement")

	companion.global_position = player.global_position + Vector3(-10.0, 0.40, 0)
	var companion_before := companion.global_position.distance_to(player.global_position)
	await _wait_physics_frames(150)
	var companion_after := companion.global_position.distance_to(player.global_position)
	print("  INFO: companion distance %.3f -> %.3f" % [companion_before, companion_after])
	_check(companion_after < companion_before - 2.0, "raptor companion closes distance to the explorer")

	gather_node.respawn_seconds = 1.0
	player.global_position = gather_node.get_interaction_position()
	player.velocity = Vector3.ZERO
	var count_before := player.get_resource_count("Mosswood Fibre")
	gather_node.interact(player)
	await get_tree().create_timer(gather_node.gather_duration + 0.12).timeout
	var count_after := player.get_resource_count("Mosswood Fibre")
	_check(count_after == count_before + gather_node.yield_amount, "gathering adds Mosswood Fibre to local prototype inventory")
	_check(not gather_node.is_available(), "gathering node enters cooldown")
	await get_tree().create_timer(gather_node.respawn_seconds + 0.15).timeout
	_check(gather_node.is_available(), "gathering node respawns")

	_finish()

func _on_destination_changed(_destination: Vector3) -> void:
	destination_events += 1

func _distance_xz(a: Vector3, b: Vector3) -> float:
	return Vector2(a.x - b.x, a.z - b.z).length()

func _click_world(camera: Camera3D, target: Vector3) -> void:
	var screen_point: Vector2 = camera.unproject_position(target)
	_check(root.get_visible_rect().has_point(screen_point), "click target is visible in viewport")
	print("  INFO: mouse click at %s projects to %s" % [screen_point, target])
	var press := InputEventMouseButton.new()
	press.button_index = MOUSE_BUTTON_LEFT
	press.button_mask = MOUSE_BUTTON_MASK_LEFT
	press.position = screen_point
	press.global_position = screen_point
	press.pressed = true
	root.push_input(press, true)
	var release := InputEventMouseButton.new()
	release.button_index = MOUSE_BUTTON_LEFT
	release.position = screen_point
	release.global_position = screen_point
	release.pressed = false
	root.push_input(release, true)

func _check(condition: bool, description: String) -> void:
	checks += 1
	if condition:
		print("  PASS: %s" % description)
	else:
		failures.append(description)
		push_error("  FAIL: %s" % description)

func _wait_process_frames(count: int) -> void:
	for _index in range(count):
		await get_tree().process_frame

func _wait_physics_frames(count: int) -> void:
	for _index in range(count):
		await get_tree().physics_frame

func _finish() -> void:
	if failures.is_empty():
		print("[Primalbound World] PASS: %d checks completed" % checks)
		get_tree().quit(0)
	else:
		printerr("[Primalbound World] FAIL: %d of %d checks failed" % [failures.size(), checks])
		for failure in failures:
			printerr(" - %s" % failure)
		get_tree().quit(1)

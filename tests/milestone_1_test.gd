extends SceneTree

var failures: Array[String] = []
var checks := 0

func _init() -> void:
	call_deferred("_run")

func _run() -> void:
	print("[Primalbound World] Starting Milestone 1 headless smoke test")
	var packed_scene := load("res://scenes/main.tscn") as PackedScene
	_check(packed_scene != null, "main scene loads")
	if packed_scene == null:
		_finish()
		return
	var world := packed_scene.instantiate()
	root.add_child(world)
	await _wait_process_frames(4)
	await _wait_physics_frames(8)

	var player := get_first_node_in_group("player") as PlayerController
	var companion := get_first_node_in_group("companion") as CompanionController
	var gather_node := get_first_node_in_group("gathering_node") as GatheringNode
	var camera_controller := get_first_node_in_group("camera_controller") as CameraController
	var hud := get_first_node_in_group("hud") as WorldHUD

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

	player.global_position = Vector3(0, 0.40, 0)
	player.velocity = Vector3.ZERO
	await _wait_physics_frames(8)
	var player_start := player.global_position
	player.set_destination(player_start + Vector3(6.0, 0, -1.0))
	await _wait_physics_frames(150)
	var player_distance := Vector2(player.global_position.x - player_start.x, player.global_position.z - player_start.z).length()
	print("  INFO: explorer moved %.3f m from %s to %s" % [player_distance, player_start, player.global_position])
	_check(player_distance > 3.0, "click-to-move controller advances the explorer")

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
	await create_timer(gather_node.gather_duration + 0.12).timeout
	var count_after := player.get_resource_count("Mosswood Fibre")
	_check(count_after == count_before + gather_node.yield_amount, "gathering adds Mosswood Fibre to local prototype inventory")
	_check(not gather_node.is_available(), "gathering node enters cooldown")
	await create_timer(gather_node.respawn_seconds + 0.15).timeout
	_check(gather_node.is_available(), "gathering node respawns")

	_finish()

func _check(condition: bool, description: String) -> void:
	checks += 1
	if condition:
		print("  PASS: %s" % description)
	else:
		failures.append(description)
		push_error("  FAIL: %s" % description)

func _wait_process_frames(count: int) -> void:
	for _index in range(count):
		await process_frame

func _wait_physics_frames(count: int) -> void:
	for _index in range(count):
		await physics_frame

func _finish() -> void:
	if failures.is_empty():
		print("[Primalbound World] PASS: %d checks completed" % checks)
		quit(0)
	else:
		printerr("[Primalbound World] FAIL: %d of %d checks failed" % [failures.size(), checks])
		for failure in failures:
			printerr(" - %s" % failure)
		quit(1)

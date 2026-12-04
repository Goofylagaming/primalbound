extends Node
## Ironhorn is optional. The human Explorer stays the default, including old saves.
var checks := 0
var failures: Array[String] = []

func check(ok: bool, message: String) -> void:
	checks += 1
	if not ok:
		failures.append(message)
		push_error("FAIL: " + message)

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	call_deferred("run")

func frames(count: int) -> void:
	for _index in count:
		await get_tree().process_frame

func run() -> void:
	if FileAccess.file_exists("user://explorer_body.txt"):
		DirAccess.remove_absolute(ProjectSettings.globalize_path("user://explorer_body.txt"))
	var world := load("res://scenes/m36_world.tscn").instantiate() as M36World
	world.testing = true
	add_child(world)
	for _index in 900:
		await get_tree().physics_frame
		if world.ready_for_play:
			break
	check(world.ready_for_play, "Mosswatch becomes ready")
	if not world.ready_for_play:
		_finish(world)
		return
	world.testing = true
	check(world.explorer_body() == "human", "a profile with no body choice is the human Explorer")
	check(not (world.player._visual_root is IronhornVisual), "the default player visual is not Ironhorn")
	check(str(world.player._visual_root.kind) == "human", "the default rig is the human Explorer")
	var shape := _capsule(world.player)
	check(shape != null and is_equal_approx(shape.height, 1.82), "the human capsule stays 1.82 m")
	var saved := world.snapshot()
	check(int(saved.get("version", -1)) == 330, "campaign schema stays 330")
	check(not str(saved).contains("ironhorn"), "the campaign save does not record an explorer body")
	world.set_explorer_body("ironhorn")
	await frames(2)
	check(world.player._visual_root is IronhornVisual, "settings can select Ironhorn")
	await _capture(world, "ironhorn")
	shape = _capsule(world.player)
	check(shape != null and is_equal_approx(shape.height, 2.25), "Ironhorn uses the taller capsule")
	var ironhorn := world.player._visual_root as IronhornVisual
	var first := ironhorn.weapon_label()
	ironhorn.toggle_weapon()
	check(ironhorn.weapon_label() != first, "Z still switches the Ironhorn weapon")
	world.set_explorer_body("human")
	await frames(2)
	check(not (world.player._visual_root is IronhornVisual) and str(world.player._visual_root.kind) == "human", "switching back restores the human Explorer")
	await _capture(world, "human")
	shape = _capsule(world.player)
	check(shape != null and is_equal_approx(shape.height, 1.82), "the human capsule returns")
	check(int(world.snapshot().get("version", -1)) == 330, "switching bodies does not change the campaign schema")
	_finish(world)

func _capsule(body: Node) -> CapsuleShape3D:
	var collision := body.get_node_or_null("ExplorerCollision") as CollisionShape3D
	if collision == null:
		return null
	return collision.shape as CapsuleShape3D

func _capture(world: M36World, label: String) -> void:
	if DisplayServer.get_name() == "headless" or not is_instance_valid(world.player) or not is_instance_valid(world.camera_controller):
		return
	world.player.global_position = Vector3(-49, 1.0, 40)
	world.player.velocity = Vector3.ZERO
	world.camera_controller.target = null
	world.camera_controller.global_position = world.player.global_position + Vector3(0, 1.15, 0)
	world.camera_controller.min_zoom = 2.4
	world.camera_controller._yaw = deg_to_rad(18.0)
	world.camera_controller._pitch = deg_to_rad(-8.0)
	world.camera_controller.set_zoom(4.2)
	for _index in 6:
		await get_tree().process_frame
	world.camera_controller.global_position = world.player.global_position + Vector3(0, 1.15, 0)
	var image := world.get_viewport().get_texture().get_image()
	if image == null:
		return
	var path := "user://ironhorn_optional/%s.png" % label
	DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path("user://ironhorn_optional"))
	image.save_png(path)

func _finish(world: Node) -> void:
	if is_instance_valid(world):
		world.queue_free()
	await frames(3)
	print("[Primalbound World] IRONHORN OPTIONAL %s: %d checks" % ["PASS" if failures.is_empty() else "FAIL", checks])
	get_tree().quit(0 if failures.is_empty() else 1)

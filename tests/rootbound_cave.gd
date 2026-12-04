extends Node
## Rootbound Catacombs keeps its sentries and corridor, and reads as a cave.
var checks := 0
var failures: Array[String] = []

func check(ok: bool, message: String) -> void:
	checks += 1
	if not ok:
		failures.append(message)
		push_error("FAIL: " + message)

func _ready() -> void:
	call_deferred("run")

func run() -> void:
	var world := load("res://scenes/m36_world.tscn").instantiate() as M36World
	world.testing = true
	add_child(world)
	for _index in 900:
		await get_tree().physics_frame
		if world.ready_for_play:
			break
	check(world.ready_for_play and world.region == 0 and not world.in_dungeon, "Mosswatch is ready before the cave")
	if not world.ready_for_play:
		_finish(world)
		return
	var gate: FrontierPoint = null
	for point in world.points:
		if point.kind == "dungeon":
			gate = point
			break
	check(gate != null, "Rootbound has a dungeon entrance")
	if gate == null:
		_finish(world)
		return
	world.player.global_position = gate.global_position + Vector3(0, 0.2, 0.4)
	world.player.velocity = Vector3.ZERO
	gate.interact(world.player)
	check(world.request_zone(0, true), "the Rootbound entrance opens the catacombs")
	for _index in 900:
		await get_tree().physics_frame
		if world.in_dungeon and not world.transitioning:
			break
	var cave := world.zone_root.get_node_or_null("RootboundCave")
	check(world.in_dungeon and cave != null and cave.get_node_or_null("CaveCeiling") != null, "Rootbound builds a cave ceiling")
	check(cave != null and cave.get_node_or_null("Stalactites") != null, "the cave has stalactites")
	check(world.enemies.size() == 3, "the catacombs still spawn three sentries")
	var map := world.get_world_3d().navigation_map
	var path := NavigationServer3D.map_get_path(map, Vector3(0, 0, 59), Vector3(-27, 0, 17), true)
	check(path.size() >= 2 and path[path.size() - 1].distance_to(Vector3(-27, 0, 17)) < 3.0, "navigation still reaches the first chamber")
	if DisplayServer.get_name() != "headless" and is_instance_valid(world.camera_controller):
		world.camera_controller.target = null
		world.camera_controller.global_position = Vector3(0, 1.7, 52)
		world.camera_controller._yaw = 0.0
		world.camera_controller._pitch = deg_to_rad(-8.0)
		world.camera_controller.min_zoom = 4.0
		world.camera_controller.set_zoom(8.0)
		for _index in 4:
			await get_tree().process_frame
		var image := world.get_viewport().get_texture().get_image()
		if image != null:
			DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path("user://rootbound_cave"))
			image.save_png("user://rootbound_cave/corridor.png")
	_finish(world)

func _finish(world: Node) -> void:
	if is_instance_valid(world):
		world.queue_free()
	await get_tree().process_frame
	print("[Primalbound World] ROOTBOUND CAVE %s: %d checks" % ["PASS" if failures.is_empty() else "FAIL", checks])
	for message in failures:
		print("CAVE FAIL: " + message)
	get_tree().quit(0 if failures.is_empty() else 1)

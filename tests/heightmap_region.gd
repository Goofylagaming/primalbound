extends Node
## Cinderrest keeps collision, a walkable navigation mesh and a normal camp spawn on the heightmap.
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
	var heightmap = load("res://scripts/expedition/heightmap_region.gd")
	check(is_equal_approx(heightmap.sample(-49, 45), 0.0), "Mosswatch-sized town plateau on Cinderrest stays flat")
	check(is_equal_approx(heightmap.sample(CampaignCatalog.CAMP_POINTS[0].x, CampaignCatalog.CAMP_POINTS[0].z), 0.0), "the first camp stays flat for spawns")
	var hill := Vector3(45, 0, 0)
	var hill_height: float = heightmap.sample(hill.x, hill.z)
	check(hill_height > 0.6, "a hillside away from camps rises above the plain")
	var world := load("res://scenes/m36_world.tscn").instantiate() as M36World
	world.testing = true
	add_child(world)
	for _index in 900:
		await get_tree().physics_frame
		if world.ready_for_play:
			break
	check(world.ready_for_play, "the world becomes ready")
	if not world.ready_for_play:
		_finish(world)
		return
	check(world.zone_root.get_node_or_null("HeightmapGround") == null, "Mosswatch itself stays on the flat ground")
	check(world.request_travel(1, 1), "travel to Cinderrest is accepted")
	for _index in 900:
		await get_tree().physics_frame
		if world.region == 1 and not world.transitioning and world.ready_for_play:
			break
	check(world.region == 1 and world.zone_root.get_node_or_null("HeightmapGround") != null, "Cinderrest builds the heightmap ground")
	world.player.global_position = Vector3(hill.x, hill_height + 3.0, hill.z)
	world.player.velocity = Vector3.ZERO
	for _index in 40:
		await get_tree().physics_frame
	check(absf(world.player.global_position.y - hill_height) < 0.45, "the player stands on the hillside collision")
	var map := world.get_world_3d().navigation_map
	var camp: Vector3 = CampaignCatalog.CAMP_POINTS[0]
	var path := NavigationServer3D.map_get_path(map, CampaignCatalog.TOWN_SPAWN, camp, true)
	check(path.size() >= 2 and path[path.size() - 1].distance_to(camp) < 2.0, "navigation still reaches the first camp")
	var hill_path := NavigationServer3D.map_get_path(map, CampaignCatalog.TOWN_SPAWN, Vector3(hill.x, hill_height, hill.z), true)
	check(hill_path.size() >= 2, "navigation reaches the hillside")
	world.fstate.frontier = 60
	world.player.global_position = camp + Vector3(0, 0.3, 0)
	world.player.velocity = Vector3.ZERO
	check(world.begin_stage(0), "a camp on the heightmap can start an encounter")
	for _index in 30:
		await get_tree().physics_frame
	check(world.enemies.size() == 1 and is_instance_valid(world.enemies[0]) and absf(world.enemies[0].global_position.y) < 0.2, "the creature spawns on the flat camp ground")
	if DisplayServer.get_name() != "headless" and is_instance_valid(world.camera_controller):
		world.camera_controller.target = null
		world.camera_controller.global_position = hill + Vector3(0, 3.0, 0)
		world.camera_controller._yaw = deg_to_rad(40.0)
		world.camera_controller._pitch = deg_to_rad(-22.0)
		world.camera_controller.min_zoom = 6.0
		world.camera_controller.set_zoom(16.0)
		for _index in 4:
			await get_tree().process_frame
		var image := world.get_viewport().get_texture().get_image()
		if image != null:
			DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path("user://heightmap_region"))
			image.save_png("user://heightmap_region/cinderrest.png")
	_finish(world)

func _finish(world: Node) -> void:
	if is_instance_valid(world):
		world.queue_free()
	await get_tree().process_frame
	print("[Primalbound World] HEIGHTMAP REGION %s: %d checks" % ["PASS" if failures.is_empty() else "FAIL", checks])
	for message in failures:
		print("HEIGHTMAP FAIL: " + message)
	get_tree().quit(0 if failures.is_empty() else 1)

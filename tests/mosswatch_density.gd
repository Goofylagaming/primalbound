extends Node
## Before/after frame rate for the Mosswatch dressing ring. Compatibility renderer.
var checks := 0
var failures: Array[String] = []
var fps_samples: Array[float] = []
var draw_samples: Array[int] = []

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
	check(world.ready_for_play, "Mosswatch becomes ready")
	if not world.ready_for_play:
		_finish(world)
		return
	world.player.global_position = Vector3(-49, 0.4, 40)
	world.player.velocity = Vector3.ZERO
	if is_instance_valid(world.camera_controller):
		world.camera_controller.set_zoom(19)
	for _index in 20:
		await get_tree().process_frame
	for _index in 180:
		await get_tree().process_frame
		fps_samples.append(Engine.get_frames_per_second())
		draw_samples.append(RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME))
	var fps := 0.0
	var draws := 0
	for value in fps_samples:
		fps += value
	for value in draw_samples:
		draws += value
	var density := world.zone_root.get_node_or_null("MosswatchDensity")
	var trees := 0
	var rocks := 0
	var grass := 0
	if density != null:
		var tree_node := density.get_node_or_null("Trees") as MultiMeshInstance3D
		var rock_node := density.get_node_or_null("Rocks") as MultiMeshInstance3D
		var grass_node := density.get_node_or_null("Grass") as MultiMeshInstance3D
		trees = tree_node.multimesh.instance_count if tree_node != null and tree_node.multimesh != null else 0
		rocks = rock_node.multimesh.instance_count if rock_node != null and rock_node.multimesh != null else 0
		grass = grass_node.multimesh.instance_count if grass_node != null and grass_node.multimesh != null else 0
	if DisplayServer.get_name() != "headless":
		var image := world.get_viewport().get_texture().get_image()
		if image != null:
			var folder := "user://mosswatch_density"
			DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path(folder))
			image.save_png("%s/%s.png" % [folder, "after" if density != null else "before"])
		if density != null and is_instance_valid(world.camera_controller):
			world.camera_controller.target = null
			world.camera_controller.global_position = Vector3(-28, 2.4, 18)
			world.camera_controller._yaw = deg_to_rad(96.0)
			world.camera_controller._pitch = deg_to_rad(-16.0)
			world.camera_controller.min_zoom = 8.0
			world.camera_controller.set_zoom(14.0)
			for _index in 4:
				await get_tree().process_frame
			var ring := world.get_viewport().get_texture().get_image()
			if ring != null:
				ring.save_png("user://mosswatch_density/ring.png")
	print("MOSS PERF label=%s fps=%.1f draws=%d trees=%d rocks=%d grass=%d" % ["after" if density != null else "before", fps / fps_samples.size(), int(draws / draw_samples.size()), trees, rocks, grass])
	if density != null:
		check(trees >= 120 and rocks >= 40 and grass >= 1400, "Mosswatch ring has extra trees, rocks and grass")
		check(_courtyard_clear(density), "the service courtyard stays clear of the new trees and rocks")
		var goal := Vector3(-70, 0.4, 18)
		world.player.set_destination(goal)
		var arrived := false
		for _index in 400:
			await get_tree().physics_frame
			if world.player.global_position.distance_to(goal) < 2.2:
				arrived = true
				break
		check(arrived, "the player can still walk the Mosswatch courtyard")
	_finish(world)

func _courtyard_clear(density: Node) -> bool:
	for child in density.get_children():
		var mesh_node := child as MultiMeshInstance3D
		if mesh_node == null or child.name == "Grass" or mesh_node.multimesh == null:
			continue
		for index in mesh_node.multimesh.instance_count:
			var origin := mesh_node.multimesh.get_instance_transform(index).origin
			if origin.length_squared() < 0.01:
				continue
			if Rect2(-84, -3, 47, 26).has_point(Vector2(origin.x, origin.z)) or Rect2(-84, -3, 17, 46).has_point(Vector2(origin.x, origin.z)):
				return false
	return true

func _finish(world: Node) -> void:
	if is_instance_valid(world):
		world.queue_free()
	await get_tree().process_frame
	print("[Primalbound World] MOSSWATCH DENSITY %s: %d checks" % ["PASS" if failures.is_empty() else "FAIL", checks])
	get_tree().quit(0 if failures.is_empty() else 1)

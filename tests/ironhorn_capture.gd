extends Node
## Boots Mosswatch, checks Ironhorn, and saves the review screenshots.
func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	call_deferred("_run")

func _run() -> void:
	var world := load("res://scenes/m36_world.tscn").instantiate() as M36World
	world.testing = true
	add_child(world)
	for _index in 1200:
		await get_tree().process_frame
		if world.ready_for_play:
			break
	if not world.ready_for_play:
		push_error("IRONHORN FAIL world did not start")
		get_tree().quit(1)
		return
	var visual := world.player._visual_root
	if not (visual is IronhornVisual):
		push_error("IRONHORN FAIL player is not Ironhorn")
		get_tree().quit(1)
		return
	var ironhorn := visual as IronhornVisual
	var skeleton := ironhorn.skeleton
	var mesh_height := 0.0
	for child in ironhorn.model.find_children("*", "MeshInstance3D", true, false):
		var mesh_node := child as MeshInstance3D
		if mesh_node.mesh == null:
			continue
		var node_name := str(mesh_node.name)
		if node_name.begins_with("Ironhorn") or node_name.begins_with("Double") or node_name.begins_with("viking"):
			continue
		var scale_y := mesh_node.global_transform.basis.get_scale().y
		mesh_height = maxf(mesh_height, mesh_node.get_aabb().size.y * scale_y)
	var axe_parent := "none"
	if ironhorn.axe_node != null and ironhorn.axe_node.get_parent() != null:
		axe_parent = ironhorn.axe_node.get_parent().get_class() + ":" + str(ironhorn.axe_node.get_parent().name)
	var staff_parent := "none"
	if ironhorn.staff_node != null and ironhorn.staff_node.get_parent() != null:
		staff_parent = ironhorn.staff_node.get_parent().get_class() + ":" + str(ironhorn.staff_node.get_parent().name)
	print("IRONHORN READY height=%.3f axe=%s staff=%s bones=%d hold=%d" % [
		mesh_height, axe_parent, staff_parent,
		skeleton.get_bone_count() if skeleton else 0,
		ironhorn.grip.hold_rotations.size() if ironhorn.grip else 0,
	])
	print("IRONHORN ANIMS ", ", ".join(ironhorn.animator.get_animation_list()))
	print("IRONHORN CLIPS ", ironhorn.clips)
	var ring := world.scenery.get_node_or_null("MosswatchNatureRing")
	var trees := 0
	if ring != null:
		trees = ring.find_children("NatureTree*", "", true, false).size()
	print("IRONHORN DRESSING trees=%d ring=%s" % [trees, str(ring != null)])
	if DisplayServer.get_name() == "headless":
		print("IRONHORN HEADLESS OK")
		world.queue_free()
		await get_tree().process_frame
		get_tree().quit(0)
		return
	await _capture(world, ironhorn)
	world.queue_free()
	await get_tree().process_frame
	print("IRONHORN CAPTURES DONE")
	get_tree().quit(0)

func _capture(world: M36World, ironhorn: IronhornVisual) -> void:
	M24Music.stop_for_exit()
	if world.hud != null and "root_control" in world.hud:
		world.hud.root_control.visible = false
	world.set_process(false)
	world.set_physics_process(false)
	var camera := world.camera_controller.get_camera() as Camera3D
	world.camera_controller.set_process(false)
	world.camera_controller.set_physics_process(false)
	var player := world.player
	player.set_physics_process(false)
	player.global_position = Vector3(-49.0, 0.35, 40.0)
	player.rotation.y = deg_to_rad(28.0)
	var human := ActorVisual.new()
	human.name = "ScaleExplorer"
	world.add_child(human)
	human.configure("keeper")
	human.global_position = player.global_position + Vector3(1.85, 0.0, 0.15)
	human.rotation.y = player.rotation.y
	await _frames(10)
	var forward := -player.global_transform.basis.z
	var right := player.global_transform.basis.x
	var focus := ironhorn.axe_node.global_position if ironhorn.axe_node != null else player.global_position + Vector3(0, 1, 0)
	camera.global_position = focus - forward * 0.15 + right * 1.25 + Vector3(0, 0.38, 0)
	camera.look_at(focus + Vector3(0, 0.06, 0))
	await _shot("ironhorn-axe-grip")
	human.global_position = player.global_position + right * 1.7
	human.rotation.y = player.rotation.y
	var pair := player.global_position + right * 0.85 + Vector3(0, 1.15, 0)
	camera.global_position = pair + forward * 6.0 + Vector3(0, 1.15, 0)
	camera.look_at(pair)
	await _shot("ironhorn-scale")
	human.global_position = Vector3(70, 0, 70)
	ironhorn.use_staff_weapon(true)
	await _frames(8)
	var chest := player.global_position + Vector3(0, 1.25, 0)
	camera.global_position = player.global_position + right * 2.4 + forward * 1.1 + Vector3(0, 1.15, 0)
	camera.look_at(chest)
	await _shot("ironhorn-staff-grip")
	var grove := Vector3(2.0, 1.2, 18.0)
	camera.projection = Camera3D.PROJECTION_PERSPECTIVE
	camera.global_position = grove + Vector3(14.0, 7.5, 16.0)
	camera.look_at(grove + Vector3(-6.0, 1.0, 0.0))
	await _shot("mosswatch-trees")
	var lodge := Vector3(-66.4, 0.45, 52.2)
	camera.global_position = lodge + Vector3(-4.8, 3.1, -5.6)
	camera.look_at(lodge)
	await _shot("lodge-courtyard")

func _frames(count: int) -> void:
	for _index in count:
		await get_tree().process_frame

func _shot(shot_name: String) -> void:
	await _frames(5)
	await RenderingServer.frame_post_draw
	var image := get_viewport().get_texture().get_image()
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts")
	var path := "/opt/cursor/artifacts/%s.png" % shot_name
	var error := image.save_png(path)
	print("IRONHORN SHOT %s %s" % [error, path])

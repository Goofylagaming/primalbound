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
	print("IRONHORN READY height=%.3f axe=%s staff=%s bones=%d" % [
		mesh_height, axe_parent, staff_parent,
		skeleton.get_bone_count() if skeleton else 0,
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
	var human := ActorVisual.new()
	human.name = "ScaleExplorer"
	world.add_child(human)
	human.configure("keeper")
	await _park(player, human)
	print("PARK player=%s human=%s" % [player.global_position, human.global_position])
	var ring := world.scenery.get_node_or_null("MosswatchNatureRing")
	if ring != null:
		ring.visible = false
	await _frames(12)
	var forward := -player.global_transform.basis.z
	var right := player.global_transform.basis.x
	# Side by side, same depth, straight on. Heights are the posed world boxes.
	human.global_position = player.global_position + right * 2.4
	human.rotation.y = player.rotation.y
	await _frames(4)
	_print_height("Ironhorn", ironhorn, true)
	_print_height("Explorer", human, false)
	# Side-on orthographic view. Both share the player's X, so the camera to the west is equally far from each.
	await _park(player, human)
	var side_mid := player.global_position + Vector3(0.0, 1.25, 1.15)
	camera.projection = Camera3D.PROJECTION_ORTHOGONAL
	camera.size = 4.6
	camera.global_position = side_mid + Vector3(-8.0, 0.2, 0.0)
	camera.look_at(side_mid)
	await _frames(2)
	print("SCALE DIST ironhorn=%.2f explorer=%.2f" % [
		camera.global_position.distance_to(ironhorn.global_position),
		camera.global_position.distance_to(human.global_position),
	])
	await _shot("ironhorn-scale")
	human.global_position = Vector3(90.0, 0.0, 90.0)
	camera.projection = Camera3D.PROJECTION_PERSPECTIVE
	# Front three-quarter of the raised axe, far enough to see the fist and the blade.
	var chest := player.global_position + Vector3(0, 1.45, 0)
	camera.global_position = chest + forward * 2.5 + right * 1.35 + Vector3(0, 0.35, 0)
	camera.look_at(chest)
	await _frames(4)
	await _shot("ironhorn-hold")
	if ironhorn.axe_node != null:
		var fist := ironhorn.axe_node.global_position
		camera.global_position = fist + forward * 1.7 + right * 0.85 + Vector3(0, 0.25, 0)
		camera.look_at(fist)
		await _frames(2)
	await _shot("ironhorn-axe-grip")
	await _swing_frames(ironhorn, "axe")
	human.global_position = Vector3(70, 0, 70)
	ironhorn.use_staff_weapon(true)
	ironhorn.grip.clear_preview()
	await _frames(8)
	print("STAFF SPAN %.3f" % ironhorn.grip.hand_span)
	var right_hand := _bone_world(ironhorn, "RightHand")
	var left_hand := _bone_world(ironhorn, "LeftHand")
	var weapon_mid := (right_hand + left_hand) * 0.5
	if ironhorn.staff_node != null:
		var staff_box := _mesh_world_box(ironhorn.staff_node)
		print("STAFF AABB size=%.2f %.2f %.2f center=%s" % [staff_box.size.x, staff_box.size.y, staff_box.size.z, staff_box.get_center()])
		if staff_box.size.length() > 0.3:
			weapon_mid = staff_box.get_center()
	camera.global_position = weapon_mid + forward * 3.6 + right * 2.2 + Vector3(0, 0.55, 0)
	camera.look_at(weapon_mid)
	await _shot("ironhorn-staff-hold")
	ironhorn.grip.show_frame("staff", IronhornAnims.IMPACT_TIME)
	await _frames(3)
	if ironhorn.staff_node != null:
		var impact_box := _mesh_world_box(ironhorn.staff_node)
		if impact_box.size.length() > 0.3:
			weapon_mid = impact_box.get_center()
	camera.global_position = weapon_mid + forward * 3.2 + right * 2.0 + Vector3(0, 0.45, 0)
	camera.look_at(weapon_mid)
	await _shot("ironhorn-staff-impact")
	ironhorn.grip.clear_preview()
	if ring != null:
		ring.visible = true
	var grove := Vector3(2.0, 1.2, 18.0)
	camera.projection = Camera3D.PROJECTION_PERSPECTIVE
	camera.global_position = grove + Vector3(14.0, 7.5, 16.0)
	camera.look_at(grove + Vector3(-6.0, 1.0, 0.0))
	await _shot("mosswatch-trees")
	var lodge := Vector3(-66.4, 0.45, 52.2)
	camera.global_position = lodge + Vector3(-4.8, 3.1, -5.6)
	camera.look_at(lodge)
	await _shot("lodge-courtyard")

func _print_height(label: String, root: Node3D, skip_weapons: bool) -> void:
	var box := _world_box(root, skip_weapons)
	var top := box.position.y + box.size.y
	var skeleton := root.find_children("*", "Skeleton3D", true, false)
	var bone_height := -1.0
	if not skeleton.is_empty():
		var skel := skeleton[0] as Skeleton3D
		var lowest := 1000.0
		var highest := -1000.0
		for index in skel.get_bone_count():
			var point := skel.to_global(skel.get_bone_global_pose(index).origin)
			lowest = minf(lowest, point.y)
			highest = maxf(highest, point.y)
		bone_height = highest - lowest
		print("HEIGHT %s mesh_aabb=%.3f bone_span=%.3f bone_feet=%.3f bone_top=%.3f" % [label, box.size.y, bone_height, lowest, highest])
	else:
		print("HEIGHT %s mesh_aabb=%.3f top=%.3f" % [label, box.size.y, top])


func _world_box(root: Node3D, skip_weapons: bool) -> AABB:
	var box := AABB()
	var found := false
	for child in root.find_children("*", "MeshInstance3D", true, false):
		var mesh_node := child as MeshInstance3D
		if mesh_node.mesh == null or not mesh_node.visible:
			continue
		var node_name := str(mesh_node.name)
		if skip_weapons and (node_name.begins_with("Ironhorn") or node_name.begins_with("Double") or node_name.contains("viking")):
			continue
		var world_box := mesh_node.global_transform * mesh_node.get_aabb()
		if not found:
			box = world_box
			found = true
		else:
			box = box.merge(world_box)
	return box


func _mesh_world_box(root: Node3D) -> AABB:
	var box := _world_box(root, false)
	if root is MeshInstance3D and (root as MeshInstance3D).mesh != null:
		var own := (root as MeshInstance3D).global_transform * (root as MeshInstance3D).get_aabb()
		if box.size.length() < 0.01:
			return own
		return box.merge(own)
	return box


func _bone_world(ironhorn: IronhornVisual, short_name: String) -> Vector3:
	var skeleton := ironhorn.skeleton
	for prefix in ["mixamorig_", "mixamorig:"]:
		var index := skeleton.find_bone(prefix + short_name)
		if index >= 0:
			return skeleton.to_global(skeleton.get_bone_global_pose(index).origin)
	return ironhorn.global_position + Vector3(0, 1.2, 0)


func _print_arm_axes(ironhorn: IronhornVisual) -> void:
	var skeleton := ironhorn.skeleton
	for short_name in ["RightArm", "RightForeArm", "RightHand", "LeftArm", "LeftForeArm", "Head", "Hips"]:
		var index := skeleton.find_bone("mixamorig_" + short_name)
		if index < 0:
			print("AXIS missing ", short_name)
			continue
		var child := skeleton.get_bone_children(index)
		var toward := Vector3.ZERO
		if not child.is_empty():
			toward = skeleton.get_bone_rest(child[0]).origin
		var world_y := skeleton.to_global(skeleton.get_bone_global_pose(index).origin).y
		print("AXIS %s child=%s world_y=%.3f" % [short_name, toward, world_y])


func _arm_gallery(ironhorn: IronhornVisual, player: PlayerController, camera: Camera3D) -> void:
	ironhorn.grip.combat = null
	ironhorn.grip.clear_preview()
	await _frames(3)
	var tests: Array = [
		["face-z", player.global_transform.basis.z],
		["face-nz", -player.global_transform.basis.z],
		["face-x", player.global_transform.basis.x],
		["face-nx", -player.global_transform.basis.x],
	]
	for test in tests:
		ironhorn.grip.combat = null
		await _frames(2)
		var shoulder := _bone_world(ironhorn, "RightArm")
		var forward: Vector3 = test[1]
		var right := forward.cross(Vector3.UP).normalized()
		var hand := shoulder + forward * 0.22 + Vector3.UP * 0.42
		var pole := shoulder + Vector3.UP * 0.35 + right * 0.05
		IronhornAnims.pose_arm(ironhorn.skeleton, "Right", hand, pole)
		IronhornAnims.curl_fingers(ironhorn.skeleton, "Right", 1.05)
		var reached := _bone_world(ironhorn, "RightHand")
		print("SOLVE %s err=%.3f hand_y=%.2f target_y=%.2f" % [str(test[0]), reached.distance_to(hand), reached.y, hand.y])
		ironhorn.grip.combat = IronhornAnims.library_from_pose(ironhorn.skeleton, "axe_hold")
		ironhorn.grip.use_staff = false
		var focus := player.global_position + Vector3(0, 1.25, 0)
		camera.global_position = focus + forward * 3.4 + right * 1.1 + Vector3(0, 0.6, 0)
		camera.look_at(focus)
		await _frames(2)
		await _shot("pose-%s" % str(test[0]))


func _park(player: PlayerController, human: ActorVisual) -> void:
	var spot := Vector3(62.0, 0.45, 8.0)
	for _index in 6:
		player.velocity = Vector3.ZERO
		player.global_position = spot
		player.rotation.y = 0.0
		human.global_position = spot + Vector3(0.0, 0.0, 2.35)
		human.rotation.y = 0.0
		player.set_physics_process(false)
		await get_tree().physics_frame


func _swing_frames(ironhorn: IronhornVisual, kind: String) -> void:
	var marks := [["windup", 0.18], ["impact", IronhornAnims.IMPACT_TIME], ["recovery", 0.56]]
	var folder := "/opt/cursor/artifacts/axe-swing-frames"
	DirAccess.make_dir_recursive_absolute(folder)
	var frame_index := 0
	for mark in marks:
		ironhorn.grip.show_frame(kind, float(mark[1]))
		await _frames(3)
		var focus := ironhorn.global_position + Vector3(0, 1.35, 0)
		var body := ironhorn.get_parent() as Node3D
		var forward := -body.global_transform.basis.z
		var right := body.global_transform.basis.x
		var camera := get_viewport().get_camera_3d()
		camera.global_position = focus + forward * 2.4 + right * 1.5 + Vector3(0, 0.35, 0)
		camera.look_at(focus)
		await _shot("ironhorn-axe-%s" % str(mark[0]))
	# Short clip of the whole chop, one picture every 0.05 s.
	var length := IronhornAnims.AXE_SWING_LENGTH
	var step := 0.05
	var time := 0.0
	while time <= length + 0.001:
		ironhorn.grip.show_frame(kind, time)
		await _frames(2)
		await RenderingServer.frame_post_draw
		var image := get_viewport().get_texture().get_image()
		image.save_png("%s/frame_%03d.png" % [folder, frame_index])
		frame_index += 1
		time += step
	ironhorn.grip.clear_preview()
	print("SWING FRAMES %d" % frame_index)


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

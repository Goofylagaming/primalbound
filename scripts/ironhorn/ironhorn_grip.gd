class_name IronhornGrip
extends SkeletonModifier3D
## Layers a saved upper-body pose over idle, walk and run. Legs are left alone.
var combat: AnimationLibrary
var use_staff := false
var staff: Node3D
var swing_name := ""
var swing_time := -1.0
var swing_length := 0.0
var preview_time := -1.0
var hand_span := 0.0
var _step_ready := false

func advance(delta: float) -> void:
	# The melee hit uses the same physics delta. A pinned preview frame does not move.
	if preview_time >= 0.0 or swing_time < 0.0:
		return
	if not _step_ready:
		_step_ready = true
		return
	swing_time += delta
	if swing_time >= swing_length:
		swing_time = -1.0
		swing_name = ""
		_step_ready = false


func _process_modification() -> void:
	var skeleton := get_skeleton()
	if skeleton == null or combat == null:
		return
	var clip_name := "staff_hold" if use_staff else "axe_hold"
	var sample := 0.0
	if preview_time >= 0.0 and swing_name != "":
		clip_name = swing_name
		sample = preview_time
	elif swing_time >= 0.0 and swing_name != "":
		clip_name = swing_name
		sample = swing_time
	var animation := combat.get_animation(clip_name)
	if animation == null:
		return
	_apply(skeleton, animation, sample)
	if use_staff or clip_name.begins_with("staff"):
		_aim_staff(skeleton)


func start_swing(kind: String) -> bool:
	if is_swinging():
		return false
	swing_name = "staff_sweep" if kind == "staff" else "axe_swing"
	if combat == null or combat.get_animation(swing_name) == null:
		swing_name = ""
		return false
	swing_length = combat.get_animation(swing_name).length
	swing_time = 0.0
	_step_ready = false
	return true


func is_swinging() -> bool:
	return swing_time >= 0.0 and swing_time < swing_length


func show_frame(kind: String, time: float) -> void:
	swing_name = "staff_sweep" if kind == "staff" else "axe_swing"
	preview_time = time
	if combat != null and combat.get_animation(swing_name) != null:
		swing_length = combat.get_animation(swing_name).length


func cancel_swing() -> void:
	if preview_time >= 0.0:
		return
	swing_time = -1.0
	swing_name = ""
	_step_ready = false


func clear_preview() -> void:
	preview_time = -1.0
	swing_time = -1.0
	swing_name = ""
	_step_ready = false


func _apply(skeleton: Skeleton3D, animation: Animation, time: float) -> void:
	for track in animation.get_track_count():
		if animation.track_get_type(track) != Animation.TYPE_ROTATION_3D:
			continue
		var bone_name := str(animation.track_get_path(track))
		var index := skeleton.find_bone(bone_name)
		if index < 0:
			continue
		skeleton.set_bone_pose_rotation(index, animation.rotation_track_interpolate(track, time))


func _aim_staff(skeleton: Skeleton3D) -> void:
	if not is_instance_valid(staff) or staff.get_parent() == null:
		return
	var right := _bone(skeleton, "RightHand")
	var left := _bone(skeleton, "LeftHand")
	if right < 0 or left < 0:
		return
	var right_world := skeleton.to_global(skeleton.get_bone_global_pose(right).origin)
	var left_world := skeleton.to_global(skeleton.get_bone_global_pose(left).origin)
	hand_span = right_world.distance_to(left_world)
	var along := left_world - right_world
	if along.length() < 0.2:
		return
	along = along.normalized()
	var long_axis := Vector3(0, 0, 1)
	var mesh_node := staff as MeshInstance3D if staff is MeshInstance3D else null
	if mesh_node == null:
		var meshes := staff.find_children("*", "MeshInstance3D", true, false)
		if not meshes.is_empty():
			mesh_node = meshes[0] as MeshInstance3D
	if mesh_node != null and mesh_node.mesh != null:
		var size := mesh_node.get_aabb().size
		if size.y >= size.x and size.y >= size.z:
			long_axis = Vector3(0, 1, 0)
		elif size.x >= size.y and size.x >= size.z:
			long_axis = Vector3(1, 0, 0)
	var parent := staff.get_parent() as Node3D
	var local_along := (parent.global_transform.basis.inverse() * along).normalized()
	if local_along.length() < 0.001:
		return
	var z := local_along
	var x := z.cross(Vector3.UP)
	if x.length() < 0.01:
		x = z.cross(Vector3.RIGHT)
	x = x.normalized()
	var y := z.cross(x).normalized()
	var aligned := Basis(x, y, z)
	if long_axis.is_equal_approx(Vector3(0, 1, 0)):
		aligned = Basis(x, z, -y)
	elif long_axis.is_equal_approx(Vector3(1, 0, 0)):
		aligned = Basis(z, y, -x)
	var kept := staff.scale
	staff.basis = aligned.scaled(kept)


func _bone(skeleton: Skeleton3D, short_name: String) -> int:
	for prefix in ["mixamorig_", "mixamorig:"]:
		var index := skeleton.find_bone(prefix + short_name)
		if index >= 0:
			return index
	return skeleton.find_bone(short_name)

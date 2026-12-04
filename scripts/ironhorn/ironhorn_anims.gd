class_name IronhornAnims
extends RefCounted
## Original upper-body poses for Ironhorn. Legs stay on the locomotion clips.
const LIBRARY_PATH := "res://assets/ironhorn/animations/ironhorn_combat.tres"
const AXE_SWING_LENGTH := 0.62
const STAFF_SWEEP_LENGTH := 0.66
## Impact sits on the existing melee hit delay (0.32 s) without changing damage.
const IMPACT_TIME := 0.32

const ARM_BONES: Array[String] = [
	"mixamorig_RightShoulder", "mixamorig_RightArm", "mixamorig_RightForeArm", "mixamorig_RightHand",
	"mixamorig_LeftShoulder", "mixamorig_LeftArm", "mixamorig_LeftForeArm", "mixamorig_LeftHand",
	"mixamorig_Spine", "mixamorig_Spine1", "mixamorig_Spine2",
]

static func finger_bones() -> Array[String]:
	var names: Array[String] = []
	for side in ["Right", "Left"]:
		for digit in ["Thumb", "Middle", "Ring", "Pinky"]:
			for joint in [1, 2, 3]:
				names.append("mixamorig_%sHand%s%d" % [side, digit, joint])
	return names


static func _capture_pose(skeleton: Skeleton3D, idle: Dictionary, setup: Callable) -> Dictionary:
	_restore(skeleton, idle)
	setup.call()
	return _snapshot(skeleton)


static func _restore(skeleton: Skeleton3D, pose: Dictionary) -> void:
	for bone_name in pose.keys():
		var index := skeleton.find_bone(str(bone_name))
		if index >= 0:
			skeleton.set_bone_pose_rotation(index, pose[bone_name])


static func _right_hand(skeleton: Skeleton3D, hand_world: Vector3, pole_world: Vector3) -> void:
	pose_arm(skeleton, "Right", hand_world, pole_world)
	curl_fingers(skeleton, "Right", 1.15)


static func _both_hands(skeleton: Skeleton3D, right_world: Vector3, left_world: Vector3) -> void:
	var right_pole := right_world + Vector3.UP * 0.2 + (right_world - left_world).normalized() * 0.1
	var left_pole := left_world + Vector3.UP * 0.15
	pose_arm(skeleton, "Right", right_world, right_pole)
	pose_arm(skeleton, "Left", left_world, left_pole)
	curl_fingers(skeleton, "Right", 1.1)
	curl_fingers(skeleton, "Left", 1.1)


static func _twist(skeleton: Skeleton3D, bone_name: String, yaw: float) -> void:
	var index := skeleton.find_bone(bone_name)
	if index < 0:
		return
	skeleton.set_bone_pose_rotation(index, skeleton.get_bone_pose_rotation(index) * Quaternion(Vector3.UP, yaw))


static func _absolute_keys(keys: Array) -> Animation:
	var animation := Animation.new()
	animation.length = float(keys[keys.size() - 1][0])
	var tracks := {}
	var sample: Dictionary = keys[0][1]
	for bone_name in sample.keys():
		var track := animation.add_track(Animation.TYPE_ROTATION_3D)
		animation.track_set_path(track, NodePath(str(bone_name)))
		animation.track_set_interpolation_type(track, Animation.INTERPOLATION_LINEAR)
		tracks[bone_name] = track
	for key in keys:
		var time := float(key[0])
		var pose: Dictionary = key[1]
		for bone_name in tracks.keys():
			animation.rotation_track_insert_key(int(tracks[bone_name]), time, pose[bone_name])
	return animation


static func pose_arm(skeleton: Skeleton3D, side: String, hand_world: Vector3, pole_world: Vector3) -> void:
	_solve_arm(skeleton, "mixamorig_%sArm" % side, "mixamorig_%sForeArm" % side, "mixamorig_%sHand" % side, hand_world, pole_world)


static func curl_fingers(skeleton: Skeleton3D, side: String, amount: float) -> void:
	for digit in ["Thumb", "Middle", "Ring", "Pinky"]:
		for joint in [1, 2, 3]:
			var index := skeleton.find_bone("mixamorig_%sHand%s%d" % [side, digit, joint])
			if index < 0:
				continue
			var bend := amount * (0.65 if digit == "Thumb" else 1.0)
			skeleton.set_bone_pose_rotation(index, skeleton.get_bone_pose_rotation(index) * Quaternion(Vector3(0, 0, 1), bend))


static func library_from_pose(skeleton: Skeleton3D, clip_name: String) -> AnimationLibrary:
	var library := AnimationLibrary.new()
	var clip := _absolute_clip(skeleton, 0.2)
	for name in ["axe_hold", "axe_swing", "staff_hold", "staff_sweep"]:
		library.add_animation(name, clip if name == clip_name else _absolute_clip(skeleton, 0.2))
	return library


static func _solve_arm(skeleton: Skeleton3D, upper_name: String, fore_name: String, hand_name: String, hand_world: Vector3, pole_world: Vector3) -> void:
	var upper := skeleton.find_bone(upper_name)
	var fore := skeleton.find_bone(fore_name)
	var hand := skeleton.find_bone(hand_name)
	if upper < 0 or fore < 0 or hand < 0:
		return
	var upper_length := skeleton.get_bone_rest(fore).origin.length()
	var fore_length := skeleton.get_bone_rest(hand).origin.length()
	var shoulder := skeleton.get_bone_global_pose(upper).origin
	var target := skeleton.to_local(hand_world)
	var pole := skeleton.to_local(pole_world)
	var reach := target - shoulder
	var direction := reach.normalized()
	var distance := clampf(reach.length(), absf(upper_length - fore_length) + 0.02, upper_length + fore_length - 0.02)
	var cos_shoulder := clampf((upper_length * upper_length + distance * distance - fore_length * fore_length) / (2.0 * upper_length * distance), -1.0, 1.0)
	var along := upper_length * cos_shoulder
	var height := sqrt(maxf(0.0, upper_length * upper_length - along * along))
	var pole_dir := pole - shoulder
	pole_dir -= direction * pole_dir.dot(direction)
	if pole_dir.length() < 0.001:
		pole_dir = Vector3.UP
	var elbow := shoulder + direction * along + pole_dir.normalized() * height
	_aim_y(skeleton, upper, elbow, pole)
	_aim_y(skeleton, fore, target, pole)


static func _aim_y(skeleton: Skeleton3D, bone: int, target_local: Vector3, pole_local: Vector3) -> void:
	var parent := skeleton.get_bone_parent(bone)
	var parent_pose := Transform3D.IDENTITY if parent < 0 else skeleton.get_bone_global_pose(parent)
	var origin := (parent_pose * skeleton.get_bone_rest(bone)).origin
	var direction := target_local - origin
	if direction.length() < 0.001:
		return
	var rest := skeleton.get_bone_rest(bone)
	var local_dir := (rest.basis.inverse() * parent_pose.basis.inverse() * direction).normalized()
	var aim := Quaternion(Vector3.UP, local_dir)
	skeleton.set_bone_pose_rotation(bone, aim)


static func _absolute_clip(skeleton: Skeleton3D, length: float) -> Animation:
	var animation := Animation.new()
	animation.length = length
	var names := ARM_BONES.duplicate()
	names.append_array(finger_bones())
	for bone_name in names:
		var index := skeleton.find_bone(bone_name)
		if index < 0:
			continue
		var track := animation.add_track(Animation.TYPE_ROTATION_3D)
		animation.track_set_path(track, NodePath(str(bone_name)))
		animation.track_set_interpolation_type(track, Animation.INTERPOLATION_LINEAR)
		var rotation := skeleton.get_bone_pose_rotation(index)
		animation.rotation_track_insert_key(track, 0.0, rotation)
		animation.rotation_track_insert_key(track, length, rotation)
	return animation


static func preview(skeleton: Skeleton3D, offsets: Dictionary) -> AnimationLibrary:
	var idle := _snapshot(skeleton)
	var library := AnimationLibrary.new()
	library.add_animation("axe_hold", _pose_clip(idle, offsets, 0.2))
	library.add_animation("axe_swing", _pose_clip(idle, offsets, 0.2))
	library.add_animation("staff_hold", _pose_clip(idle, offsets, 0.2))
	library.add_animation("staff_sweep", _pose_clip(idle, offsets, 0.2))
	return library


static func load_or_bake(skeleton: Skeleton3D) -> AnimationLibrary:
	if ResourceLoader.exists(LIBRARY_PATH):
		var loaded := load(LIBRARY_PATH) as AnimationLibrary
		if loaded != null and loaded.has_animation("axe_hold"):
			return loaded
	return bake_and_save(skeleton)


static func bake_and_save(skeleton: Skeleton3D) -> AnimationLibrary:
	var idle := _snapshot(skeleton)
	# The mesh faces the character's forward. The imported skeleton is turned relative to that.
	var forward := -skeleton.global_transform.basis.z
	var right := skeleton.global_transform.basis.x
	var node: Node = skeleton
	while node != null:
		if node is CharacterBody3D:
			forward = -(node as Node3D).global_transform.basis.z
			right = (node as Node3D).global_transform.basis.x
			break
		node = node.get_parent()
	var chest := skeleton.to_global(skeleton.get_bone_global_pose(skeleton.find_bone("mixamorig_Spine2")).origin)
	var shoulder := skeleton.to_global(skeleton.get_bone_global_pose(skeleton.find_bone("mixamorig_RightArm")).origin)
	var left_shoulder := skeleton.to_global(skeleton.get_bone_global_pose(skeleton.find_bone("mixamorig_LeftArm")).origin)
	var axe_ready := _capture_pose(skeleton, idle, func() -> void:
		_right_hand(skeleton, chest + forward * 0.34 + right * 0.04 + Vector3.UP * 0.06, chest + right * 0.32 + Vector3.UP * 0.42)
	)
	var axe_back := _capture_pose(skeleton, idle, func() -> void:
		_right_hand(skeleton, shoulder + Vector3.UP * 0.62 + forward * 0.22 + right * 0.08, shoulder + forward * 0.05 + Vector3.UP * 0.25)
		_twist(skeleton, "mixamorig_Spine2", -0.4)
	)
	var axe_chop := _capture_pose(skeleton, idle, func() -> void:
		_right_hand(skeleton, chest + forward * 0.48 - right * 0.18 + Vector3.UP * -0.28, chest + forward * 0.1 + Vector3.UP * 0.15)
		_twist(skeleton, "mixamorig_Spine2", 0.5)
	)
	var staff_ready := _capture_pose(skeleton, idle, func() -> void:
		_both_hands(skeleton, shoulder + forward * 0.22 + Vector3.UP * 0.12, left_shoulder + forward * 0.20 + Vector3.UP * -0.22)
	)
	var staff_back := _capture_pose(skeleton, idle, func() -> void:
		_both_hands(skeleton, shoulder + forward * 0.12 + right * 0.16 + Vector3.UP * 0.08, left_shoulder + forward * 0.10 + right * 0.20 + Vector3.UP * -0.16)
		_twist(skeleton, "mixamorig_Spine2", -0.35)
	)
	var staff_across := _capture_pose(skeleton, idle, func() -> void:
		_both_hands(skeleton, shoulder + forward * 0.12 - right * 0.22 + Vector3.UP * 0.06, left_shoulder + forward * 0.16 - right * 0.08 + Vector3.UP * -0.18)
		_twist(skeleton, "mixamorig_Spine2", 0.45)
	)
	_restore(skeleton, idle)
	var library := AnimationLibrary.new()
	library.add_animation("axe_hold", _absolute_keys([[0.0, axe_ready], [0.2, axe_ready]]))
	library.add_animation("axe_swing", _absolute_keys([
		[0.0, axe_ready],
		[0.18, axe_back],
		[IMPACT_TIME, axe_chop],
		[AXE_SWING_LENGTH, axe_ready],
	]))
	library.add_animation("staff_hold", _absolute_keys([[0.0, staff_ready], [0.2, staff_ready]]))
	library.add_animation("staff_sweep", _absolute_keys([
		[0.0, staff_ready],
		[0.16, staff_back],
		[IMPACT_TIME, staff_across],
		[STAFF_SWEEP_LENGTH, staff_ready],
	]))
	DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path("res://assets/ironhorn/animations"))
	var error := ResourceSaver.save(library, LIBRARY_PATH)
	if error != OK:
		push_warning("Could not save Ironhorn combat clips: %s" % error)
	return library


static func _snapshot(skeleton: Skeleton3D) -> Dictionary:
	var pose := {}
	var names := ARM_BONES.duplicate()
	names.append_array(finger_bones())
	for bone_name in names:
		var index := skeleton.find_bone(bone_name)
		if index >= 0:
			pose[bone_name] = skeleton.get_bone_pose_rotation(index)
	return pose


static func _local(x: float, y: float, z: float) -> Quaternion:
	return Quaternion(Vector3(1, 0, 0), x) * Quaternion(Vector3(0, 1, 0), y) * Quaternion(Vector3(0, 0, 1), z)


static func _curl(amount: float) -> Quaternion:
	return Quaternion(Vector3(1, 0, 0), amount)


static func _axe_hold() -> Dictionary:
	return {
		"mixamorig_RightShoulder": _local(0.15, 0.0, -0.25),
		"mixamorig_RightArm": _local(-1.15, 0.35, -0.55),
		"mixamorig_RightForeArm": _local(-1.15, 0.1, 0.0),
		"mixamorig_RightHand": _local(0.35, 0.9, 0.45),
		"mixamorig_Spine2": _local(0.08, -0.12, 0.0),
		"_fingers_right": _curl(1.15),
		"_thumb_right": _curl(0.7),
	}


static func _axe_windup() -> Dictionary:
	return {
		"mixamorig_RightShoulder": _local(0.35, -0.2, -0.1),
		"mixamorig_RightArm": _local(-2.15, -0.55, 0.35),
		"mixamorig_RightForeArm": _local(-1.7, 0.0, 0.15),
		"mixamorig_RightHand": _local(0.2, 0.4, 0.2),
		"mixamorig_Spine2": _local(0.05, -0.45, 0.0),
		"mixamorig_Spine1": _local(0.0, -0.2, 0.0),
		"_fingers_right": _curl(1.2),
		"_thumb_right": _curl(0.75),
	}


static func _axe_impact() -> Dictionary:
	return {
		"mixamorig_RightShoulder": _local(-0.1, 0.15, -0.35),
		"mixamorig_RightArm": _local(-0.35, 0.85, -1.25),
		"mixamorig_RightForeArm": _local(-0.35, 0.05, -0.1),
		"mixamorig_RightHand": _local(0.5, 1.1, 0.2),
		"mixamorig_Spine2": _local(0.12, 0.55, 0.0),
		"mixamorig_Spine1": _local(0.05, 0.25, 0.0),
		"_fingers_right": _curl(1.2),
		"_thumb_right": _curl(0.75),
	}


static func _staff_hold() -> Dictionary:
	return {
		"mixamorig_RightShoulder": _local(0.2, 0.05, -0.2),
		"mixamorig_RightArm": _local(-1.05, 0.55, -0.35),
		"mixamorig_RightForeArm": _local(-1.05, 0.15, 0.1),
		"mixamorig_RightHand": _local(0.4, 0.7, 0.35),
		"mixamorig_LeftShoulder": _local(0.15, -0.05, 0.2),
		"mixamorig_LeftArm": _local(-0.85, -0.15, 0.45),
		"mixamorig_LeftForeArm": _local(-0.95, -0.1, -0.05),
		"mixamorig_LeftHand": _local(0.35, -0.55, -0.3),
		"mixamorig_Spine2": _local(0.06, -0.08, 0.0),
		"_fingers_right": _curl(1.1),
		"_thumb_right": _curl(0.65),
		"_fingers_left": _curl(1.1),
		"_thumb_left": _curl(0.65),
	}


static func _staff_windup() -> Dictionary:
	var pose := _staff_hold()
	pose["mixamorig_RightArm"] = _local(-1.2, -0.15, -0.2)
	pose["mixamorig_LeftArm"] = _local(-1.15, -0.85, 0.25)
	pose["mixamorig_Spine2"] = _local(0.05, -0.4, 0.0)
	pose["mixamorig_Spine1"] = _local(0.0, -0.18, 0.0)
	return pose


static func _staff_impact() -> Dictionary:
	var pose := _staff_hold()
	pose["mixamorig_RightArm"] = _local(-0.85, 1.15, -0.55)
	pose["mixamorig_LeftArm"] = _local(-0.7, 0.55, 0.7)
	pose["mixamorig_Spine2"] = _local(0.08, 0.5, 0.0)
	pose["mixamorig_Spine1"] = _local(0.04, 0.22, 0.0)
	return pose


static func _pose_clip(idle: Dictionary, offsets: Dictionary, length: float) -> Animation:
	return _keyed_clip(idle, [[0.0, offsets], [length, offsets]])


static func _keyed_clip(idle: Dictionary, keys: Array) -> Animation:
	var animation := Animation.new()
	animation.length = float(keys[keys.size() - 1][0])
	var tracks := {}
	for bone_name in idle.keys():
		var track := animation.add_track(Animation.TYPE_ROTATION_3D)
		animation.track_set_path(track, NodePath(str(bone_name)))
		animation.track_set_interpolation_type(track, Animation.INTERPOLATION_LINEAR)
		tracks[bone_name] = track
	for key in keys:
		var time := float(key[0])
		var offsets: Dictionary = key[1]
		for bone_name in idle.keys():
			var rotation: Quaternion = idle[bone_name]
			rotation = rotation * _offset_for(bone_name, offsets)
			animation.rotation_track_insert_key(int(tracks[bone_name]), time, rotation)
	return animation


static func _offset_for(bone_name: String, offsets: Dictionary) -> Quaternion:
	if offsets.has(bone_name):
		return offsets[bone_name]
	if bone_name.contains("RightHandThumb") and offsets.has("_thumb_right"):
		return offsets["_thumb_right"]
	if bone_name.contains("LeftHandThumb") and offsets.has("_thumb_left"):
		return offsets["_thumb_left"]
	if bone_name.contains("RightHand") and offsets.has("_fingers_right") and not bone_name.ends_with("RightHand"):
		return offsets["_fingers_right"]
	if bone_name.contains("LeftHand") and offsets.has("_fingers_left") and not bone_name.ends_with("LeftHand"):
		return offsets["_fingers_left"]
	return Quaternion.IDENTITY

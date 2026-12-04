class_name IronhornGrip
extends SkeletonModifier3D
## Keeps Ironhorn's fist closed on the axe, and holds the staff pose across the body.
var hold_rotations: Dictionary = {}
var use_staff := false
var curl_radians := 1.05

func _process_modification() -> void:
	var skeleton := get_skeleton()
	if skeleton == null:
		return
	if use_staff and not hold_rotations.is_empty():
		for bone_name in hold_rotations.keys():
			var index := skeleton.find_bone(str(bone_name))
			if index >= 0:
				skeleton.set_bone_pose_rotation(index, hold_rotations[bone_name])
		return
	_curl_side(skeleton, "Right")


func _bone(skeleton: Skeleton3D, short_name: String) -> int:
	for prefix in ["mixamorig:", "mixamorig_"]:
		var index := skeleton.find_bone(prefix + short_name)
		if index >= 0:
			return index
	return skeleton.find_bone(short_name)


func _curl_side(skeleton: Skeleton3D, side: String) -> void:
	for digit in ["Thumb", "Middle", "Ring", "Pinky"]:
		for joint in [1, 2, 3]:
			var index := _bone(skeleton, "%sHand%s%d" % [side, digit, joint])
			if index < 0:
				continue
			var amount := curl_radians * (0.62 if digit == "Thumb" else 1.0)
			var curl := Quaternion(Vector3(1, 0, 0), amount)
			skeleton.set_bone_pose_rotation(index, skeleton.get_bone_pose_rotation(index) * curl)

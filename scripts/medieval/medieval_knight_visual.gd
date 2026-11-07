class_name MedievalKnightVisual
extends GearVisual

var medieval_body_mounts: Array[BoneAttachment3D] = []
var medieval_kit_mounts: Array[BoneAttachment3D] = []
var medieval_palette: Dictionary = {}
var medieval_unit_type: String = "infantry"
var medieval_is_lord: bool = false
var loadout_driven: bool = false
var medieval_root: Node3D

func configure(role: String, tint_override: Color = Color.WHITE) -> void:
	super.configure(role, tint_override)
	if role != "human":
		return
	_hide_primalbound_meshes()
	_build_medieval_body()

func configure_medieval(side: String, unit_type: String, lord: bool = false, use_player_loadout: bool = false) -> void:
	medieval_unit_type = unit_type
	medieval_is_lord = lord
	loadout_driven = use_player_loadout
	medieval_palette = _palette(side)
	_rebuild_body_palette()
	_rebuild_unit_kit()

func _palette(side: String) -> Dictionary:
	if side == "ashcombe":
		return {
			"cloth": Color("7f3038"),
			"cloth_dark": Color("4f2027"),
			"cream": Color("d7c5a5"),
			"leather": Color("533827"),
			"leather_dark": Color("2f2119"),
			"metal": Color("9b9b98"),
			"metal_dark": Color("55575b"),
			"trim": Color("b78a4f"),
			"skin": Color("b88768")
		}
	return {
		"cloth": Color("365b86"),
		"cloth_dark": Color("233d5c"),
		"cream": Color("ded0b5"),
		"leather": Color("5a3c27"),
		"leather_dark": Color("332419"),
		"metal": Color("a8afb4"),
		"metal_dark": Color("5c6268"),
		"trim": Color("c09a58"),
		"skin": Color("bd8d6e")
	}

func _hide_primalbound_meshes() -> void:
	if not is_instance_valid(model):
		return
	for child in model.find_children("*", "MeshInstance3D", true, false):
		(child as MeshInstance3D).hide()

func _body_mount(bone: String) -> Node3D:
	if not is_instance_valid(skeleton):
		return self
	var index: int = skeleton.find_bone(bone)
	if index < 0:
		return self
	var attachment := BoneAttachment3D.new()
	attachment.name = "HVBody_" + bone.replace(".", "_")
	attachment.bone_name = bone
	skeleton.add_child(attachment)
	medieval_body_mounts.append(attachment)
	var root := Node3D.new()
	attachment.add_child(root)
	root.basis = skeleton.get_bone_global_rest(index).basis.inverse()
	return root

func _kit_mount(bone: String, rest_axes: bool = true) -> Node3D:
	if not is_instance_valid(skeleton):
		return self
	var index: int = skeleton.find_bone(bone)
	if index < 0:
		return self
	var attachment := BoneAttachment3D.new()
	attachment.name = "HVKit_" + bone.replace(".", "_")
	attachment.bone_name = bone
	skeleton.add_child(attachment)
	medieval_kit_mounts.append(attachment)
	var root := Node3D.new()
	attachment.add_child(root)
	if rest_axes:
		root.basis = skeleton.get_bone_global_rest(index).basis.inverse()
	return root

func _clear_body() -> void:
	for attachment in medieval_body_mounts:
		if is_instance_valid(attachment):
			attachment.free()
	medieval_body_mounts.clear()
	if is_instance_valid(medieval_root):
		medieval_root.free()
	medieval_root = null

func _clear_kit() -> void:
	for attachment in medieval_kit_mounts:
		if is_instance_valid(attachment):
			attachment.free()
	medieval_kit_mounts.clear()

func _build_medieval_body() -> void:
	if medieval_palette.is_empty():
		medieval_palette = _palette("player")
	_clear_body()

	var skin: Color = medieval_palette.skin
	var cloth: Color = medieval_palette.cloth
	var cloth_dark: Color = medieval_palette.cloth_dark
	var cream: Color = medieval_palette.cream
	var leather: Color = medieval_palette.leather
	var leather_dark: Color = medieval_palette.leather_dark
	var metal: Color = medieval_palette.metal

	var chest_root := _body_mount("chest")
	_box(chest_root, Vector3(0, -0.12, 0), Vector3(0.72, 0.72, 0.46), cloth_dark)
	_box(chest_root, Vector3(0, -0.13, 0.255), Vector3(0.60, 0.68, 0.055), cloth)
	_box(chest_root, Vector3(0, -0.68, 0.26), Vector3(0.58, 0.56, 0.06), cloth)
	_box(chest_root, Vector3(0, -0.39, 0.30), Vector3(0.66, 0.10, 0.075), leather)
	_box(chest_root, Vector3(0, -0.11, 0.315), Vector3(0.07, 0.57, 0.04), cream)
	_box(chest_root, Vector3(0, -0.66, 0.315), Vector3(0.46, 0.07, 0.04), cream)
	_box(chest_root, Vector3(0, -0.18, -0.27), Vector3(0.68, 0.76, 0.05), cloth_dark)

	for side in ["l", "r"]:
		var upper := _body_mount("upperarm." + side)
		_cylinder(upper, Vector3(0, 0.02, 0), 0.13, 0.48, cloth_dark)
		var fore := _body_mount("lowerarm." + side)
		_cylinder(fore, Vector3(0, 0.10, 0), 0.115, 0.42, leather)
		_box(fore, Vector3(0, 0.18, 0), Vector3(0.25, 0.20, 0.26), metal, true)

	for side in ["l", "r"]:
		var thigh := _body_mount("upperleg." + side)
		_cylinder(thigh, Vector3(0, -0.02, 0), 0.15, 0.58, cloth_dark)
		var shin := _body_mount("lowerleg." + side)
		_cylinder(shin, Vector3(0, 0.04, 0), 0.13, 0.48, Color("4d4035"))
		var foot := _body_mount("foot." + side)
		_box(foot, Vector3(0, -0.04, 0.07), Vector3(0.32, 0.18, 0.43), leather_dark)

	var head_root := _body_mount("head")
	var face := MeshInstance3D.new()
	var face_mesh := SphereMesh.new()
	face_mesh.radius = 0.235
	face_mesh.height = 0.40
	face_mesh.radial_segments = 8
	face_mesh.rings = 4
	face.mesh = face_mesh
	face.position = Vector3(0, 0.46, 0)
	face.material_override = _material(skin)
	head_root.add_child(face)
	_box(head_root, Vector3(0, 0.30, -0.03), Vector3(0.14, 0.09, 0.20), skin.darkened(0.06))

func _rebuild_body_palette() -> void:
	_build_medieval_body()

func _rebuild_unit_kit() -> void:
	_clear_kit()
	if loadout_driven:
		_add_lord_mantle()
		return
	match medieval_unit_type:
		"archer":
			_add_hood()
			_add_bow()
			_add_quiver()
		"cavalry":
			_add_great_helm(medieval_is_lord)
			_add_lance()
			_add_round_shield()
		_:
			if medieval_is_lord:
				_add_great_helm(true)
				_add_lord_mantle()
				_add_longsword()
				_add_heater_shield()
			else:
				_add_kettle_helm()
				_add_arming_sword()
				_add_heater_shield()

func _add_kettle_helm() -> void:
	var root := _kit_mount("head")
	var metal: Color = medieval_palette.metal
	var dark: Color = medieval_palette.metal_dark
	var crown := _cylinder(root, Vector3(0, 0.62, 0), 0.30, 0.34, metal)
	var brim := _cylinder(root, Vector3(0, 0.43, 0), 0.43, 0.07, dark)
	crown.material_override = _material(metal, true)
	brim.material_override = _material(dark, true)

func _add_great_helm(plume: bool = false) -> void:
	var root := _kit_mount("head")
	var metal: Color = medieval_palette.metal
	var dark: Color = medieval_palette.metal_dark
	_box(root, Vector3(0, 0.58, 0), Vector3(0.62, 0.62, 0.58), metal, true)
	_box(root, Vector3(0, 0.58, 0.31), Vector3(0.58, 0.12, 0.055), dark, true)
	for x_value in [-0.18, 0.0, 0.18]:
		_box(root, Vector3(float(x_value), 0.45, 0.315), Vector3(0.035, 0.15, 0.035), dark, true)
	if plume:
		var cloth: Color = medieval_palette.cloth
		for index in range(4):
			var plume_piece := _box(root, Vector3(0, 0.96 + float(index) * 0.09, -0.05 - float(index) * 0.08), Vector3(0.10, 0.22, 0.34), cloth)
			plume_piece.rotation.x = -0.25 * float(index)

func _add_hood() -> void:
	var root := _kit_mount("head")
	var hood: Color = Color("4f5440") if medieval_palette.cloth.b > medieval_palette.cloth.r else Color("553438")
	var hood_mesh := MeshInstance3D.new()
	var sphere := SphereMesh.new()
	sphere.radius = 0.34
	sphere.height = 0.54
	sphere.radial_segments = 8
	sphere.rings = 4
	hood_mesh.mesh = sphere
	hood_mesh.position = Vector3(0, 0.49, -0.03)
	hood_mesh.material_override = _material(hood)
	root.add_child(hood_mesh)
	_box(root, Vector3(0, 0.22, -0.02), Vector3(0.70, 0.16, 0.55), hood.darkened(0.08))

func _weapon_root(side: String = "r") -> Node3D:
	return _kit_mount("handslot." + side, false)

func _add_arming_sword() -> void:
	var root := _weapon_root("r")
	var steel: Color = medieval_palette.metal
	var trim: Color = medieval_palette.trim
	_cylinder(root, Vector3(0, -0.08, 0), 0.045, 0.30, medieval_palette.leather_dark)
	_box(root, Vector3(0, 0.12, 0), Vector3(0.38, 0.055, 0.10), trim, true)
	_box(root, Vector3(0, 0.57, 0), Vector3(0.105, 0.90, 0.045), steel, true)
	_box(root, Vector3(0, -0.25, 0), Vector3(0.10, 0.10, 0.10), trim, true)

func _add_longsword() -> void:
	var root := _weapon_root("r")
	var steel: Color = medieval_palette.metal
	var trim: Color = medieval_palette.trim
	_cylinder(root, Vector3(0, -0.10, 0), 0.05, 0.38, medieval_palette.leather_dark)
	_box(root, Vector3(0, 0.13, 0), Vector3(0.48, 0.065, 0.11), trim, true)
	_box(root, Vector3(0, 0.72, 0), Vector3(0.12, 1.18, 0.05), steel, true)
	_box(root, Vector3(0, -0.31, 0), Vector3(0.12, 0.11, 0.12), trim, true)

func _add_lance() -> void:
	var root := _weapon_root("r")
	var shaft := _cylinder(root, Vector3(0, 0.72, 0), 0.038, 2.6, Color("62452e"))
	var tip := MeshInstance3D.new()
	var prism := PrismMesh.new()
	prism.size = Vector3(0.20, 0.46, 0.10)
	tip.mesh = prism
	tip.position = Vector3(0, 2.18, 0)
	tip.material_override = _material(medieval_palette.metal, true)
	root.add_child(tip)
	shaft.rotation.z = 0.0

func _add_bow() -> void:
	var root := _weapon_root("r")
	var wood: Color = Color("6b452b")
	for sign_value in [-1.0, 1.0]:
		var limb := _box(root, Vector3(0.10, float(sign_value) * 0.34, 0), Vector3(0.055, 0.72, 0.07), wood)
		limb.rotation.z = -float(sign_value) * 0.30
	_box(root, Vector3(-0.10, 0, 0), Vector3(0.018, 1.42, 0.018), medieval_palette.cream)
	_box(root, Vector3(0, 0, 0), Vector3(0.10, 0.22, 0.11), medieval_palette.leather)

func _add_quiver() -> void:
	var root := _kit_mount("chest")
	_box(root, Vector3(0.34, -0.10, -0.45), Vector3(0.24, 0.68, 0.22), medieval_palette.leather_dark)
	for x_value in [0.27, 0.34, 0.41]:
		var arrow := _cylinder(root, Vector3(float(x_value), 0.28, -0.45), 0.018, 0.46, Color("6a482e"))
		arrow.rotation.z = 0.05

func _heater_shield_mesh() -> ArrayMesh:
	var vertices := PackedVector3Array([
		Vector3(-0.38, 0.45, 0),
		Vector3(0.38, 0.45, 0),
		Vector3(0.38, -0.08, 0),
		Vector3(0, -0.56, 0),
		Vector3(-0.38, -0.08, 0)
	])
	var indices := PackedInt32Array([0, 1, 2, 0, 2, 4, 2, 3, 4])
	var normals := PackedVector3Array()
	for _index in range(vertices.size()):
		normals.append(Vector3(0, 0, 1))
	var arrays := []
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX] = vertices
	arrays[Mesh.ARRAY_INDEX] = indices
	arrays[Mesh.ARRAY_NORMAL] = normals
	var mesh := ArrayMesh.new()
	mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arrays)
	return mesh

func _add_heater_shield() -> void:
	var root := _weapon_root("l")
	var shield := MeshInstance3D.new()
	shield.mesh = _heater_shield_mesh()
	shield.position = Vector3(0, 0.20, -0.08)
	shield.scale = Vector3(1.0, 1.0, 1.0)
	var mat := _material(medieval_palette.cloth)
	mat.cull_mode = BaseMaterial3D.CULL_DISABLED
	shield.material_override = mat
	root.add_child(shield)
	_box(root, Vector3(0, 0.18, -0.10), Vector3(0.08, 0.62, 0.045), medieval_palette.trim, true)
	_box(root, Vector3(0, 0.26, -0.11), Vector3(0.48, 0.07, 0.04), medieval_palette.cream)

func _add_round_shield() -> void:
	var root := _weapon_root("l")
	var disk := _cylinder(root, Vector3(0, 0.20, -0.05), 0.36, 0.08, medieval_palette.cloth)
	disk.rotation.x = PI / 2.0
	disk.material_override = _material(medieval_palette.cloth)
	var boss := _cylinder(root, Vector3(0, 0.20, -0.10), 0.11, 0.10, medieval_palette.metal)
	boss.rotation.x = PI / 2.0
	boss.material_override = _material(medieval_palette.metal, true)

func _add_lord_mantle() -> void:
	var root := _kit_mount("chest")
	var cloak: Color = medieval_palette.cloth_dark
	_box(root, Vector3(0, -0.18, -0.38), Vector3(0.86, 1.20, 0.06), cloak)
	_box(root, Vector3(-0.32, 0.18, 0.34), Vector3(0.24, 0.17, 0.13), medieval_palette.cream)
	_box(root, Vector3(0.32, 0.18, 0.34), Vector3(0.24, 0.17, 0.13), medieval_palette.cream)
	_cylinder(root, Vector3(-0.31, 0.19, 0.42), 0.075, 0.06, medieval_palette.trim).rotation.x = PI / 2.0
	_cylinder(root, Vector3(0.31, 0.19, 0.42), 0.075, 0.06, medieval_palette.trim).rotation.x = PI / 2.0

func apply_loadout(value: Dictionary) -> void:
	super.apply_loadout(value)
	_hide_primalbound_meshes()

func _build_profile_hair() -> void:
	pass

func _refresh_profile_hair() -> void:
	pass

class_name MedievalHorseVisual
extends Node3D

var faction: String = "player"
var armoured: bool = false

func setup(side: String = "player", use_armour: bool = false) -> void:
	faction = side
	armoured = use_armour
	for child in get_children():
		child.free()
	_build()

func _material(color: Color, metal: bool = false) -> StandardMaterial3D:
	var mat := StandardMaterial3D.new()
	mat.albedo_color = color
	mat.roughness = 0.48 if metal else 0.88
	mat.metallic = 0.55 if metal else 0.0
	return mat

func _box(name_value: String, position: Vector3, size: Vector3, color: Color, metal: bool = false) -> MeshInstance3D:
	var mesh_instance := MeshInstance3D.new()
	mesh_instance.name = name_value
	var mesh := BoxMesh.new()
	mesh.size = size
	mesh_instance.mesh = mesh
	mesh_instance.position = position
	mesh_instance.material_override = _material(color, metal)
	add_child(mesh_instance)
	return mesh_instance

func _ellipsoid(name_value: String, position: Vector3, scale_value: Vector3, color: Color) -> MeshInstance3D:
	var mesh_instance := MeshInstance3D.new()
	mesh_instance.name = name_value
	var mesh := SphereMesh.new()
	mesh.radius = 0.5
	mesh.height = 1.0
	mesh.radial_segments = 8
	mesh.rings = 4
	mesh_instance.mesh = mesh
	mesh_instance.position = position
	mesh_instance.scale = scale_value
	mesh_instance.material_override = _material(color)
	add_child(mesh_instance)
	return mesh_instance

func _build() -> void:
	var coat := Color("745039") if faction == "player" else Color("5f4034")
	var dark := Color("34251d")
	var leather := Color("4e3322")
	var cloth := Color("365b86") if faction == "player" else Color("7f3038")
	var cream := Color("ded0b5")
	var metal := Color("9da4a8")

	_ellipsoid("HorseBody", Vector3(0, 1.02, 0), Vector3(1.02, 0.82, 1.65), coat)
	var neck := _ellipsoid("HorseNeck", Vector3(0, 1.55, -0.58), Vector3(0.55, 0.85, 0.58), coat)
	neck.rotation.x = -0.28
	_ellipsoid("HorseHead", Vector3(0, 1.92, -0.92), Vector3(0.55, 0.48, 0.72), coat.lightened(0.04))
	_ellipsoid("HorseMuzzle", Vector3(0, 1.78, -1.20), Vector3(0.48, 0.32, 0.52), coat.darkened(0.03))

	for x_value in [-0.34, 0.34]:
		for z_value in [-0.54, 0.52]:
			_box("HorseLeg", Vector3(float(x_value), 0.42, float(z_value)), Vector3(0.18, 0.92, 0.18), coat.darkened(0.07))
			_box("Hoof", Vector3(float(x_value), 0.03, float(z_value) - 0.04), Vector3(0.24, 0.14, 0.34), dark)

	for index in range(5):
		_box("Mane", Vector3(0, 1.95 - float(index) * 0.17, -0.58 + float(index) * 0.13), Vector3(0.10, 0.28, 0.20), dark)
	for index in range(4):
		var tail_piece := _box("Tail", Vector3(0, 1.05 - float(index) * 0.16, 0.94 + float(index) * 0.13), Vector3(0.12, 0.34, 0.20), dark)
		tail_piece.rotation.x = 0.22 * float(index)

	_box("SaddleBlanket", Vector3(0, 1.40, 0.03), Vector3(0.88, 0.10, 1.10), cloth)
	_box("Saddle", Vector3(0, 1.51, 0.02), Vector3(0.62, 0.18, 0.78), leather)
	_box("BreastStrap", Vector3(0, 1.12, -0.70), Vector3(0.78, 0.08, 0.10), leather)
	_box("Bridle", Vector3(0, 1.95, -1.13), Vector3(0.60, 0.06, 0.08), leather)
	_box("CaparisonLeft", Vector3(-0.48, 1.03, 0.10), Vector3(0.07, 0.88, 1.36), cloth)
	_box("CaparisonRight", Vector3(0.48, 1.03, 0.10), Vector3(0.07, 0.88, 1.36), cloth)
	_box("CaparisonTrimLeft", Vector3(-0.525, 0.67, 0.10), Vector3(0.035, 0.08, 1.38), cream)
	_box("CaparisonTrimRight", Vector3(0.525, 0.67, 0.10), Vector3(0.035, 0.08, 1.38), cream)

	if armoured:
		_box("Chamfron", Vector3(0, 1.97, -1.16), Vector3(0.48, 0.28, 0.10), metal, true)
		_box("ChestPlate", Vector3(0, 1.20, -0.78), Vector3(0.72, 0.45, 0.10), metal, true)

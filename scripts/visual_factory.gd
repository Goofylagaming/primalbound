class_name VisualFactory
extends RefCounted

static func add_box(parent: Node3D, node_name: String, size: Vector3, position: Vector3, color: Color, rotation_degrees: Vector3 = Vector3.ZERO) -> MeshInstance3D:
	var mesh := BoxMesh.new()
	mesh.size = size
	var instance := MeshInstance3D.new()
	instance.name = node_name
	instance.mesh = mesh
	instance.material_override = PrimalPalette.material(color)
	instance.position = position
	instance.rotation_degrees = rotation_degrees
	parent.add_child(instance)
	return instance

static func add_cylinder(parent: Node3D, node_name: String, radius: float, height: float, position: Vector3, color: Color, rotation_degrees: Vector3 = Vector3.ZERO) -> MeshInstance3D:
	var mesh := CylinderMesh.new()
	mesh.top_radius = radius
	mesh.bottom_radius = radius
	mesh.height = height
	var instance := MeshInstance3D.new()
	instance.name = node_name
	instance.mesh = mesh
	instance.material_override = PrimalPalette.material(color)
	instance.position = position
	instance.rotation_degrees = rotation_degrees
	parent.add_child(instance)
	return instance

static func add_sphere(parent: Node3D, node_name: String, radius: float, position: Vector3, color: Color, scale_value: Vector3 = Vector3.ONE, emission: bool = false) -> MeshInstance3D:
	var mesh := SphereMesh.new()
	mesh.radius = radius
	mesh.height = radius * 2.0
	var instance := MeshInstance3D.new()
	instance.name = node_name
	instance.mesh = mesh
	var glow := Color(color.r, color.g, color.b, 1.0) if emission else Color(0, 0, 0, 0)
	instance.material_override = PrimalPalette.material(color, 0.72, glow)
	instance.position = position
	instance.scale = scale_value
	parent.add_child(instance)
	return instance

static func add_capsule(parent: Node3D, node_name: String, radius: float, height: float, position: Vector3, color: Color, rotation_degrees: Vector3 = Vector3.ZERO) -> MeshInstance3D:
	var mesh := CapsuleMesh.new()
	mesh.radius = radius
	mesh.height = height
	var instance := MeshInstance3D.new()
	instance.name = node_name
	instance.mesh = mesh
	instance.material_override = PrimalPalette.material(color)
	instance.position = position
	instance.rotation_degrees = rotation_degrees
	parent.add_child(instance)
	return instance

static func add_static_box(parent: Node3D, node_name: String, size: Vector3, position: Vector3, color: Color, collision_layer: int = 1) -> StaticBody3D:
	var body := StaticBody3D.new()
	body.name = node_name
	body.collision_layer = collision_layer
	body.collision_mask = 0
	body.position = position
	parent.add_child(body)

	var mesh := BoxMesh.new()
	mesh.size = size
	var instance := MeshInstance3D.new()
	instance.name = "Visual"
	instance.mesh = mesh
	instance.material_override = PrimalPalette.material(color)
	body.add_child(instance)

	var shape := BoxShape3D.new()
	shape.size = size
	var collision := CollisionShape3D.new()
	collision.name = "Collision"
	collision.shape = shape
	body.add_child(collision)
	return body

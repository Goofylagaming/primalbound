class_name MosswatchDressing
extends RefCounted
## Seeded Quaternius props around Mosswatch, plus camp gear in the Sanctuary courtyard.
const SEED := 36711
const TREES := ["CommonTree_1", "CommonTree_2", "PineTree_1"]
const ROCKS := ["Rock_1", "Rock_Moss_1"]
const GRASSES := ["Grass", "Grass_Short"]

static func add(world: Node) -> void:
	var scenery: Node3D = world.get("scenery") as Node3D
	if scenery == null:
		return
	var existing := scenery.get_node_or_null("MosswatchNatureRing")
	if existing:
		existing.free()
	var root := Node3D.new()
	root.name = "MosswatchNatureRing"
	scenery.add_child(root)
	var rng := RandomNumberGenerator.new()
	rng.seed = SEED
	_nature_ring(root, rng)
	_courtyard_props(root)


static func _nature_ring(root: Node3D, rng: RandomNumberGenerator) -> void:
	# A frame just outside the town, courtyards and roads, not a circle through them.
	var points: Array[Vector2] = []
	for index in range(14):
		points.append(Vector2(rng.randf_range(-2.0, 8.0), -28.0 + float(index) * 7.2))
	for index in range(12):
		points.append(Vector2(-78.0 + float(index) * 7.0, rng.randf_range(-40.0, -32.0)))
	for index in range(6):
		points.append(Vector2(rng.randf_range(12.0, 28.0), rng.randf_range(48.0, 72.0)))
	var trees := 0
	var rocks := 0
	for point in points:
		if not _nature_point_clear(point, 4.5):
			continue
		if trees < 16 and (trees + rocks) % 3 != 2:
			var kind: String = TREES[trees % TREES.size()]
			var node := _instance("res://assets/nature/%s.glb" % kind, root, "NatureTree")
			if node == null:
				continue
			var target := rng.randf_range(4.4, 6.8)
			node.scale = Vector3.ONE * (target / _height(node))
			node.position = Vector3(point.x, 0.0, point.y)
			node.rotation.y = rng.randf() * TAU
			trees += 1
		elif rocks < 10:
			var kind: String = ROCKS[rocks % ROCKS.size()]
			var node := _instance("res://assets/nature/%s.glb" % kind, root, "NatureRock")
			if node == null:
				continue
			var target := rng.randf_range(0.8, 1.7)
			node.scale = Vector3.ONE * (target / _height(node))
			node.position = Vector3(point.x, 0.0, point.y)
			node.rotation.y = rng.randf() * TAU
			rocks += 1
	_grass(root, rng, Vector2(-20.0, 20.0))


static func _grass(root: Node3D, rng: RandomNumberGenerator, center: Vector2) -> void:
	var meshes: Array[Mesh] = []
	for kind in GRASSES:
		var mesh := _source_mesh("res://assets/nature/%s.glb" % kind)
		if mesh != null:
			meshes.append(mesh)
	if meshes.is_empty():
		return
	var holder := Node3D.new()
	holder.name = "GrassTufts"
	root.add_child(holder)
	for mesh in meshes:
		var multi := MultiMesh.new()
		multi.transform_format = MultiMesh.TRANSFORM_3D
		multi.mesh = mesh
		multi.instance_count = 40
		var written := 0
		var attempts := 0
		while written < multi.instance_count and attempts < 400:
			attempts += 1
			var point := Vector2(rng.randf_range(-10.0, 36.0), rng.randf_range(-46.0, 78.0))
			if not _nature_point_clear(point, 3.2):
				continue
			var height := _mesh_height(mesh)
			var scale := rng.randf_range(0.35, 0.75) / maxf(height, 0.01)
			var basis := Basis(Vector3.UP, rng.randf() * TAU).scaled(Vector3.ONE * scale)
			multi.set_instance_transform(written, Transform3D(basis, Vector3(point.x, 0.02, point.y)))
			written += 1
		multi.visible_instance_count = written
		var node := MultiMeshInstance3D.new()
		node.multimesh = multi
		node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		holder.add_child(node)


static func _courtyard_props(root: Node3D) -> void:
	# Sanctuary Lodge courtyard is centred on (-66, 52). Keep the middle clear.
	_prop(root, "chest", Vector3(-68.2, 0.03, 54.0), 0.4)
	var bedroll := _prop(root, "bedroll", Vector3(-66.3, 0.08, 50.7), -0.35)
	if bedroll != null:
		bedroll.rotation.x = PI / 2.0
	_prop(root, "camp_stool", Vector3(-67.15, 0.03, 52.55), 0.7)


static func _prop(root: Node3D, kind: String, pos: Vector3, yaw: float) -> Node3D:
	var node := _instance("res://assets/camp_props/%s.glb" % kind, root, kind.capitalize())
	if node == null:
		return null
	node.position = pos
	node.rotation.y = yaw
	return node


static func _instance(path: String, parent: Node, node_name: String) -> Node3D:
	var packed := load(path) as PackedScene
	if packed == null:
		push_warning("Missing scenery model " + path)
		return null
	var node := packed.instantiate() as Node3D
	if node == null:
		return null
	node.name = node_name
	parent.add_child(node)
	_flatten(node)
	return node


static func _source_mesh(path: String) -> Mesh:
	var packed := load(path) as PackedScene
	if packed == null:
		return null
	var node := packed.instantiate()
	var meshes := node.find_children("*", "MeshInstance3D", true, false)
	var mesh: Mesh = null
	if not meshes.is_empty():
		mesh = (meshes[0] as MeshInstance3D).mesh
	node.free()
	return mesh


static func _height(node: Node3D) -> float:
	var meshes := node.find_children("*", "MeshInstance3D", true, false)
	if meshes.is_empty():
		return 1.0
	var mesh := (meshes[0] as MeshInstance3D).mesh
	return _mesh_height(mesh)


static func _mesh_height(mesh: Mesh) -> float:
	if mesh == null:
		return 1.0
	return maxf(mesh.get_aabb().size.y, 0.01)


static func _flatten(root: Node) -> void:
	if root is MeshInstance3D:
		var mesh_node := root as MeshInstance3D
		if mesh_node.mesh != null:
			for surface in mesh_node.mesh.get_surface_count():
				var source := mesh_node.get_active_material(surface) as StandardMaterial3D
				if source == null:
					continue
				var material := source.duplicate() as StandardMaterial3D
				material.roughness = 0.96
				material.metallic = 0.0
				mesh_node.set_surface_override_material(surface, material)
	for child in root.get_children():
		_flatten(child)


static func _nature_point_clear(point: Vector2, path_gap: float) -> bool:
	if absf(point.x) > 82.0 or absf(point.y) > 82.0:
		return false
	var blocks: Array[Rect2] = [
		Rect2(-71, 23, 48, 40),
		Rect2(-84, 62, 72, 30),
		Rect2(-88, -8, 56, 34),
		Rect2(-88, -8, 24, 52),
		Rect2(-78, -28, 28, 24),
		Rect2(-73, 45, 16, 14),
		Rect2(-84, 22, 18, 18),
	]
	for block in blocks:
		if block.grow(1.5).has_point(point):
			return false
	var camps: Array[Vector2] = [
		Vector2(-19, 12), Vector2(32, 26), Vector2(57, -14), Vector2(6, -50),
		Vector2(-42, -43), Vector2(58, -58), Vector2(-65, 4),
	]
	for camp in camps:
		if point.distance_to(camp) < 12.0:
			return false
	var paths: Array = [
		[Vector2(-48, 44), Vector2(-27, 42)],
		[Vector2(-27, 42), Vector2(-19, 12)],
		[Vector2(-48, 44), Vector2(-74, 24)],
		[Vector2(-74, 24), Vector2(-65, 4)],
		[Vector2(-48, 53), Vector2(-48, 76)],
		[Vector2(-78, 65), Vector2(-16, 65)],
		[Vector2(-78, 65), Vector2(-78, 82)],
		[Vector2(-16, 65), Vector2(-16, 82)],
	]
	for segment in paths:
		if _distance_to_segment(point, segment[0], segment[1]) < path_gap:
			return false
	return true


static func _distance_to_segment(point: Vector2, a: Vector2, b: Vector2) -> float:
	var length_sq := a.distance_squared_to(b)
	if length_sq < 0.001:
		return point.distance_to(a)
	var t := clampf((point - a).dot(b - a) / length_sq, 0.0, 1.0)
	return point.distance_to(a + (b - a) * t)

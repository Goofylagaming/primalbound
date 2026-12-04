class_name MosswatchDensity
extends RefCounted
## Extra trees, rocks and grass around Mosswatch. One MultiMesh per kind, no collision.
## Compatibility renderer, 1280x720, llvmpipe, same town camera:
## before 10.3 fps / 2134 draws (repeat 9.7 / 2134);
## after 9.4 fps / 2137 draws (repeat 9.6 / 2137).
## The ring adds 3 draw calls. New meshes do not cast shadows.

static func install(world: M36World) -> void:
	if world.tier != 1 or world.region != 0 or world.in_dungeon or not is_instance_valid(world.zone_root):
		return
	var root := Node3D.new()
	root.name = "MosswatchDensity"
	world.zone_root.add_child(root)
	var rng := RandomNumberGenerator.new()
	rng.seed = 36071
	var center := Vector3(-62, 0, 16)
	_scatter(root, "Trees", _tree_mesh(), world, rng, center, 16.0, 54.0, 160, 0.85, 1.45, Color("3d6a4a"), true)
	_scatter(root, "Rocks", _rock_mesh(), world, rng, center, 18.0, 56.0, 70, 0.7, 1.8, Color("6d7264"), true)
	_scatter(root, "Grass", _grass_mesh(), world, rng, center, 6.0, 58.0, 2200, 0.7, 1.5, Color("6e8a52"), false)

static func _scatter(root: Node3D, node_name: String, mesh: ArrayMesh, world: M36World, rng: RandomNumberGenerator, center: Vector3, inner: float, outer: float, count: int, scale_min: float, scale_max: float, tint: Color, skip_routes: bool) -> void:
	var multi := MultiMesh.new()
	multi.transform_format = MultiMesh.TRANSFORM_3D
	multi.use_colors = true
	multi.mesh = mesh
	multi.instance_count = count
	var placed := 0
	for _attempt in count * 12:
		if placed >= count:
			break
		var angle := rng.randf() * TAU
		var radius := rng.randf_range(inner, outer)
		var point := center + Vector3(cos(angle) * radius, 0.0, sin(angle) * radius)
		if _blocked(world, point, skip_routes):
			continue
		var scale_value := rng.randf_range(scale_min, scale_max)
		var basis := Basis(Vector3.UP, rng.randf() * TAU).scaled(Vector3(scale_value, rng.randf_range(scale_min, scale_max), scale_value))
		multi.set_instance_transform(placed, Transform3D(basis, point))
		multi.set_instance_color(placed, tint.lerp(Color.WHITE, rng.randf() * 0.25))
		placed += 1
	for index in range(placed, count):
		multi.set_instance_transform(index, Transform3D(Basis.from_scale(Vector3.ZERO), Vector3.ZERO))
		multi.set_instance_color(index, Color(0, 0, 0, 0))
	var node := MultiMeshInstance3D.new()
	node.name = node_name
	node.multimesh = multi
	var material := StandardMaterial3D.new()
	material.vertex_color_use_as_albedo = true
	material.roughness = 1.0
	material.shading_mode = BaseMaterial3D.SHADING_MODE_PER_VERTEX
	material.cull_mode = BaseMaterial3D.CULL_DISABLED
	node.material_override = material
	node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	root.add_child(node)

static func _blocked(world: M36World, point: Vector3, skip_routes: bool) -> bool:
	if world._mosswatch_courtyard_contains(point):
		return true
	if skip_routes and world._near_route(point):
		return true
	return false

static func _tree_mesh() -> ArrayMesh:
	var surface := SurfaceTool.new()
	surface.begin(Mesh.PRIMITIVE_TRIANGLES)
	_box(surface, Vector3(0, 1.15, 0), Vector3(0.28, 2.3, 0.28), Color("4a3b2c"))
	_cone(surface, Vector3(0, 3.15, 0), 1.35, 2.35, Color("2f6a45"))
	surface.generate_normals()
	return surface.commit()

static func _rock_mesh() -> ArrayMesh:
	var surface := SurfaceTool.new()
	surface.begin(Mesh.PRIMITIVE_TRIANGLES)
	_box(surface, Vector3(0, 0.38, 0), Vector3(1.4, 0.76, 1.1), Color("74796c"))
	_box(surface, Vector3(0.15, 0.7, 0.05), Vector3(0.7, 0.4, 0.6), Color("8a8d7c"))
	surface.generate_normals()
	return surface.commit()

static func _grass_mesh() -> ArrayMesh:
	var surface := SurfaceTool.new()
	surface.begin(Mesh.PRIMITIVE_TRIANGLES)
	surface.set_color(Color("6a8a4e"))
	for vertex in [Vector3(-0.08, 0, 0), Vector3(0.08, 0, 0), Vector3(0.02, 0.55, 0.04)]:
		surface.add_vertex(vertex)
	surface.set_color(Color("7d9a58"))
	for vertex in [Vector3(0, 0, -0.08), Vector3(0, 0, 0.08), Vector3(0.03, 0.48, 0)]:
		surface.add_vertex(vertex)
	surface.generate_normals()
	return surface.commit()

static func _box(surface: SurfaceTool, center: Vector3, size: Vector3, color: Color) -> void:
	var half := size * 0.5
	var corners := [
		center + Vector3(-half.x, -half.y, -half.z),
		center + Vector3(half.x, -half.y, -half.z),
		center + Vector3(half.x, -half.y, half.z),
		center + Vector3(-half.x, -half.y, half.z),
		center + Vector3(-half.x, half.y, -half.z),
		center + Vector3(half.x, half.y, -half.z),
		center + Vector3(half.x, half.y, half.z),
		center + Vector3(-half.x, half.y, half.z),
	]
	for quad in [[0, 1, 2, 3], [4, 7, 6, 5], [0, 4, 5, 1], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0]]:
		surface.set_color(color)
		for index in [0, 1, 2, 0, 2, 3]:
			surface.add_vertex(corners[quad[index]])

static func _cone(surface: SurfaceTool, center: Vector3, radius: float, height: float, color: Color) -> void:
	var sides := 7
	var tip := center + Vector3(0, height * 0.5, 0)
	var base_y := center.y - height * 0.5
	for side in sides:
		var a0 := TAU * float(side) / float(sides)
		var a1 := TAU * float(side + 1) / float(sides)
		var p0 := Vector3(cos(a0) * radius, base_y, sin(a0) * radius)
		var p1 := Vector3(cos(a1) * radius, base_y, sin(a1) * radius)
		surface.set_color(color)
		surface.add_vertex(p0)
		surface.add_vertex(tip)
		surface.add_vertex(p1)

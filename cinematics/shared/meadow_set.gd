extends Node3D
## A Fernreach meadow set for the short films: rolling ground, grass, ferns,
## a ring of Mosswatch-style trees and rocks. Uses the game's own WorldArt
## builders so the films match the island's low-poly look.

const GRASS_COUNT := 16000
const GRASS_RADIUS := 34.0
const FLAT_RADIUS := 16.0

var rng := RandomNumberGenerator.new()
var art: Node3D
var grass: MultiMesh
var _grass_positions: PackedVector3Array = PackedVector3Array()
var _grass_colors: PackedColorArray = PackedColorArray()
var _noise := FastNoiseLite.new()

func build(seed_value := 41) -> void:
	rng.seed = seed_value
	_noise.seed = seed_value
	_noise.frequency = 0.018
	art = (load("res://scripts/world_art.gd") as GDScript).new()
	art.name = "MeadowArt"
	add_child(art)
	_ground()
	_grass()
	_ferns()
	for i in 34:
		var angle := TAU * float(i) / 34.0 + rng.randf_range(-0.06, 0.06)
		var radius := rng.randf_range(30.0, 46.0)
		var pos := Vector3(cos(angle) * radius, 0, sin(angle) * radius)
		pos.y = height_at(pos.x, pos.z) - 0.2
		art.tree(pos, i, rng.randf_range(1.1, 1.7))
	for i in 10:
		var angle := rng.randf() * TAU
		var radius := rng.randf_range(20.0, 30.0)
		var pos := Vector3(cos(angle) * radius, 0, sin(angle) * radius)
		pos.y = height_at(pos.x, pos.z) - 0.3
		art.rock(art, pos, Vector3.ONE * rng.randf_range(0.8, 2.2), Color("6d6f63"), 900 + i)

func height_at(x: float, z: float) -> float:
	## Flat meadow floor in the middle, rising into low hills at the edges.
	var distance := Vector2(x, z).length()
	var rise := smoothstep(FLAT_RADIUS, 60.0, distance)
	return _noise.get_noise_2d(x, z) * 0.35 + rise * (4.0 + _noise.get_noise_2d(x * 0.5 + 99, z * 0.5) * 3.0)

func seat_rock(pos: Vector3, size := Vector3(0.9, 0.5, 0.8)) -> MeshInstance3D:
	pos.y = height_at(pos.x, pos.z) - 0.05
	return art.rock(art, pos, size, Color("77786b"), 77)

func bleach_ground(center: Vector3, radius: float, amount: float) -> void:
	## Turn grass bone-white inside a radius (with a soft edge).
	var bone := Color("ddd8c7")
	for i in _grass_positions.size():
		var d := Vector2(_grass_positions[i].x - center.x, _grass_positions[i].z - center.z).length()
		var k := (1.0 - smoothstep(radius * 0.55, radius, d)) * amount
		grass.set_instance_color(i, _grass_colors[i].lerp(bone, k))

func bone_patch(center: Vector3, radius: float) -> MeshInstance3D:
	## A pale disc of dead ground under a Hollowed creature, soft at the edge.
	var surface := SurfaceTool.new()
	surface.begin(Mesh.PRIMITIVE_TRIANGLES)
	var segments := 28
	var inner := Color(0.86, 0.84, 0.77, 0.95)
	var outer := Color(0.86, 0.84, 0.77, 0.0)
	for i in segments:
		var a0 := TAU * i / segments
		var a1 := TAU * (i + 1) / segments
		var r0 := radius * (0.85 + 0.15 * sin(a0 * 3.0 + 1.3))
		var r1 := radius * (0.85 + 0.15 * sin(a1 * 3.0 + 1.3))
		for v in [[Vector3.ZERO, inner], [Vector3(cos(a1) * r1, 0, sin(a1) * r1), outer], [Vector3(cos(a0) * r0, 0, sin(a0) * r0), outer]]:
			surface.set_color(v[1])
			surface.set_normal(Vector3.UP)
			surface.add_vertex(v[0])
	var node := MeshInstance3D.new()
	node.mesh = surface.commit()
	var material := StandardMaterial3D.new()
	material.vertex_color_use_as_albedo = true
	material.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	material.roughness = 1.0
	material.cull_mode = BaseMaterial3D.CULL_DISABLED
	node.material_override = material
	node.position = Vector3(center.x, height_at(center.x, center.z) + 0.03, center.z)
	node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(node)
	return node

func _ground() -> void:
	var size := 160.0
	var steps := 96
	var surface := SurfaceTool.new()
	surface.begin(Mesh.PRIMITIVE_TRIANGLES)
	var low := Color("41603a")
	var high := Color("5d7a43")
	var dirt := Color("6b5e44")
	for gz in steps:
		for gx in steps:
			var corners := []
			for c in [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]:
				var x := -size / 2 + size * float(gx + c[0]) / steps
				var z := -size / 2 + size * float(gz + c[1]) / steps
				corners.append(Vector3(x, height_at(x, z), z))
			for v in corners:
				var shade := (_noise.get_noise_2d(v.x * 3.1, v.z * 3.1) + 1.0) * 0.5
				var color := low.lerp(high, shade)
				if _noise.get_noise_2d(v.x * 0.7 + 40, v.z * 0.7) > 0.42:
					color = color.lerp(dirt, 0.45)
				surface.set_color(color)
				surface.add_vertex(v)
	surface.generate_normals()
	var node := MeshInstance3D.new()
	node.name = "MeadowGround"
	node.mesh = surface.commit()
	var material := StandardMaterial3D.new()
	material.vertex_color_use_as_albedo = true
	material.roughness = 1.0
	node.material_override = material
	add_child(node)

func _blade_mesh() -> Mesh:
	## Two crossed, tapered, slightly bent blades: reads as a tuft, not a spike.
	var s := SurfaceTool.new()
	s.begin(Mesh.PRIMITIVE_TRIANGLES)
	for angle in [0.0, PI * 0.5]:
		var side := Vector3(cos(angle), 0, sin(angle)) * 0.035
		var bend := Vector3(-sin(angle), 0, cos(angle)) * 0.08
		var mid := Vector3(0, 0.26, 0) + bend * 0.4
		var tip := Vector3(0, 0.5, 0) + bend
		for p in [-side, side, mid + side * 0.6, -side, mid + side * 0.6, mid - side * 0.6, mid - side * 0.6, mid + side * 0.6, tip]:
			s.add_vertex(p)
	s.generate_normals()
	return s.commit()

func _grass() -> void:
	grass = MultiMesh.new()
	grass.transform_format = MultiMesh.TRANSFORM_3D
	grass.use_colors = true
	grass.mesh = _blade_mesh()
	grass.instance_count = GRASS_COUNT
	for i in GRASS_COUNT:
		var r := sqrt(rng.randf()) * GRASS_RADIUS
		var a := rng.randf() * TAU
		var p := Vector3(cos(a) * r, 0, sin(a) * r)
		p.y = height_at(p.x, p.z)
		var size := rng.randf_range(0.45, 1.0)
		var tilt := Basis(Vector3(rng.randf() - 0.5, 0, rng.randf() - 0.5).normalized(), rng.randf_range(0.0, 0.25))
		grass.set_instance_transform(i, Transform3D(tilt * Basis(Vector3.UP, rng.randf() * TAU).scaled(Vector3.ONE * size), p))
		var color := Color("466b37").lerp(Color("7b8e48"), rng.randf() * 0.7)
		grass.set_instance_color(i, color)
		_grass_positions.append(p)
		_grass_colors.append(color)
	var node := MultiMeshInstance3D.new()
	node.name = "MeadowGrass"
	node.multimesh = grass
	var material := StandardMaterial3D.new()
	material.vertex_color_use_as_albedo = true
	material.roughness = 1.0
	material.cull_mode = BaseMaterial3D.CULL_DISABLED
	node.material_override = material
	node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(node)

func _ferns() -> void:
	## Low fern clumps around the meadow edge: fans of bent fronds.
	var frond := SurfaceTool.new()
	frond.begin(Mesh.PRIMITIVE_TRIANGLES)
	var pts := [Vector3(0, 0, 0), Vector3(0.12, 0.35, 0.3), Vector3(0, 0.5, 0.75), Vector3(-0.12, 0.35, 0.3)]
	for tri in [[0, 1, 2], [0, 2, 3]]:
		for index in tri:
			frond.add_vertex(pts[index])
	frond.generate_normals()
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.use_colors = true
	mm.mesh = frond.commit()
	var clumps := 260
	var per := 7
	mm.instance_count = clumps * per
	for c in clumps:
		var r := rng.randf_range(14.0, 38.0)
		var a := rng.randf() * TAU
		var center := Vector3(cos(a) * r, 0, sin(a) * r)
		center.y = height_at(center.x, center.z)
		var scale_value := rng.randf_range(1.0, 2.1)
		for f in per:
			var yaw := TAU * f / per + rng.randf_range(-0.2, 0.2)
			var basis := Basis(Vector3.UP, yaw).scaled(Vector3.ONE * scale_value * rng.randf_range(0.8, 1.1))
			mm.set_instance_transform(c * per + f, Transform3D(basis, center))
			mm.set_instance_color(c * per + f, Color("3f6b35").lerp(Color("5f8a44"), rng.randf()))
	var node := MultiMeshInstance3D.new()
	node.name = "Ferns"
	node.multimesh = mm
	var material := StandardMaterial3D.new()
	material.vertex_color_use_as_albedo = true
	material.roughness = 1.0
	material.cull_mode = BaseMaterial3D.CULL_DISABLED
	node.material_override = material
	add_child(node)

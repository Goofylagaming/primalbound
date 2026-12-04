class_name RootboundCave
extends RefCounted
## Visual cave dressing on the existing Rootbound Catacombs layout.
## Walls, floor, navigation and the three sentries stay where they are. No extra collision.

static func dress(world: Node) -> void:
	if world.region != 0 or not world.in_dungeon:
		return
	var root := Node3D.new()
	root.name = "RootboundCave"
	world.zone_root.add_child(root)
	var ceiling := SurfaceTool.new()
	ceiling.begin(Mesh.PRIMITIVE_TRIANGLES)
	for rect in world.floor_rects:
		var y := 4.35
		var a := Vector3(rect.position.x, y, rect.position.y)
		var b := Vector3(rect.end.x, y, rect.position.y)
		var c := Vector3(rect.end.x, y, rect.end.y)
		var d := Vector3(rect.position.x, y, rect.end.y)
		for vertex in [a, c, d, a, b, c]:
			ceiling.set_color(Color("3a463c"))
			ceiling.add_vertex(vertex)
	ceiling.generate_normals()
	var slab := MeshInstance3D.new()
	slab.name = "CaveCeiling"
	slab.mesh = ceiling.commit()
	var material := StandardMaterial3D.new()
	material.vertex_color_use_as_albedo = true
	material.roughness = 1.0
	material.cull_mode = BaseMaterial3D.CULL_DISABLED
	slab.material_override = material
	slab.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	root.add_child(slab)
	var tooth := PrismMesh.new()
	tooth.size = Vector3(0.35, 1.1, 0.35)
	var multi := MultiMesh.new()
	multi.transform_format = MultiMesh.TRANSFORM_3D
	multi.mesh = tooth
	multi.instance_count = 42
	var rng := RandomNumberGenerator.new()
	rng.seed = 36075
	for index in multi.instance_count:
		var along := -60.0 + float(index) * 2.7
		var side := rng.randf_range(-2.2, 2.2)
		var basis := Basis(Vector3.RIGHT, PI).scaled(Vector3.ONE * rng.randf_range(0.7, 1.3))
		multi.set_instance_transform(index, Transform3D(basis, Vector3(side, 4.15, along)))
	var teeth := MultiMeshInstance3D.new()
	teeth.name = "Stalactites"
	teeth.multimesh = multi
	var rock := StandardMaterial3D.new()
	rock.albedo_color = Color("5c6758")
	rock.roughness = 1.0
	teeth.material_override = rock
	teeth.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	root.add_child(teeth)
	world.scenery.rock(root, Vector3(-4.2, 1.6, 63), Vector3(2.2, 3.2, 1.6), Color("4e5850"), 7)
	world.scenery.rock(root, Vector3(4.2, 1.6, 63), Vector3(2.2, 3.2, 1.6), Color("596258"), 8)

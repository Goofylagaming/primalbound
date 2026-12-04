class_name HeightmapRegion
extends RefCounted
## One plain-GDScript heightmap. Cinderrest (tier 1, region 1) only. No Terrain3D.
## Town, camps, the dungeon mouth and the region edge stay flat so existing spawns remain on the ground.

const POINTS := 89
const SPAN := 176.0
const ORIGIN := -88.0

static func applies(world: Node) -> bool:
	return world.tier == 1 and world.region == 1 and not world.in_dungeon

static func sample(x: float, z: float) -> float:
	var wave := sin(x * 0.035) * cos(z * 0.028) * 1.7 + sin(x * 0.062 + z * 0.047) * 0.35
	return maxf(wave, 0.0) * _mask(x, z)

static func _mask(x: float, z: float) -> float:
	if absf(x) > 84.0 or absf(z) > 84.0:
		return 0.0
	var outside := 999.0
	outside = minf(outside, Vector2(x + 49.0, z - 45.0).length() - 28.0)
	for camp in CampaignCatalog.CAMP_POINTS:
		outside = minf(outside, Vector2(x - camp.x, z - camp.z).length() - 10.0)
	outside = minf(outside, Vector2(x - CampaignCatalog.DUNGEON_POINT.x, z - CampaignCatalog.DUNGEON_POINT.z).length() - 12.0)
	outside = minf(outside, Vector2(x - CampaignCatalog.SPECIAL_POINT.x, z - CampaignCatalog.SPECIAL_POINT.z).length() - 12.0)
	return clampf(outside / 8.0, 0.0, 1.0)

static func build_ground(world: Node) -> void:
	var faces := _faces()
	var body := StaticBody3D.new()
	body.name = "HeightmapGround"
	body.collision_layer = 1
	body.collision_mask = 0
	world.zone_root.add_child(body)
	var shape := ConcavePolygonShape3D.new()
	shape.set_faces(faces)
	var collision := CollisionShape3D.new()
	collision.shape = shape
	body.add_child(collision)
	var arrays := []
	arrays.resize(Mesh.ARRAY_MAX)
	var vertices := PackedVector3Array()
	var colors := PackedColorArray()
	var low: Color = ExpeditionCatalog.palette(world.region).low
	var high: Color = ExpeditionCatalog.palette(world.region).high
	for vertex in faces:
		vertices.append(vertex)
		colors.append(low.lerp(high, clampf(vertex.y / 1.8, 0.0, 1.0)))
	arrays[Mesh.ARRAY_VERTEX] = vertices
	arrays[Mesh.ARRAY_COLOR] = colors
	var mesh := ArrayMesh.new()
	mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arrays)
	var visual := MeshInstance3D.new()
	visual.name = "HeightmapVisual"
	visual.mesh = mesh
	var material := StandardMaterial3D.new()
	material.vertex_color_use_as_albedo = true
	material.roughness = 1.0
	material.shading_mode = BaseMaterial3D.SHADING_MODE_PER_VERTEX
	visual.material_override = material
	visual.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	body.add_child(visual)
	for edge_z in [-89.0, 89.0]:
		world.scenery.block(Vector3(0, 1, edge_z), Vector3(180, 2, 1))
	for edge_x in [-89.0, 89.0]:
		world.scenery.block(Vector3(edge_x, 1, 0), Vector3(1, 2, 180))

static func bake_navigation(world: Node) -> void:
	var nav := NavigationRegion3D.new()
	world.nav_region = nav
	nav.name = "NavigationRegion"
	world.zone_root.add_child(nav)
	var mesh := NavigationMesh.new()
	mesh.cell_size = 0.5
	mesh.cell_height = 0.25
	mesh.agent_radius = 1.0
	mesh.agent_height = 2.0
	mesh.agent_max_climb = 0.4
	mesh.region_min_size = 1.0
	var data := NavigationMeshSourceGeometryData3D.new()
	data.add_faces(_faces(), Transform3D.IDENTITY)
	for rect in world.scenery.obstacles:
		var vertices := PackedVector3Array([
			Vector3(rect.position.x, 0, rect.position.y),
			Vector3(rect.end.x, 0, rect.position.y),
			Vector3(rect.end.x, 0, rect.end.y),
			Vector3(rect.position.x, 0, rect.end.y),
		])
		data.add_projected_obstruction(vertices, -0.1, 5.0, false)
	NavigationServer3D.bake_from_source_geometry_data(mesh, data)
	nav.navigation_mesh = mesh

static func _faces() -> PackedVector3Array:
	var step := SPAN / float(POINTS - 1)
	var heights: Array[float] = []
	heights.resize(POINTS * POINTS)
	for z_index in POINTS:
		for x_index in POINTS:
			var x := ORIGIN + float(x_index) * step
			var z := ORIGIN + float(z_index) * step
			heights[z_index * POINTS + x_index] = sample(x, z)
	var faces := PackedVector3Array()
	faces.resize((POINTS - 1) * (POINTS - 1) * 6)
	var cursor := 0
	for z_index in POINTS - 1:
		for x_index in POINTS - 1:
			var x0 := ORIGIN + float(x_index) * step
			var x1 := x0 + step
			var z0 := ORIGIN + float(z_index) * step
			var z1 := z0 + step
			var h00: float = heights[z_index * POINTS + x_index]
			var h10: float = heights[z_index * POINTS + x_index + 1]
			var h01: float = heights[(z_index + 1) * POINTS + x_index]
			var h11: float = heights[(z_index + 1) * POINTS + x_index + 1]
			var a := Vector3(x0, h00, z0)
			var b := Vector3(x1, h10, z0)
			var c := Vector3(x0, h01, z1)
			var d := Vector3(x1, h11, z1)
			faces[cursor] = a
			faces[cursor + 1] = d
			faces[cursor + 2] = c
			faces[cursor + 3] = a
			faces[cursor + 4] = b
			faces[cursor + 5] = d
			cursor += 6
	return faces

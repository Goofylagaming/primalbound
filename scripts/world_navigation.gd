class_name WorldNavigation
extends RefCounted

static func bake(region: NavigationRegion3D, obstacles: Array[Rect2]) -> void:
	var mesh := NavigationMesh.new()
	mesh.cell_size = 0.25
	mesh.cell_height = 0.25
	mesh.agent_radius = 1.0
	mesh.agent_height = 2.0
	mesh.agent_max_climb = 0.25
	mesh.region_min_size = 1.0
	var data := NavigationMeshSourceGeometryData3D.new()
	# Direct triangles avoid a GPU readback during the one-time navigation bake.
	data.add_faces(PackedVector3Array([Vector3(-29,0,-29),Vector3(29,0,29),Vector3(-29,0,29),Vector3(-29,0,-29),Vector3(29,0,-29),Vector3(29,0,29)]),Transform3D.IDENTITY)
	for rect in obstacles:
		var v := PackedVector3Array([Vector3(rect.position.x,0,rect.position.y),Vector3(rect.end.x,0,rect.position.y),Vector3(rect.end.x,0,rect.end.y),Vector3(rect.position.x,0,rect.end.y)])
		data.add_projected_obstruction(v,-0.1,5.0,false)
	NavigationServer3D.bake_from_source_geometry_data(mesh,data)
	region.navigation_mesh = mesh

static func nearest(body: Node3D, point: Vector3) -> Vector3:
	var map: RID = body.get_world_3d().navigation_map
	if NavigationServer3D.map_get_iteration_id(map) == 0:
		return point
	return NavigationServer3D.map_get_closest_point(map,point)

static func make_agent(body: Node3D, stop := 0.5) -> NavigationAgent3D:
	var agent := NavigationAgent3D.new()
	agent.path_desired_distance = 0.55
	agent.target_desired_distance = stop
	agent.avoidance_enabled = false
	body.add_child(agent)
	return agent

static func direction(body: Node3D, agent: NavigationAgent3D) -> Vector3:
	var map := agent.get_navigation_map()
	if not map.is_valid() or NavigationServer3D.map_get_iteration_id(map) == 0:
		return Vector3.ZERO
	var offset := agent.get_next_path_position() - body.global_position
	offset.y = 0
	return offset.normalized() if offset.length_squared() > 0.0004 else Vector3.ZERO

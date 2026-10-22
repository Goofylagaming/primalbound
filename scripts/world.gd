extends Node3D

const WORLD_LAYER := 1
const INTERACTABLE_LAYER := 2

var player: PlayerController
var companion: CompanionController
var gathering_node: GatheringNode
var camera_controller: CameraController
var hud: WorldHUD

func _ready() -> void:
	name = "PrimalboundWorld"
	_create_environment()
	_create_navigation_region()
	_create_ground()
	_create_outpost()
	_create_wilderness()
	_create_actors()
	_create_camera()
	_create_hud()

func _create_environment() -> void:
	var world_environment := WorldEnvironment.new()
	world_environment.name = "WorldEnvironment"
	var environment := Environment.new()
	environment.background_mode = Environment.BG_COLOR
	environment.background_color = PrimalPalette.SKY
	environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	environment.ambient_light_color = Color("#c1d0c4")
	environment.ambient_light_energy = 0.72
	environment.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	world_environment.environment = environment
	add_child(world_environment)

	var sunlight := DirectionalLight3D.new()
	sunlight.name = "Sunlight"
	sunlight.light_color = Color("#ffe2a8")
	sunlight.light_energy = 1.35
	sunlight.rotation_degrees = Vector3(-56, -34, 0)
	sunlight.shadow_enabled = true
	add_child(sunlight)

func _create_navigation_region() -> void:
	var region := NavigationRegion3D.new()
	region.name = "NavigationRegion"
	var navigation_mesh := NavigationMesh.new()
	navigation_mesh.vertices = PackedVector3Array([
		Vector3(-29, 0.02, -29),
		Vector3(-29, 0.02, 29),
		Vector3(29, 0.02, 29),
		Vector3(29, 0.02, -29)
	])
	navigation_mesh.add_polygon(PackedInt32Array([0, 1, 2, 3]))
	region.navigation_mesh = navigation_mesh
	add_child(region)

func _create_ground() -> void:
	VisualFactory.add_static_box(self, "Ground", Vector3(60, 0.4, 60), Vector3(0, -0.2, 0), PrimalPalette.DEEP_GREEN, WORLD_LAYER)
	for index in range(12):
		var t := float(index) / 11.0
		var x := lerpf(-12.0, 8.0, t)
		var z := lerpf(8.0, -1.0, t) + sin(t * PI * 2.0) * 0.6
		VisualFactory.add_box(self, "PathStone%d" % index, Vector3(1.55, 0.08, 1.15), Vector3(x, 0.04, z), PrimalPalette.STONE, Vector3(0, index * 13.0, 0))

func _create_outpost() -> void:
	var outpost := Node3D.new()
	outpost.name = "MosswatchOutpost"
	add_child(outpost)
	VisualFactory.add_static_box(outpost, "Platform", Vector3(11, 0.45, 9), Vector3(-13, 0.02, 9), PrimalPalette.BARK, WORLD_LAYER)
	VisualFactory.add_box(outpost, "Canopy", Vector3(6.5, 0.25, 4.5), Vector3(-14, 3.7, 9.5), PrimalPalette.FOREST_GREEN, Vector3(0, 0, -4))
	for pole_position in [Vector3(-16.8, 1.8, 7.4), Vector3(-11.2, 1.8, 7.4), Vector3(-16.8, 1.8, 11.4), Vector3(-11.2, 1.8, 11.4)]:
		VisualFactory.add_cylinder(outpost, "CanopyPole", 0.12, 3.6, pole_position, PrimalPalette.BARK)
	VisualFactory.add_box(outpost, "SupplyCrateA", Vector3(1.4, 1.1, 1.2), Vector3(-16.2, 0.78, 10.7), PrimalPalette.CHARCOAL_LIGHT)
	VisualFactory.add_box(outpost, "SupplyCrateB", Vector3(1.1, 0.8, 1.0), Vector3(-14.8, 0.63, 11.2), PrimalPalette.MOSS_DARK)
	VisualFactory.add_cylinder(outpost, "CampfireRing", 0.75, 0.14, Vector3(-10.4, 0.18, 8.6), PrimalPalette.STONE)
	VisualFactory.add_sphere(outpost, "CampfireGlow", 0.38, Vector3(-10.4, 0.58, 8.6), PrimalPalette.AMBER, Vector3(0.75, 1.3, 0.75), true)
	var sign := Label3D.new()
	sign.name = "OutpostSign"
	sign.text = "MOSSWATCH OUTPOST"
	sign.position = Vector3(-13.6, 3.05, 5.9)
	sign.rotation_degrees = Vector3(0, 0, 0)
	sign.modulate = PrimalPalette.AMBER_PALE
	sign.outline_modulate = PrimalPalette.CHARCOAL
	sign.outline_size = 10
	sign.font_size = 34
	sign.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	outpost.add_child(sign)

func _create_wilderness() -> void:
	var wilderness := Node3D.new()
	wilderness.name = "MosswoodWilderness"
	add_child(wilderness)
	var tree_positions := [
		Vector3(14, 0, -7), Vector3(20, 0, -12), Vector3(22, 0, 7), Vector3(16, 0, 13),
		Vector3(4, 0, -16), Vector3(-4, 0, -20), Vector3(8, 0, 20), Vector3(-20, 0, -13),
		Vector3(25, 0, 18), Vector3(-23, 0, 20), Vector3(26, 0, -22)
	]
	for index in range(tree_positions.size()):
		_create_tree(wilderness, tree_positions[index], index)
	for index in range(18):
		var angle := TAU * float(index) / 18.0
		var radius := 19.0 + float(index % 3) * 2.7
		var position := Vector3(cos(angle) * radius, 0, sin(angle) * radius)
		_create_fern_cluster(wilderness, position, index)

	gathering_node = GatheringNode.new()
	gathering_node.position = Vector3(7.5, 0.02, -1.0)
	wilderness.add_child(gathering_node)

func _create_tree(parent: Node3D, position: Vector3, index: int) -> void:
	var tree := Node3D.new()
	tree.name = "Tree%d" % index
	tree.position = position
	parent.add_child(tree)
	var height := 4.5 + float(index % 4) * 0.55
	VisualFactory.add_cylinder(tree, "Trunk", 0.38, height, Vector3(0, height * 0.5, 0), PrimalPalette.BARK)
	VisualFactory.add_sphere(tree, "CanopyA", 1.65, Vector3(0, height, 0), PrimalPalette.FOREST_GREEN, Vector3(1.1, 0.85, 1.1))
	VisualFactory.add_sphere(tree, "CanopyB", 1.25, Vector3(0.9, height - 0.25, 0.2), PrimalPalette.MOSS_DARK, Vector3(1.0, 0.8, 1.0))
	VisualFactory.add_sphere(tree, "CanopyC", 1.15, Vector3(-0.8, height - 0.15, -0.35), PrimalPalette.MOSS, Vector3(1.0, 0.8, 1.0))

func _create_fern_cluster(parent: Node3D, position: Vector3, index: int) -> void:
	var cluster := Node3D.new()
	cluster.name = "FernCluster%d" % index
	cluster.position = position
	cluster.rotation.y = float(index) * 0.73
	parent.add_child(cluster)
	for leaf_index in range(4):
		var angle := TAU * float(leaf_index) / 4.0
		var leaf := VisualFactory.add_capsule(cluster, "Leaf%d" % leaf_index, 0.14, 0.95, Vector3(cos(angle) * 0.25, 0.45, sin(angle) * 0.25), PrimalPalette.MOSS_DARK, Vector3(65, rad_to_deg(angle), 0))
		leaf.scale = Vector3(0.55, 1.0, 0.25)

func _create_actors() -> void:
	player = PlayerController.new()
	player.position = Vector3(-12.0, 0.40, 7.6)
	add_child(player)
	companion = CompanionController.new()
	companion.position = Vector3(-9.0, 0.40, 10.2)
	add_child(companion)
	companion.setup(player)

func _create_camera() -> void:
	camera_controller = CameraController.new()
	add_child(camera_controller)
	camera_controller.setup(player)

func _create_hud() -> void:
	hud = WorldHUD.new()
	add_child(hud)
	hud.setup(player, companion, gathering_node)

func _unhandled_input(event: InputEvent) -> void:
	if not event is InputEventMouseButton:
		return
	if event.button_index != MOUSE_BUTTON_LEFT or not event.pressed:
		return
	var camera := get_viewport().get_camera_3d()
	if not is_instance_valid(camera):
		return
	var ray_origin := camera.project_ray_origin(event.position)
	var ray_end := ray_origin + camera.project_ray_normal(event.position) * 500.0
	var query := PhysicsRayQueryParameters3D.create(ray_origin, ray_end)
	query.collision_mask = WORLD_LAYER | INTERACTABLE_LAYER
	query.collide_with_areas = true
	query.collide_with_bodies = true
	var hit := get_world_3d().direct_space_state.intersect_ray(query)
	if hit.is_empty():
		return
	var collider := hit.get("collider") as Node
	var interactable := _find_interactable(collider)
	if is_instance_valid(interactable):
		player.request_interaction(interactable)
	else:
		player.set_destination(hit.get("position", player.global_position))
	get_viewport().set_input_as_handled()

func _find_interactable(start: Node) -> Node:
	var current := start
	while is_instance_valid(current):
		if current.is_in_group("interactable"):
			return current
		current = current.get_parent()
	return null

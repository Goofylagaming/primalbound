class_name MedievalWorld
extends "res://scripts/frontier_siege/frontier_siege_world.gd"

const MAP_HALF := 128.0
const MEDIEVAL_SPAWN := Vector3(0, 0.3, 14)
const ASHCOMBE_CENTER := Vector3(92, 0, -78)
const ASHCOMBE_RESERVED_RADIUS := 24.0

var map_store: MedievalMapStore
var map_data: Dictionary = {}
var map_seed := 1
var build_system: MedievalBuildSystem

func _ready() -> void:
	map_store = MedievalMapStore.new()
	map_data = map_store.load_or_create()
	map_seed = int(map_data.get("seed", 1))
	build_system = MedievalBuildSystem.new()
	build_system.name = "MedievalBuildSystem"
	add_child(build_system)
	build_system.setup(self, map_store, map_data)

	process_mode = Node.PROCESS_MODE_PAUSABLE
	name = "HollowValleyMedievalWorld"
	fstate = FrontierSiegeState.new()
	frontier_store = FrontierSiegeSave.new()
	state = fstate
	tier = 1
	region = 0
	in_dungeon = false
	var args := OS.get_cmdline_user_args()
	testing = args.has("--medieval-smoke") or args.has("--medieval-v0-2-smoke")

	_create_environment()
	_build_zone()
	_create_actors()
	_add_companion_pick_area()
	player.state = fstate
	player.move_speed = 8.0
	player.acceleration = 24.0
	player.chase_distance = 85.0
	companion.teleport_distance = 38.0
	apply_active_companion()
	_reset_actor_positions()
	_create_camera()
	camera_controller.max_zoom = 42.0
	camera_controller.min_zoom = 7.0
	camera_controller.set_zoom(27.0)

	hud = MedievalHUD.new()
	add_child(hud)
	hud.setup(self)
	audio = FeedbackAudio.new()
	audio.world = self
	add_child(audio)
	feedback = InteractionFeedback.new()
	feedback.world = self
	add_child(feedback)
	player.status_changed.connect(_on_status_audio)
	fstate.changed.connect(_on_progress_changed)
	(fstate as GearState).equipment_changed.connect(_on_equipment_changed)
	get_tree().auto_accept_quit = false

	if not await _await_navigation():
		return
	ready_for_play = true
	if not testing:
		load_progress(false)
	_spawn_ashcombe_garrison()
	build_system.activate_runtime()
	_medievalise_hud()
	if is_instance_valid(player):
		player.emit_status("One persistent realm generated from seed %d. Press B to build your settlement anywhere on clear ground." % map_seed)

func _create_actors() -> void:
	player = MedievalPlayer.new()
	player.state = state
	player.adventure = self
	player.position = MEDIEVAL_SPAWN
	add_child(player)
	companion = MedievalHorse.new()
	companion.position = MEDIEVAL_SPAWN + Vector3(2, 0.1, 1)
	add_child(companion)
	companion.setup(player)

func _build_zone() -> void:
	zone_serial += 1
	points.clear()
	resources.clear()
	enemies.clear()
	map_paths.clear()
	floor_rects.clear()
	dungeon_wins.clear()
	service_point = null
	pending_spawn = false
	cache_claimed = false
	region = 0
	tier = 1
	in_dungeon = false

	zone_root = Node3D.new()
	zone_root.name = "ProceduralMedievalRealm"
	add_child(zone_root)
	scenery = WorldArt.new()
	zone_root.add_child(scenery)
	scenery.rng.seed = map_seed

	_create_frontier_ground()
	floor_rects.append(Rect2(Vector2(-MAP_HALF, -MAP_HALF), Vector2(MAP_HALF * 2.0, MAP_HALF * 2.0)))
	_build_town()
	_build_routes()
	_build_ashcombe_holding()
	_build_landscape()
	if is_instance_valid(build_system):
		build_system.rebind_zone()
	_build_navigation()

	marker = MeshInstance3D.new()
	var ring := TorusMesh.new()
	ring.inner_radius = 0.4
	ring.outer_radius = 0.53
	marker.mesh = ring
	marker.material_override = PrimalPalette.material(PrimalPalette.AMBER)
	marker.scale.y = 0.2
	marker.hide()
	zone_root.add_child(marker)

	var environment: Environment = get_node("WorldEnvironment").environment
	environment.background_color = Color("6380a0")
	environment.fog_light_color = Color("6f8190")
	environment.fog_density = 0.0015
	environment.ambient_light_energy = 0.82
	get_node("Sunlight").light_energy = 0.92
	get_node("Sunlight").light_color = Color("fff1d7")

func _create_frontier_ground() -> void:
	var ground := VisualFactory.add_static_box(zone_root, "Ground", Vector3(MAP_HALF * 2.0 + 4.0, 0.4, MAP_HALF * 2.0 + 4.0), Vector3(0, -0.2, 0), Color("566e4d"), 1)
	var material := ShaderMaterial.new()
	material.shader = load("res://assets/frontier_ground.gdshader")
	material.set_shader_parameter("low_color", Color("3b563c"))
	material.set_shader_parameter("high_color", Color("718454"))
	for child in ground.get_children():
		if child is MeshInstance3D:
			child.material_override = material
	for edge in [-MAP_HALF - 1.0, MAP_HALF + 1.0]:
		scenery.block(Vector3(0, 1, edge), Vector3(MAP_HALF * 2.0 + 4.0, 2, 1))
		scenery.block(Vector3(edge, 1, 0), Vector3(1, 2, MAP_HALF * 2.0 + 4.0))

func _build_town() -> void:
	var center := HomesteadCatalog.BOARD
	scenery.box(scenery, center + Vector3(0, 0.012, 0), Vector3(46, 0.024, 46), Color("75805d"))
	_point("village", "Town Ledger / Residents & Stock [N]", center)
	_point("smith", "Village Smith / Equipment", center + Vector3(-9, 0, -7))
	_point("bank", "Town Stock Chest", center + Vector3(9, 0, -7))
	_point("camp", "Village Fire / Rest", center + Vector3(-8, 0, 8))
	_point("keeper", "Steward / Settlement Affairs", center + Vector3(8, 0, 8))
	scenery.fire(center + Vector3(-8, 0, 8))
	scenery.awning(center + Vector3(-9, 0, -7))
	_label3("HOLLOW VALE", center + Vector3(0, 5, -13), Color("f2d79b"), 46)

func _build_routes() -> void:
	var center := HomesteadCatalog.BOARD
	_path([center, Vector3(0, 0, 42), Vector3(18, 0, 72)])
	_path([center, Vector3(42, 0, 0), Vector3(76, 0, -15)])
	_path([center, Vector3(0, 0, -42), Vector3(-20, 0, -76)])
	_path([center, Vector3(-42, 0, 0), Vector3(-78, 0, 18)])
	_path([center, Vector3(42, 0, -20), Vector3(70, 0, -52), ASHCOMBE_CENTER + Vector3(0, 0, 14)])

func _near_route(pos: Vector3) -> bool:
	if pos.distance_to(ASHCOMBE_CENTER) < ASHCOMBE_RESERVED_RADIUS:
		return true
	if Vector2(pos.x, pos.z).length() < 31.0:
		return true
	for route in map_paths:
		for index in range(route.size() - 1):
			var closest := Geometry3D.get_closest_point_to_segment(pos, route[index], route[index + 1])
			if pos.distance_to(closest) < 5.5:
				return true
	return false

func _build_ashcombe_holding() -> void:
	var root := Node3D.new()
	root.name = "AshcombeHolding"
	root.position = ASHCOMBE_CENTER
	zone_root.add_child(root)

	var timber := Color("4d3424")
	var stone := Color("696760")
	var red := Color("7d2c2b")

	# Courtyard and manor.
	scenery.box(root, Vector3(0, 0.02, 0), Vector3(22, 0.04, 22), Color("766f58"))
	scenery.box(root, Vector3(0, 2.1, -4), Vector3(8.5, 4.2, 6.5), Color("81705a"))
	scenery.box(root, Vector3(0, 4.45, -4), Vector3(9.2, 0.45, 7.2), timber)
	scenery.block(ASHCOMBE_CENTER + Vector3(0, 2.1, -4), Vector3(8.5, 4.2, 6.5))

	# Palisade with a front gate opening.
	for x_value in [-7.0, 7.0]:
		scenery.box(root, Vector3(float(x_value), 1.5, 11), Vector3(8, 3, 0.55), timber)
		scenery.block(ASHCOMBE_CENTER + Vector3(float(x_value), 1.5, 11), Vector3(8, 3, 0.55))
	scenery.box(root, Vector3(0, 1.5, -11), Vector3(22, 3, 0.55), timber)
	scenery.block(ASHCOMBE_CENTER + Vector3(0, 1.5, -11), Vector3(22, 3, 0.55))
	for x_value in [-11.0, 11.0]:
		scenery.box(root, Vector3(float(x_value), 1.5, 0), Vector3(0.55, 3, 22), timber)
		scenery.block(ASHCOMBE_CENTER + Vector3(float(x_value), 1.5, 0), Vector3(0.55, 3, 22))

	# Towers, gate lintel and banners.
	for x_value in [-10.0, 10.0]:
		for z_value in [-10.0, 10.0]:
			scenery.box(root, Vector3(float(x_value), 2.4, float(z_value)), Vector3(2.4, 4.8, 2.4), stone)
	scenery.box(root, Vector3(0, 3.8, 11), Vector3(6.0, 0.45, 0.7), timber)
	for x_value in [-2.2, 2.2]:
		scenery.box(root, Vector3(float(x_value), 2.5, 10.6), Vector3(1.2, 2.0, 0.10), red)

	var label := Label3D.new()
	label.text = "ASHCOMBE HOLDING"
	label.position = Vector3(0, 6.2, 4)
	label.font_size = 34
	label.pixel_size = 0.014
	label.outline_size = 7
	label.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	label.modulate = Color("e5c79d")
	root.add_child(label)

func _spawn_ashcombe_garrison() -> void:
	if bool(map_data.get("ashcombe_defeated", false)):
		return
	for index in range(7):
		var enemy := MedievalEnemy.new()
		enemy.adventure = self
		enemy.enemy_id = "ashcombe_%d" % index
		enemy.boss = index == 6
		enemy.display_name = "Lord Ashcombe" if enemy.boss else "Ashcombe Guard"
		enemy.configured_hp = 190 if enemy.boss else 82
		enemy.hit_damage = 14 if enemy.boss else 7
		var row := int(index / 3)
		var col := index % 3
		enemy.position = ASHCOMBE_CENTER + Vector3(-4.0 + float(col) * 4.0, 0, 1.5 - float(row) * 4.0)
		zone_root.add_child(enemy)
		enemies.append(enemy)

func player_building_forbidden(point: Vector3, _kind: String) -> bool:
	return point.distance_to(ASHCOMBE_CENTER) < ASHCOMBE_RESERVED_RADIUS

func encounter_defeated(enemy: FrontierEnemy) -> void:
	if str(enemy.enemy_id).begins_with("ashcombe_"):
		player.emit_status("Lord Ashcombe has fallen." if enemy.boss else "Ashcombe guard defeated.")
		var remaining := 0
		for candidate in enemies:
			if is_instance_valid(candidate) and str(candidate.enemy_id).begins_with("ashcombe_") and not candidate.dead:
				remaining += 1
		if remaining == 0:
			map_data["ashcombe_defeated"] = true
			map_store.write(map_data)
			player.emit_status("ASHCOMBE HOLDING CLEARED / the rival lord's garrison has been defeated.")
		return
	super.encounter_defeated(enemy)

func _build_landscape() -> void:
	var rng := RandomNumberGenerator.new()
	rng.seed = map_seed

	for index in range(175):
		var p := Vector3(rng.randf_range(-121, 121), 0, rng.randf_range(-121, 121))
		if _near_route(p):
			continue
		if index % 6 == 0:
			var height := rng.randf_range(0.8, 2.1)
			scenery.rock(scenery, p, Vector3(rng.randf_range(0.8, 1.7), height, rng.randf_range(0.8, 1.6)), Color("74766b"), 5000 + index)
			scenery.block(p + Vector3(0, height * 0.45, 0), Vector3(1.5, height, 1.5))
		else:
			scenery.tree(p, 3000 + index, rng.randf_range(0.85, 1.45))

	var resource_specs := [
		["Mosswood", "Woodcraft", "Fallen Timber"],
		["Mosswood Fibre", "Foraging", "Wild Herbs"],
		["Flint", "Quarrying", "Stone Deposit"],
		["Ash Ore", "Quarrying", "Iron-rich Ore"]
	]
	var resource_index := 0
	for spec in resource_specs:
		for count in range(7):
			var p := _random_resource_position(rng)
			_resource("medieval_%d" % resource_index, str(spec[0]), str(spec[1]), str(spec[2]), p)
			resource_index += 1

	for index in range(36):
		var angle := TAU * float(index) / 36.0
		var p := Vector3(cos(angle) * 145.0, -2.0, sin(angle) * 145.0)
		scenery.rock(scenery, p, Vector3(12, rng.randf_range(7, 16), 10), Color("405747"), 7000 + index)

	_ground_details(rng)

func _random_resource_position(rng: RandomNumberGenerator) -> Vector3:
	for _attempt in range(80):
		var p := Vector3(rng.randf_range(-112, 112), 0, rng.randf_range(-112, 112))
		if not _near_route(p) and Vector2(p.x, p.z).length() > 35.0:
			return p
	return Vector3(60, 0, 60)

func _make_enemy() -> FrontierEnemy:
	return MedievalEnemy.new()

func _make_raid_enemy(_index: int) -> FrontierRaidEnemy:
	return MedievalRaider.new()

func _await_navigation() -> bool:
	var map := get_world_3d().navigation_map
	var expected := nav_region.get_rid()
	for _index in range(600):
		await get_tree().physics_frame
		if NavigationServer3D.region_get_iteration_id(expected) > 0 and NavigationServer3D.map_get_closest_point_owner(map, MEDIEVAL_SPAWN) == expected:
			return true
	push_error("Medieval navigation region did not synchronize.")
	if is_instance_valid(player):
		player.emit_status("World navigation failed to load safely.")
	return false

func _reset_actor_positions() -> void:
	player.cancel_action()
	player.global_position = MEDIEVAL_SPAWN
	player.velocity = Vector3.ZERO
	companion.pending_hit = null
	companion.global_position = MEDIEVAL_SPAWN + Vector3(2, 0.1, 1)
	companion.velocity = Vector3.ZERO
	companion._target_refresh = 0
	if is_instance_valid(camera_controller):
		camera_controller.setup(player)

func rebake_medieval_navigation() -> void:
	if not is_instance_valid(nav_region) or not is_instance_valid(scenery):
		return
	var mesh := NavigationMesh.new()
	mesh.cell_size = 0.5
	mesh.cell_height = 0.25
	mesh.agent_radius = 1.0
	mesh.agent_height = 2.0
	mesh.agent_max_climb = 0.25
	mesh.region_min_size = 1.0
	var data := NavigationMeshSourceGeometryData3D.new()
	var rect := floor_rects[0]
	var a := Vector3(rect.position.x, 0, rect.position.y)
	var b := Vector3(rect.end.x, 0, rect.position.y)
	var c := Vector3(rect.end.x, 0, rect.end.y)
	var d := Vector3(rect.position.x, 0, rect.end.y)
	data.add_faces(PackedVector3Array([a, c, d, a, b, c]), Transform3D.IDENTITY)
	for obstacle in scenery.obstacles:
		var vertices := PackedVector3Array([
			Vector3(obstacle.position.x, 0, obstacle.position.y),
			Vector3(obstacle.end.x, 0, obstacle.position.y),
			Vector3(obstacle.end.x, 0, obstacle.end.y),
			Vector3(obstacle.position.x, 0, obstacle.end.y)
		])
		data.add_projected_obstruction(vertices, -0.1, 5.0, false)
	NavigationServer3D.bake_from_source_geometry_data(mesh, data)
	nav_region.navigation_mesh = mesh

func toggle_build_mode() -> void:
	if is_instance_valid(build_system):
		build_system.toggle()

func _unhandled_input(event: InputEvent) -> void:
	if is_instance_valid(build_system) and build_system.is_active():
		if build_system.handle_input(event):
			get_viewport().set_input_as_handled()
			return
		if event is InputEventMouseButton:
			get_viewport().set_input_as_handled()
			return
	super._unhandled_input(event)

func request_zone(_index: int, _dungeon: bool) -> bool:
	player.emit_status("This game uses one continuous realm. There are no expedition map transitions.")
	return false

func request_travel(_target_tier: int, _target_region: int) -> bool:
	player.emit_status("Ride or walk there directly; Hollow Valley Medieval is one continuous map.")
	return false

func begin_stage(_group: int) -> bool:
	player.emit_status("Expedition stages are disabled in the medieval fork. Enemy lords and field armies will replace them.")
	return false

func _switch_zone(_index: int, _dungeon: bool, persist: bool = true) -> void:
	transitioning = true
	if is_instance_valid(build_system):
		build_system.set_active(false)
	player.cancel_action()
	player.set_physics_process(false)
	companion.set_physics_process(false)
	feedback.set_physics_process(false)
	if is_instance_valid(hud):
		hud.modal.hide()
		hud.atlas_panel.hide()
	if is_instance_valid(zone_root):
		remove_child(zone_root)
		zone_root.free()
	region = 0
	tier = 1
	in_dungeon = false
	_build_zone()
	_reset_actor_positions()
	if not await _await_navigation():
		return
	player.global_position = WorldNavigation.nearest(player, player.global_position) + Vector3(0, 0.15, 0)
	_spawn_ashcombe_garrison()
	player.set_physics_process(true)
	companion.set_physics_process(true)
	feedback.set_physics_process(true)
	transitioning = false
	hud.refresh()
	if persist:
		save_progress(false)

func respawn_player() -> void:
	player.cancel_action()
	player.health = 100
	player.global_position = MEDIEVAL_SPAWN
	player.velocity = Vector3.ZERO
	companion.global_position = MEDIEVAL_SPAWN + Vector3(2, 0.1, 1)
	companion.velocity = Vector3.ZERO
	player.emit_status("Your household recovered you and returned you to Hollow Vale.")

func village_near() -> bool:
	return not transitioning and not in_dungeon and not in_combat()

func direction_hint() -> String:
	return "ONE REALM / seed %d\nB build / N town / Ashcombe Holding lies to the south-east." % map_seed

func new_expedition() -> void:
	if transitioning:
		return
	map_data = map_store.fresh()
	map_seed = int(map_data.seed)
	build_system.set_records([])
	if not map_store.write(map_data):
		player.emit_status(map_store.last_error)
		return
	await super.new_expedition()

func _medievalise_hud() -> void:
	if not is_instance_valid(hud) or not is_instance_valid(hud.root_control):
		return
	for label in hud.root_control.find_children("*", "Label", true, false):
		var value := str(label.text)
		value = value.replace("PRIMALBOUND", "HOLLOW VALLEY MEDIEVAL")
		value = value.replace("Primalbound", "Hollow Valley Medieval")
		value = value.replace("Mosswatch", "Hollow Vale")
		value = value.replace("companion", "horse")
		value = value.replace("Companion", "Horse")
		label.text = value
	for button in hud.root_control.find_children("*", "Button", true, false):
		var value := str(button.text)
		value = value.replace("VILLAGE", "BUILD")
		value = value.replace("Village", "Town")
		value = value.replace("Companion", "Horse")
		button.text = value
	if hud.has_method("set_status"):
		hud.call("set_status", "One persistent procedural realm. B build / N manage town / ride, gather and defend.")

func raid_start(manual: bool = false) -> bool:
	var started := super.raid_start(manual)
	if started and is_instance_valid(player):
		player.emit_status("RAID! An enemy lord's warband is attacking Hollow Vale.")
	return started

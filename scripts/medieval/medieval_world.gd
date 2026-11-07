class_name MedievalWorld
extends "res://scripts/frontier_siege/frontier_siege_world.gd"

const MAP_HALF := 128.0
const MEDIEVAL_SPAWN := Vector3(0, 0.3, 14)
const ASHCOMBE_CENTER := Vector3(92, 0, -78)
const ASHCOMBE_RESERVED_RADIUS := 24.0
const HOMESTEAD_TARGET := Vector3(0, 0, 0)
const WARBAND_INTERVAL := 90.0

var map_store: MedievalMapStore
var map_data: Dictionary = {}
var map_seed := 1
var build_system: MedievalBuildSystem
var army_units: Array[MedievalArmyUnit] = []
var ashcombe_claim_point: MedievalClaimPoint
var ashcombe_label: Label3D
var warband_timer: Timer
var warband_persist_timer: Timer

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
	_spawn_player_roster()
	_spawn_ashcombe_claim_point()
	_setup_warband_timers()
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

	ashcombe_label = Label3D.new()
	var owner: String = str(map_data.get("ashcombe_owner", "ashcombe"))
	ashcombe_label.text = "HOLLOW VALE / ASHCOMBE" if owner == "player" else "ASHCOMBE HOLDING"
	ashcombe_label.position = Vector3(0, 6.2, 4)
	ashcombe_label.font_size = 34
	ashcombe_label.pixel_size = 0.014
	ashcombe_label.outline_size = 7
	ashcombe_label.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	ashcombe_label.modulate = Color("a9c9ff") if owner == "player" else Color("e5c79d")
	root.add_child(ashcombe_label)

func _spawn_army_unit(side: String, kind: String, id_value: String, position: Vector3, lord: bool = false, roster: bool = false, warband_unit: bool = false) -> MedievalArmyUnit:
	var unit: MedievalArmyUnit = MedievalArmyUnit.new()
	unit.configure(self, side, kind, id_value, lord, roster)
	unit.warband = warband_unit
	unit.position = position
	zone_root.add_child(unit)
	army_units.append(unit)
	return unit

func _spawn_ashcombe_garrison() -> void:
	if str(map_data.get("ashcombe_owner", "ashcombe")) == "player" or bool(map_data.get("ashcombe_defeated", false)):
		return
	var kinds: Array[String] = ["infantry","infantry","infantry","archer","archer","cavalry","infantry"]
	for index in range(kinds.size()):
		var row: int = int(index / 3)
		var col: int = index % 3
		var position: Vector3 = ASHCOMBE_CENTER + Vector3(-4.0 + float(col) * 4.0, 0, 1.5 - float(row) * 4.0)
		var unit: MedievalArmyUnit = _spawn_army_unit("ashcombe", str(kinds[index]), "ashcombe_garrison_%d" % index, position, index == kinds.size() - 1)
		unit.set_order("hold", position)

func _spawn_ashcombe_claim_point() -> void:
	if str(map_data.get("ashcombe_owner", "ashcombe")) == "player" or not bool(map_data.get("ashcombe_defeated", false)):
		return
	if is_instance_valid(ashcombe_claim_point):
		return
	ashcombe_claim_point = MedievalClaimPoint.new()
	ashcombe_claim_point.adventure = self
	ashcombe_claim_point.position = ASHCOMBE_CENTER + Vector3(0, 0, 4)
	zone_root.add_child(ashcombe_claim_point)

func claim_ashcombe() -> void:
	if str(map_data.get("ashcombe_owner", "ashcombe")) == "player":
		player.emit_status("Ashcombe Holding already belongs to Hollow Vale.")
		return
	if not bool(map_data.get("ashcombe_defeated", false)):
		player.emit_status("Defeat Lord Ashcombe and his garrison before claiming the holding.")
		return
	map_data["ashcombe_owner"] = "player"
	if not map_store.write(map_data):
		player.emit_status(map_store.last_error)
		return
	if is_instance_valid(ashcombe_claim_point):
		ashcombe_claim_point.queue_free()
	if is_instance_valid(ashcombe_label):
		ashcombe_label.text = "HOLLOW VALE / ASHCOMBE"
		ashcombe_label.modulate = Color("a9c9ff")
	if is_instance_valid(warband_timer):
		warband_timer.stop()
	player.emit_status("ASHCOMBE HOLDING CLAIMED / its land is now yours to build on.")
	save_progress(false)

func player_building_forbidden(point: Vector3, _kind: String) -> bool:
	return str(map_data.get("ashcombe_owner", "ashcombe")) != "player" and point.distance_to(ASHCOMBE_CENTER) < ASHCOMBE_RESERVED_RADIUS

func _army_counts() -> Dictionary:
	return (map_data.get("army", {"infantry":0,"archer":0,"cavalry":0}) as Dictionary)

func army_count(kind: String) -> int:
	return int(_army_counts().get(kind, 0))

func total_army_count() -> int:
	return army_count("infantry") + army_count("archer") + army_count("cavalry")

func _world_building_count(kind: String) -> int:
	var total: int = 0
	for value in build_system.records:
		var record := value as Dictionary
		if str(record.get("kind", "")) == kind:
			total += 1
	return total

func has_world_building(kind: String) -> bool:
	return _world_building_count(kind) > 0

func blacksmith_arms() -> int:
	return int(map_data.get("blacksmith_arms", 0))

func forge_arms() -> bool:
	if not has_world_building("blacksmith"):
		player.emit_status("Build a Blacksmith before forging military arms.")
		return false
	if in_combat() or raid_active:
		player.emit_status("Finish combat before using the Blacksmith.")
		return false
	var state: FrontierSiegeState = fstate as FrontierSiegeState
	var cost: Dictionary = {"Ash Ore":2, "Flint":2, "Mosswood":1}
	for item in cost:
		if state.available_material(str(item)) < int(cost[item]):
			player.emit_status("Forge arms needs 2 Ash Ore + 2 Flint + 1 Mosswood.")
			return false
	var state_before: Dictionary = state.snapshot()
	var map_before: Dictionary = map_data.duplicate(true)
	for item in cost:
		state._spend_material(str(item), int(cost[item]))
	map_data["blacksmith_arms"] = blacksmith_arms() + 1
	if not map_store.write(map_data) or not save_progress(false):
		state.restore(state_before)
		map_data = map_before
		map_store.write(map_before)
		player.emit_status("Forging rolled back because the save could not be verified.")
		return false
	player.emit_status("Blacksmith forged one military arms set. Stock: %d." % blacksmith_arms())
	return true

func recruit_army_unit(kind: String) -> bool:
	if kind not in ["infantry","archer","cavalry"]:
		return false
	if in_combat() or raid_active:
		player.emit_status("Finish combat before recruiting troops.")
		return false
	if kind in ["infantry","archer"] and not has_world_building("barracks"):
		player.emit_status("Build a Barracks before recruiting infantry or archers.")
		return false
	if kind == "cavalry" and not has_world_building("stable"):
		player.emit_status("Build a Stable before recruiting cavalry.")
		return false
	if total_army_count() >= 24:
		player.emit_status("Your current retinue cap is 24 troops.")
		return false
	var arms_needed: int = 2 if kind == "cavalry" else 1
	var coin_cost: int = int({"infantry":18, "archer":22, "cavalry":40}[kind])
	if blacksmith_arms() < arms_needed:
		player.emit_status("Need %d forged arms set%s." % [arms_needed, "" if arms_needed == 1 else "s"])
		return false
	var state: FrontierSiegeState = fstate as FrontierSiegeState
	if state.coins < int(coin_cost):
		player.emit_status("Need %d coins to recruit this unit." % int(coin_cost))
		return false
	var state_before: Dictionary = state.snapshot()
	var map_before: Dictionary = map_data.duplicate(true)
	state.coins -= int(coin_cost)
	map_data["blacksmith_arms"] = blacksmith_arms() - arms_needed
	var army: Dictionary = _army_counts().duplicate(true)
	army[kind] = int(army.get(kind, 0)) + 1
	map_data["army"] = army
	if not map_store.write(map_data) or not save_progress(false):
		state.restore(state_before)
		map_data = map_before
		map_store.write(map_before)
		player.emit_status("Recruitment rolled back because the save could not be verified.")
		return false
	var index: int = total_army_count()
	var spawn: Vector3 = HOMESTEAD_TARGET + Vector3(-4.0 + float(index % 5) * 2.0, 0, 7.0 + float(index / 5) * 1.8)
	var unit: MedievalArmyUnit = _spawn_army_unit("player", kind, "player_%s_%d" % [kind, Time.get_ticks_msec()], spawn, false, true)
	unit.set_order("hold", spawn)
	player.emit_status("%s recruited. Retinue: %d/24." % [kind.capitalize(), total_army_count()])
	return true

func _spawn_player_roster() -> void:
	var slot: int = 0
	for kind in ["infantry","archer","cavalry"]:
		for index in range(army_count(kind)):
			var spawn: Vector3 = HOMESTEAD_TARGET + Vector3(-5.0 + float(slot % 6) * 2.0, 0, 7.0 + float(slot / 6) * 1.8)
			var unit: MedievalArmyUnit = _spawn_army_unit("player", kind, "player_%s_%d" % [kind, index], spawn, false, true)
			unit.set_order("hold", spawn)
			slot += 1

func order_player_army(order_name: String) -> void:
	var target: Vector3 = HOMESTEAD_TARGET + Vector3(0, 0, 7)
	if order_name == "march":
		target = ASHCOMBE_CENTER + Vector3(0, 0, 14)
	elif order_name == "follow":
		target = player.global_position
	for unit in army_units:
		if is_instance_valid(unit) and not unit.dead and unit.faction == "player":
			unit.set_order(order_name, target)
	player.emit_status({"march":"Retinue ordered to march on Ashcombe.","follow":"Retinue ordered to follow your lord.","hold":"Retinue rallied at Hollow Vale."}.get(order_name, "Army order updated."))

func army_unit_defeated(unit: MedievalArmyUnit) -> void:
	if unit.persist_roster and unit.faction == "player":
		var army: Dictionary = _army_counts().duplicate(true)
		army[unit.unit_type] = maxi(0, int(army.get(unit.unit_type, 0)) - 1)
		map_data["army"] = army
		map_store.write(map_data)
		save_progress(false)
		player.emit_status("%s has fallen. Retinue: %d/24." % [unit.display_name, total_army_count()])
	if unit.faction == "ashcombe" and unit.unit_id.begins_with("ashcombe_garrison_"):
		var remaining: int = 0
		for candidate in army_units:
			if is_instance_valid(candidate) and candidate != unit and not candidate.dead and candidate.faction == "ashcombe" and candidate.unit_id.begins_with("ashcombe_garrison_"):
				remaining += 1
		if remaining == 0:
			map_data["ashcombe_defeated"] = true
			map_store.write(map_data)
			_spawn_ashcombe_claim_point()
			player.emit_status("ASHCOMBE GARRISON DEFEATED / enter the holding and claim it.")

func _setup_warband_timers() -> void:
	if testing or str(map_data.get("ashcombe_owner", "ashcombe")) == "player":
		return
	warband_timer = Timer.new()
	warband_timer.one_shot = false
	warband_timer.wait_time = maxf(10.0, WARBAND_INTERVAL - float(map_data.get("warband_clock", 0.0)))
	warband_timer.timeout.connect(_spawn_enemy_warband)
	add_child(warband_timer)
	warband_timer.start()
	warband_persist_timer = Timer.new()
	warband_persist_timer.wait_time = 10.0
	warband_persist_timer.timeout.connect(_persist_warband_clock)
	add_child(warband_persist_timer)
	warband_persist_timer.start()

func _persist_warband_clock() -> void:
	if not is_instance_valid(warband_timer):
		return
	map_data["warband_clock"] = clampf(WARBAND_INTERVAL - warband_timer.time_left, 0.0, WARBAND_INTERVAL)
	map_store.write(map_data)

func _enemy_warband_active() -> bool:
	for unit in army_units:
		if is_instance_valid(unit) and not unit.dead and unit.faction == "ashcombe" and unit.warband:
			return true
	return false

func _spawn_enemy_warband() -> void:
	if str(map_data.get("ashcombe_owner", "ashcombe")) == "player" or _enemy_warband_active():
		return
	map_data["warband_clock"] = 0.0
	map_store.write(map_data)
	if is_instance_valid(warband_timer):
		warband_timer.wait_time = WARBAND_INTERVAL
	for index in range(4):
		var kind: String = "archer" if index == 3 else "infantry"
		var spawn: Vector3 = ASHCOMBE_CENTER + Vector3(-3.0 + float(index) * 2.0, 0, 14.0)
		var unit: MedievalArmyUnit = _spawn_army_unit("ashcombe", kind, "warband_%d_%d" % [Time.get_ticks_msec(), index], spawn, false, false, true)
		unit.set_order("march", HOMESTEAD_TARGET)
	player.emit_status("ASHCOMBE WARBAND ON THE ROAD / enemy troops are marching toward Hollow Vale.")

func enemy_warband_arrived(unit: MedievalArmyUnit) -> void:
	if not is_instance_valid(unit) or unit.dead:
		return
	var state: FrontierSiegeState = fstate as FrontierSiegeState
	var stolen: int = 0
	for item in state.village_stock.keys():
		if stolen >= 8:
			break
		var take: int = mini(int(state.village_stock[item]), 8 - stolen)
		if take > 0:
			state.village_stock[item] = int(state.village_stock[item]) - take
			stolen += take
			if int(state.village_stock[item]) <= 0:
				state.village_stock.erase(item)
	state.changed.emit()
	unit.dead = true
	unit.queue_free()
	save_progress(false)
	player.emit_status("Ashcombe raiders reached Hollow Vale and stole %d material units." % stolen)

func encounter_defeated(enemy: FrontierEnemy) -> void:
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
	army_units.clear()
	ashcombe_claim_point = null
	ashcombe_label = null
	region = 0
	tier = 1
	in_dungeon = false
	_build_zone()
	_reset_actor_positions()
	if not await _await_navigation():
		return
	player.global_position = WorldNavigation.nearest(player, player.global_position) + Vector3(0, 0.15, 0)
	_spawn_ashcombe_garrison()
	_spawn_player_roster()
	_spawn_ashcombe_claim_point()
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
	return "ONE REALM / seed %d\nB build / N town / K kingdom / Ashcombe lies south-east." % map_seed

func new_expedition() -> void:
	if transitioning:
		return
	map_data = map_store.fresh()
	map_seed = int(map_data.seed)
	build_system.setup(self, map_store, map_data)
	if is_instance_valid(warband_timer):
		warband_timer.stop()
		warband_timer.queue_free()
		warband_timer = null
	if is_instance_valid(warband_persist_timer):
		warband_persist_timer.stop()
		warband_persist_timer.queue_free()
		warband_persist_timer = null
	if not map_store.write(map_data):
		player.emit_status(map_store.last_error)
		return
	await super.new_expedition()
	_setup_warband_timers()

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

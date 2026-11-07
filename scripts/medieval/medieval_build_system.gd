class_name MedievalBuildSystem
extends Node

const ECONOMY_TYPES := ["home", "cottage", "lumber", "garden", "quarry", "store"]
const ORDER := ["home", "cottage", "lumber", "garden", "quarry", "store", "blacksmith", "barracks", "stable", "wall", "gate", "road"]
const TITLES := {
	"home": "Manor House",
	"cottage": "Cottage",
	"lumber": "Lumber Camp",
	"garden": "Farm",
	"quarry": "Quarry",
	"store": "Storehouse",
	"blacksmith": "Blacksmith",
	"barracks": "Barracks",
	"stable": "Stable",
	"wall": "Palisade Wall",
	"gate": "Palisade Gate",
	"road": "Road"
}
const SIZES := {
	"home": Vector3(7.0, 3.0, 6.0),
	"cottage": Vector3(6.0, 2.8, 5.0),
	"lumber": Vector3(7.0, 2.6, 6.0),
	"garden": Vector3(8.0, 0.3, 8.0),
	"quarry": Vector3(7.0, 1.6, 7.0),
	"store": Vector3(7.0, 3.2, 6.0),
	"blacksmith": Vector3(7.0, 3.0, 6.0),
	"barracks": Vector3(9.0, 3.4, 7.0),
	"stable": Vector3(9.0, 3.0, 7.0),
	"wall": Vector3(4.0, 2.8, 0.45),
	"gate": Vector3(5.0, 3.4, 0.7),
	"road": Vector3(4.0, 0.08, 4.0)
}
const WORLD_COSTS := {
	"blacksmith": {"Mosswood":20, "Flint":14, "Ash Ore":5},
	"barracks": {"Mosswood":26, "Mosswood Fibre":10, "Flint":12},
	"stable": {"Mosswood":22, "Mosswood Fibre":12, "Flint":8},
	"wall": {"Mosswood":3},
	"gate": {"Mosswood":8, "Flint":2},
	"road": {"Flint":1}
}

var world: Node
var store: MedievalMapStore
var map_data: Dictionary = {}
var records: Array = []
var active: bool = false
var selected_index: int = 0
var rotation_degrees_value: float = 0.0
var ghost: MeshInstance3D
var overlay: CanvasLayer
var panel: PanelContainer
var label: Label
var status: Label
var current_point: Vector3 = Vector3.ZERO
var current_valid: bool = false

func setup(target: Node, map_store: MedievalMapStore, data: Dictionary) -> void:
	world = target
	store = map_store
	map_data = data
	records = (data.get("buildings", []) as Array).duplicate(true)

func activate_runtime() -> void:
	if is_instance_valid(overlay):
		return
	_create_overlay()
	_create_ghost()
	set_process(true)
	_refresh_overlay()

func set_records(value: Array) -> void:
	records = value.duplicate(true)
	map_data.buildings = records.duplicate(true)

func rebind_zone() -> void:
	for record in records:
		_spawn_visual(record)

func is_active() -> bool:
	return active

func set_active(value: bool) -> void:
	active = value
	if is_instance_valid(ghost):
		ghost.visible = active
	if is_instance_valid(panel):
		panel.visible = active
	if active:
		world.player.cancel_action()
		world.player.emit_status("BUILD MODE: 1-9 buildings / 0 wall / G gate / T road / R rotate / left-click place.")
	else:
		current_valid = false
	_refresh_overlay()

func toggle() -> void:
	if world.transitioning or world.in_combat() or world.is_riding():
		world.player.emit_status("Dismount and leave combat before building.")
		return
	set_active(not active)

func _create_overlay() -> void:
	overlay = CanvasLayer.new()
	overlay.name = "MedievalBuildOverlay"
	world.add_child(overlay)
	panel = PanelContainer.new()
	panel.offset_left = 18
	panel.offset_top = 158
	panel.offset_right = 570
	panel.offset_bottom = 292
	overlay.add_child(panel)
	var box: VBoxContainer = VBoxContainer.new()
	panel.add_child(box)
	label = Label.new()
	label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	box.add_child(label)
	status = Label.new()
	status.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	box.add_child(status)
	panel.hide()

func _create_ghost() -> void:
	ghost = MeshInstance3D.new()
	ghost.name = "BuildingGhost"
	var mesh: BoxMesh = BoxMesh.new()
	ghost.mesh = mesh
	var material: StandardMaterial3D = StandardMaterial3D.new()
	material.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	material.albedo_color = Color(0.35, 0.85, 0.45, 0.42)
	ghost.material_override = material
	world.add_child(ghost)
	ghost.hide()
	_refresh_ghost_mesh()

func _selected_kind() -> String:
	return str(ORDER[selected_index])

func _select_kind(kind: String) -> void:
	var index: int = ORDER.find(kind)
	if index < 0:
		return
	selected_index = index
	if kind in ["wall", "gate", "road"]:
		rotation_degrees_value = snappedf(rotation_degrees_value, 90.0)
	else:
		rotation_degrees_value = 0.0
	_refresh_ghost_mesh()

func _refresh_ghost_mesh() -> void:
	if not is_instance_valid(ghost):
		return
	var mesh: BoxMesh = ghost.mesh as BoxMesh
	mesh.size = SIZES[_selected_kind()]
	_refresh_overlay()

func _cost_text(kind: String) -> String:
	if kind in ECONOMY_TYPES:
		return HomesteadCatalog.cost_text(kind)
	var cost: Dictionary = WORLD_COSTS.get(kind, {})
	if cost.is_empty():
		return "No material cost"
	return SettlementCatalog.cost_text(cost)

func _refresh_overlay() -> void:
	if not is_instance_valid(label):
		return
	var kind: String = _selected_kind()
	label.text = "BUILD [B] / %s / %s\n1 Manor  2 Cottage  3 Lumber  4 Farm  5 Quarry  6 Store  7 Smith  8 Barracks  9 Stable  0 Wall  G Gate  T Road" % [TITLES[kind], _cost_text(kind)]
	status.text = ("Ready to place" if current_valid else "Move the cursor to clear ground") + " / R rotate / Rotation %d° / %d pieces" % [int(rotation_degrees_value), records.size()]

func handle_input(event: InputEvent) -> bool:
	if not active:
		return false
	if event is InputEventKey and event.pressed and not event.echo:
		var code: int = event.physical_keycode if event.physical_keycode != 0 else event.keycode
		if code >= KEY_1 and code <= KEY_9:
			selected_index = code - KEY_1
			rotation_degrees_value = 0.0
			_refresh_ghost_mesh()
			return true
		if code == KEY_0:
			_select_kind("wall")
			return true
		if code == KEY_G:
			_select_kind("gate")
			return true
		if code == KEY_T:
			_select_kind("road")
			return true
		if code == KEY_R:
			rotation_degrees_value = fmod(rotation_degrees_value + 90.0, 360.0)
			_refresh_overlay()
			return true
	if event is InputEventMouseButton and event.pressed:
		if event.button_index == MOUSE_BUTTON_RIGHT:
			set_active(false)
			return true
		if event.button_index == MOUSE_BUTTON_LEFT:
			_place_selected()
			return true
	return false

func _process(_delta: float) -> void:
	if not active or not is_instance_valid(world.camera_controller):
		return
	var camera: Camera3D = world.camera_controller.get_camera()
	if not is_instance_valid(camera):
		return
	var mouse: Vector2 = world.get_viewport().get_mouse_position()
	var origin: Vector3 = camera.project_ray_origin(mouse)
	var direction: Vector3 = camera.project_ray_normal(mouse)
	var hit: Variant = Plane(Vector3.UP, 0.0).intersects_ray(origin, direction)
	if hit == null:
		current_valid = false
		ghost.hide()
		_refresh_overlay()
		return
	var p: Vector3 = hit as Vector3
	p.x = snappedf(clampf(p.x, -118.0, 118.0), 0.5)
	p.z = snappedf(clampf(p.z, -118.0, 118.0), 0.5)
	p.y = float((SIZES[_selected_kind()] as Vector3).y) * 0.5
	current_point = p
	current_valid = _placement_clear(p, _selected_kind())
	ghost.visible = true
	ghost.global_position = p
	ghost.rotation_degrees.y = rotation_degrees_value
	var material: StandardMaterial3D = ghost.material_override as StandardMaterial3D
	material.albedo_color = Color(0.35, 0.85, 0.45, 0.42) if current_valid else Color(0.9, 0.25, 0.2, 0.42)
	_refresh_overlay()

func _placement_clear(point: Vector3, kind: String) -> bool:
	if Vector2(point.x, point.z).length() > 116.0:
		return false
	if Vector2(point.x - HomesteadCatalog.BOARD.x, point.z - HomesteadCatalog.BOARD.z).length() < 5.5 and kind != "road":
		return false
	if world.has_method("player_building_forbidden") and bool(world.call("player_building_forbidden", point, kind)):
		return false
	var size: Vector3 = SIZES[kind]
	for record_value in records:
		var record: Dictionary = record_value as Dictionary
		var other_kind: String = str(record.kind)
		var other_size: Vector3 = SIZES.get(other_kind, Vector3(6, 3, 6))
		if kind == "road" or other_kind == "road":
			continue
		if absf(point.x - float(record.x)) < (size.x + other_size.x) * 0.5 + 0.6 and absf(point.z - float(record.z)) < (size.z + other_size.z) * 0.5 + 0.6:
			return false
	return true

func _next_plot() -> int:
	var state: SettlementState = world.fstate as SettlementState
	for plot in range(HomesteadCatalog.PLOTS):
		if state.building_at(plot).is_empty() and not state.removed_plots.has(plot):
			return plot
	return -1

func _can_afford_world(state: SettlementState, kind: String) -> bool:
	var cost: Dictionary = WORLD_COSTS.get(kind, {})
	return state.afford_cost(cost)

func _spend_world_cost(state: SettlementState, kind: String) -> void:
	var cost: Dictionary = WORLD_COSTS.get(kind, {})
	for item in cost:
		state._spend_material(str(item), int(cost[item]))
	state.changed.emit()

func _place_selected() -> void:
	if not current_valid:
		world.player.emit_status("That spot is blocked, reserved by another lord, or outside the buildable realm.")
		return
	if records.size() >= MedievalMapStore.BUILDING_LIMIT:
		world.player.emit_status("World construction limit reached for this development build.")
		return

	var kind: String = _selected_kind()
	var state: SettlementState = world.fstate as SettlementState
	var state_before: Dictionary = state.snapshot()
	var records_before: Array = records.duplicate(true)
	var map_before: Dictionary = map_data.duplicate(true)
	var plot: int = -1

	if kind in ECONOMY_TYPES:
		plot = _next_plot()
		if plot < 0:
			world.player.emit_status("All %d economy structure slots are in use." % HomesteadCatalog.PLOTS)
			return
		if not state.build(plot, kind):
			world.player.emit_status(state.last_result)
			return
	else:
		if not _can_afford_world(state, kind):
			world.player.emit_status("Need %s. Nothing was spent." % _cost_text(kind))
			return
		_spend_world_cost(state, kind)

	var record: Dictionary = {
		"kind": kind,
		"plot": plot,
		"x": current_point.x,
		"z": current_point.z,
		"rotation": rotation_degrees_value
	}
	records.append(record)
	map_data.buildings = records.duplicate(true)

	if not store.write(map_data):
		state.restore(state_before)
		records = records_before
		map_data = map_before
		world.player.emit_status(store.last_error)
		return

	if not world.save_progress(false):
		state.restore(state_before)
		records = records_before
		map_data = map_before
		store.write(map_before)
		world.player.emit_status("Placement rolled back because the settlement save could not be verified.")
		return

	_spawn_visual(record)
	world.rebake_medieval_navigation()
	world.player.emit_status("%s placed. %s" % [TITLES[kind], state.last_result if kind in ECONOMY_TYPES else "Construction materials spent."])
	current_valid = false

func _spawn_visual(record: Dictionary) -> void:
	if not is_instance_valid(world.scenery):
		return
	var kind: String = str(record.kind)
	var pos: Vector3 = Vector3(float(record.x), 0.0, float(record.z))
	var angle: float = deg_to_rad(float(record.rotation))
	var root: Node3D = Node3D.new()
	root.name = "Placed_%s_%s" % [kind, str(record.plot)]
	root.position = pos
	root.rotation.y = angle
	world.scenery.add_child(root)
	match kind:
		"home":
			_house(root, Vector3(7, 3, 6), Color("8a765b"))
			_block_for_rotation(pos, Vector3(7, 3, 6), angle)
		"cottage":
			_house(root, Vector3(6, 2.8, 5), Color("927b5e"))
			_block_for_rotation(pos, Vector3(6, 2.8, 5), angle)
		"lumber":
			_lumber(root)
			_block_for_rotation(pos, Vector3(5.5, 2.4, 4.8), angle)
		"garden":
			_farm(root)
		"quarry":
			_quarry(root)
			_block_for_rotation(pos, Vector3(5.5, 1.6, 5.5), angle)
		"store":
			_storehouse(root)
			_block_for_rotation(pos, Vector3(7, 3.2, 6), angle)
		"blacksmith":
			_blacksmith(root)
			_block_for_rotation(pos, Vector3(7, 3, 6), angle)
		"barracks":
			_barracks(root)
			_block_for_rotation(pos, Vector3(9, 3.4, 7), angle)
		"stable":
			_stable(root)
			_block_for_rotation(pos, Vector3(9, 3, 7), angle)
		"wall":
			_wall(root)
			_block_for_rotation(pos, Vector3(4, 2.8, 0.45), angle)
		"gate":
			_gate(root)
		"road":
			_road(root)

func _block_for_rotation(pos: Vector3, size: Vector3, angle: float) -> void:
	var quarter_turn: bool = absf(sin(angle)) > 0.5
	var footprint: Vector3 = Vector3(size.z, size.y, size.x) if quarter_turn else size
	world.scenery.block(pos + Vector3(0, footprint.y * 0.5, 0), footprint)

func _house(root: Node3D, size: Vector3, wall_color: Color) -> void:
	world.scenery.box(root, Vector3(0, size.y * 0.5, 0), size, wall_color)
	world.scenery.box(root, Vector3(0, size.y + 0.35, 0), Vector3(size.x + 0.7, 0.45, size.z + 0.7), Color("493427"))
	world.scenery.box(root, Vector3(0, 1.1, size.z * 0.5 + 0.04), Vector3(1.2, 2.1, 0.12), Color("38291f"))
	for x_value in [-size.x * 0.3, size.x * 0.3]:
		world.scenery.box(root, Vector3(float(x_value), 1.7, size.z * 0.5 + 0.08), Vector3(0.7, 0.7, 0.1), Color("c7a35c"))

func _lumber(root: Node3D) -> void:
	world.scenery.box(root, Vector3(0, 0.15, 0), Vector3(6.5, 0.3, 5.5), Color("695239"))
	for x_value in [-2.3, 2.3]:
		for z_value in [-1.8, 1.8]:
			world.scenery.post(root, Vector3(float(x_value), 1.4, float(z_value)), 0.12, 2.8, Color("4e3928"))
	world.scenery.box(root, Vector3(0, 2.8, 0), Vector3(5.6, 0.25, 4.6), Color("40533a"))
	for index in range(5):
		var log: MeshInstance3D = world.scenery.post(root, Vector3(-1.6 + index * 0.7, 0.55, 1.2), 0.22, 2.4, Color("5b402a"))
		log.rotation.z = PI / 2.0

func _farm(root: Node3D) -> void:
	world.scenery.box(root, Vector3(0, 0.04, 0), Vector3(8, 0.08, 8), Color("66563c"))
	for row in range(6):
		for col in range(7):
			var x: float = -3.0 + float(col)
			var z: float = -2.5 + float(row)
			world.scenery.post(root, Vector3(x, 0.28, z), 0.035, 0.55, Color("6f8b4d"))

func _quarry(root: Node3D) -> void:
	for index in range(8):
		var angle: float = TAU * float(index) / 8.0
		world.scenery.rock(root, Vector3(cos(angle) * 2.2, 0, sin(angle) * 2.2), Vector3(0.9, 0.7, 0.8), Color("77766e"), 1700 + index)
	world.scenery.box(root, Vector3(0, 0.12, 0), Vector3(2.0, 0.24, 2.0), Color("4e4941"))

func _storehouse(root: Node3D) -> void:
	_house(root, Vector3(7, 3.2, 6), Color("756047"))
	for x_value in [-2.0, 0.0, 2.0]:
		world.scenery.box(root, Vector3(float(x_value), 0.65, 2.1), Vector3(1.1, 1.1, 1.1), Color("4c3a2a"))

func _blacksmith(root: Node3D) -> void:
	_house(root, Vector3(7, 3, 6), Color("675b50"))
	world.scenery.box(root, Vector3(2.1, 0.7, 1.4), Vector3(1.5, 1.4, 1.5), Color("363331"))
	world.scenery.post(root, Vector3(2.1, 1.75, 1.4), 0.42, 1.1, Color("6f3a24"))
	world.scenery.box(root, Vector3(-2.0, 0.8, 1.4), Vector3(1.4, 1.0, 0.9), Color("4a4947"))

func _barracks(root: Node3D) -> void:
	_house(root, Vector3(9, 3.4, 7), Color("706451"))
	for x_value in [-2.8, 0.0, 2.8]:
		world.scenery.post(root, Vector3(float(x_value), 1.0, 4.0), 0.12, 2.0, Color("4c3828"))
		world.scenery.box(root, Vector3(float(x_value), 1.25, 4.0), Vector3(0.9, 0.16, 0.16), Color("8c7047"))

func _stable(root: Node3D) -> void:
	world.scenery.box(root, Vector3(0, 0.12, 0), Vector3(9, 0.24, 7), Color("6a563c"))
	for x_value in [-3.7, 0.0, 3.7]:
		for z_value in [-2.6, 2.6]:
			world.scenery.post(root, Vector3(float(x_value), 1.6, float(z_value)), 0.14, 3.2, Color("4a3425"))
	world.scenery.box(root, Vector3(0, 3.15, 0), Vector3(8.4, 0.28, 6.4), Color("40503a"))
	for x_value in [-2.7, 0.0, 2.7]:
		world.scenery.box(root, Vector3(float(x_value), 0.75, 1.1), Vector3(0.12, 1.5, 4.1), Color("5b422e"))

func _wall(root: Node3D) -> void:
	for index in range(9):
		var x: float = -1.8 + float(index) * 0.45
		world.scenery.post(root, Vector3(x, 1.4, 0), 0.22, 2.8, Color("503724"), 0.08)
	world.scenery.box(root, Vector3(0, 0.9, 0.08), Vector3(4.0, 0.18, 0.20), Color("332419"))
	world.scenery.box(root, Vector3(0, 1.8, 0.08), Vector3(4.0, 0.18, 0.20), Color("332419"))

func _gate(root: Node3D) -> void:
	for x_value in [-2.1, 2.1]:
		world.scenery.post(root, Vector3(float(x_value), 1.7, 0), 0.34, 3.4, Color("3b2a1e"))
	world.scenery.box(root, Vector3(0, 3.15, 0), Vector3(5.0, 0.35, 0.55), Color("493321"))
	world.scenery.box(root, Vector3(-1.45, 1.25, 0), Vector3(1.7, 2.5, 0.18), Color("62432a"))
	world.scenery.box(root, Vector3(1.45, 1.25, 0), Vector3(1.7, 2.5, 0.18), Color("62432a"))

func _road(root: Node3D) -> void:
	world.scenery.box(root, Vector3(0, 0.03, 0), Vector3(4.0, 0.06, 4.0), Color("786b50"))

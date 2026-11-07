class_name MedievalBuildSystem
extends Node

const ORDER = ["home", "cottage", "lumber", "garden", "quarry", "store"]
const TITLES = {
	"home": "House",
	"cottage": "Cottage",
	"lumber": "Lumber Camp",
	"garden": "Farm",
	"quarry": "Quarry",
	"store": "Storehouse"
}
const SIZES = {
	"home": Vector3(7.0, 3.0, 6.0),
	"cottage": Vector3(6.0, 2.8, 5.0),
	"lumber": Vector3(7.0, 2.6, 6.0),
	"garden": Vector3(8.0, 0.3, 8.0),
	"quarry": Vector3(7.0, 1.6, 7.0),
	"store": Vector3(7.0, 3.2, 6.0)
}

var world: Node
var store: MedievalMapStore
var map_data: Dictionary = {}
var records: Array = []
var active = false
var selected_index = 0
var rotation_degrees_value = 0.0
var ghost: MeshInstance3D
var overlay: CanvasLayer
var panel: PanelContainer
var label: Label
var status: Label
var current_point = Vector3.ZERO
var current_valid = false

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
		world.player.emit_status("BUILD MODE: 1-6 choose a building, R rotates, left-click places, right-click or B exits.")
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
	panel.offset_top = 170
	panel.offset_right = 415
	panel.offset_bottom = 270
	overlay.add_child(panel)
	var box = VBoxContainer.new()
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
	var mesh = BoxMesh.new()
	ghost.mesh = mesh
	var material = StandardMaterial3D.new()
	material.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	material.albedo_color = Color(0.35, 0.85, 0.45, 0.42)
	ghost.material_override = material
	world.add_child(ghost)
	ghost.hide()
	_refresh_ghost_mesh()

func _refresh_ghost_mesh() -> void:
	if not is_instance_valid(ghost):
		return
	var mesh = ghost.mesh as BoxMesh
	mesh.size = SIZES[ORDER[selected_index]]
	_refresh_overlay()

func _refresh_overlay() -> void:
	if not is_instance_valid(label):
		return
	var kind = ORDER[selected_index]
	label.text = "BUILD [B]  /  %s\n1 House  2 Cottage  3 Lumber  4 Farm  5 Quarry  6 Storehouse  /  R rotate" % TITLES[kind]
	status.text = ("Ready to place" if current_valid else "Move the cursor to clear ground") + "  /  Rotation %d°" % int(rotation_degrees_value)

func handle_input(event: InputEvent) -> bool:
	if not active:
		return false
	if event is InputEventKey and event.pressed and not event.echo:
		var code: int = event.physical_keycode if event.physical_keycode != 0 else event.keycode
		if code >= KEY_1 and code <= KEY_6:
			selected_index = code - KEY_1
			rotation_degrees_value = 0.0
			_refresh_ghost_mesh()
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
	var camera = world.camera_controller.get_camera()
	if not is_instance_valid(camera):
		return
	var mouse = world.get_viewport().get_mouse_position()
	var origin = camera.project_ray_origin(mouse)
	var direction = camera.project_ray_normal(mouse)
	var hit: Variant = Plane(Vector3.UP, 0.0).intersects_ray(origin, direction)
	if hit == null:
		current_valid = false
		ghost.hide()
		_refresh_overlay()
		return
	var p = hit as Vector3
	p.x = snappedf(clampf(p.x, -118.0, 118.0), 0.5)
	p.z = snappedf(clampf(p.z, -118.0, 118.0), 0.5)
	p.y = SIZES[ORDER[selected_index]].y * 0.5
	current_point = p
	current_valid = _placement_clear(p, ORDER[selected_index])
	ghost.visible = true
	ghost.global_position = p
	ghost.rotation_degrees.y = rotation_degrees_value
	var material = ghost.material_override as StandardMaterial3D
	material.albedo_color = Color(0.35, 0.85, 0.45, 0.42) if current_valid else Color(0.9, 0.25, 0.2, 0.42)
	_refresh_overlay()

func _placement_clear(point: Vector3, kind: String) -> bool:
	if Vector2(point.x, point.z).length() > 116.0:
		return false
	if Vector2(point.x - HomesteadCatalog.BOARD.x, point.z - HomesteadCatalog.BOARD.z).length() < 5.5:
		return false
	var size: Vector3 = SIZES[kind]
	for record in records:
		var other_kind = str(record.kind)
		var other_size: Vector3 = SIZES.get(other_kind, Vector3(6, 3, 6))
		if absf(point.x - float(record.x)) < (size.x + other_size.x) * 0.5 + 1.0 and absf(point.z - float(record.z)) < (size.z + other_size.z) * 0.5 + 1.0:
			return false
	return true

func _next_plot() -> int:
	var state = world.fstate as SettlementState
	for plot in range(HomesteadCatalog.PLOTS):
		if state.building_at(plot).is_empty() and not state.removed_plots.has(plot):
			return plot
	return -1

func _place_selected() -> void:
	if not current_valid:
		world.player.emit_status("That spot is blocked or outside the buildable world.")
		return
	var kind: String = str(ORDER[selected_index])
	var state: SettlementState = world.fstate as SettlementState
	var plot: int = _next_plot()
	if plot < 0:
		world.player.emit_status("This prototype currently supports ten economy-linked buildings.")
		return

	var state_before: Dictionary = state.snapshot()
	var records_before: Array = records.duplicate(true)
	var map_before: Dictionary = map_data.duplicate(true)

	if not state.build(plot, kind):
		world.player.emit_status(state.last_result)
		return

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
		world.player.emit_status("Building placement was rolled back because the settlement save could not be verified.")
		return

	_spawn_visual(record)
	world.rebake_medieval_navigation()
	world.player.emit_status("%s placed. %s" % [TITLES[kind], state.last_result])
	current_valid = false

func _spawn_visual(record: Dictionary) -> void:
	if not is_instance_valid(world.scenery):
		return
	var kind = str(record.kind)
	var pos = Vector3(float(record.x), 0.0, float(record.z))
	var angle = deg_to_rad(float(record.rotation))
	var root = Node3D.new()
	root.name = "Placed_%s_%d" % [kind, int(record.plot)]
	root.position = pos
	root.rotation.y = angle
	world.scenery.add_child(root)
	match kind:
		"home":
			_house(root, Vector3(7, 3, 6), Color("8a765b"))
			world.scenery.block(pos + Vector3(0, 1.5, 0), Vector3(7, 3, 6))
		"cottage":
			_house(root, Vector3(6, 2.8, 5), Color("927b5e"))
			world.scenery.block(pos + Vector3(0, 1.4, 0), Vector3(6, 2.8, 5))
		"lumber":
			_lumber(root)
			world.scenery.block(pos + Vector3(0, 1.2, 0), Vector3(5.5, 2.4, 4.8))
		"garden":
			_farm(root)
		"quarry":
			_quarry(root)
			world.scenery.block(pos + Vector3(0, 0.8, 0), Vector3(5.5, 1.6, 5.5))
		"store":
			_storehouse(root)
			world.scenery.block(pos + Vector3(0, 1.6, 0), Vector3(7, 3.2, 6))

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
	for i in range(5):
		var log = world.scenery.post(root, Vector3(-1.6 + i * 0.7, 0.55, 1.2), 0.22, 2.4, Color("5b402a"))
		log.rotation.z = PI / 2.0

func _farm(root: Node3D) -> void:
	world.scenery.box(root, Vector3(0, 0.04, 0), Vector3(8, 0.08, 8), Color("66563c"))
	for row in range(6):
		for col in range(7):
			var x = -3.0 + col
			var z = -2.5 + row
			world.scenery.post(root, Vector3(x, 0.28, z), 0.035, 0.55, Color("6f8b4d"))

func _quarry(root: Node3D) -> void:
	for i in range(8):
		var angle = TAU * float(i) / 8.0
		world.scenery.rock(root, Vector3(cos(angle) * 2.2, 0, sin(angle) * 2.2), Vector3(0.9, 0.7, 0.8), Color("77766e"), 1700 + i)
	world.scenery.box(root, Vector3(0, 0.12, 0), Vector3(2.0, 0.24, 2.0), Color("4e4941"))

func _storehouse(root: Node3D) -> void:
	_house(root, Vector3(7, 3.2, 6), Color("756047"))
	for x_value in [-2.0, 0.0, 2.0]:
		world.scenery.box(root, Vector3(float(x_value), 0.65, 2.1), Vector3(1.1, 1.1, 1.1), Color("4c3a2a"))

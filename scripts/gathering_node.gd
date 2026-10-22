class_name GatheringNode
extends Area3D

signal gathered(resource_name: String, amount: int)
signal availability_changed(available: bool)

@export var resource_name := "Mosswood Fibre"
@export var yield_amount := 1
@export var gather_duration := 0.65
@export var respawn_seconds := 5.0

var _visual_root: Node3D
var _collision: CollisionShape3D
var _label: Label3D
var _gathering := false
var _available := true
var _time := 0.0

func _ready() -> void:
	name = "MosswoodFern"
	add_to_group("interactable")
	add_to_group("gathering_node")
	collision_layer = 2
	collision_mask = 0
	monitoring = true
	monitorable = true
	_create_collision()
	_create_visual()

func _create_collision() -> void:
	var shape := CylinderShape3D.new()
	shape.radius = 0.95
	shape.height = 2.0
	_collision = CollisionShape3D.new()
	_collision.name = "GatherCollision"
	_collision.shape = shape
	_collision.position.y = 1.0
	add_child(_collision)

func _create_visual() -> void:
	_visual_root = Node3D.new()
	_visual_root.name = "FernVisual"
	add_child(_visual_root)
	VisualFactory.add_cylinder(_visual_root, "Stem", 0.13, 1.65, Vector3(0, 0.83, 0), PrimalPalette.BARK)
	for index in range(7):
		var angle := TAU * float(index) / 7.0
		var leaf_position := Vector3(cos(angle) * 0.58, 1.10 + 0.09 * float(index % 2), sin(angle) * 0.58)
		var leaf := VisualFactory.add_capsule(_visual_root, "Leaf%d" % index, 0.18, 1.02, leaf_position, PrimalPalette.MOSS, Vector3(68, rad_to_deg(angle), 0))
		leaf.scale = Vector3(0.65, 1.0, 0.36)
	VisualFactory.add_sphere(_visual_root, "AmberBud", 0.20, Vector3(0, 1.82, 0), PrimalPalette.AMBER, Vector3.ONE, true)

	_label = Label3D.new()
	_label.name = "InteractionLabel"
	_label.text = "MOSSWOOD FERN\nClick to gather"
	_label.position = Vector3(0, 2.45, 0)
	_label.modulate = PrimalPalette.AMBER_PALE
	_label.outline_modulate = PrimalPalette.CHARCOAL
	_label.outline_size = 8
	_label.font_size = 26
	_label.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	_label.no_depth_test = true
	add_child(_label)

func _process(delta: float) -> void:
	_time += delta
	if _available and is_instance_valid(_visual_root):
		_visual_root.rotation.y = sin(_time * 0.65) * 0.05
		var scale_pulse := 1.0 + sin(_time * 2.1) * 0.025
		_visual_root.scale = Vector3.ONE * scale_pulse

func interact(player: Node) -> void:
	if not _available or _gathering:
		if is_instance_valid(player) and player.has_method("emit_status"):
			player.emit_status("This fern is regrowing")
		return
	_gathering = true
	if player.has_method("emit_status"):
		player.emit_status("Gathering %s..." % resource_name)
	await get_tree().create_timer(gather_duration).timeout
	if not is_instance_valid(player):
		_gathering = false
		return
	if player.has_method("add_resource"):
		player.add_resource(resource_name, yield_amount)
	if player.has_method("emit_status"):
		player.emit_status("Gathered %d %s" % [yield_amount, resource_name])
	gathered.emit(resource_name, yield_amount)
	_gathering = false
	_set_available(false)
	_begin_respawn()

func _begin_respawn() -> void:
	await get_tree().create_timer(respawn_seconds).timeout
	_set_available(true)

func _set_available(value: bool) -> void:
	_available = value
	if is_instance_valid(_visual_root):
		_visual_root.visible = value
	if is_instance_valid(_collision):
		_collision.set_deferred("disabled", not value)
	if is_instance_valid(_label):
		_label.text = "MOSSWOOD FERN\nClick to gather" if value else "MOSSWOOD FERN\nRegrowing..."
		_label.modulate = PrimalPalette.AMBER_PALE if value else PrimalPalette.STONE
	availability_changed.emit(value)

func get_interaction_position() -> Vector3:
	return global_position + Vector3(0, 0, 1.55)

func get_display_name() -> String:
	return "Mosswood Fern"

func is_available() -> bool:
	return _available and not _gathering

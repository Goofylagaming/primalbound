class_name WorldHUD
extends CanvasLayer

var _resource_label: Label
var _status_label: Label
var _companion_label: Label
var _objective_label: Label

func _ready() -> void:
	name = "WorldHUD"
	add_to_group("hud")
	_create_interface()

func setup(player: PlayerController, companion: CompanionController, gathering_node: GatheringNode) -> void:
	player.resource_changed.connect(_on_resource_changed)
	player.status_changed.connect(_on_status_changed)
	gathering_node.gathered.connect(_on_gathered)
	_companion_label.text = "Raptor companion: Following"
	_resource_label.text = "Mosswood Fibre: %d" % player.get_resource_count("Mosswood Fibre")

func _create_interface() -> void:
	var root := Control.new()
	root.name = "HUDRoot"
	root.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(root)

	var panel := PanelContainer.new()
	panel.name = "MilestonePanel"
	panel.position = Vector2(22, 22)
	panel.size = Vector2(430, 176)
	panel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var panel_style := StyleBoxFlat.new()
	panel_style.bg_color = Color(PrimalPalette.CHARCOAL.r, PrimalPalette.CHARCOAL.g, PrimalPalette.CHARCOAL.b, 0.94)
	panel_style.border_color = PrimalPalette.MOSS_DARK
	panel_style.set_border_width_all(2)
	panel_style.set_corner_radius_all(10)
	panel_style.content_margin_left = 18
	panel_style.content_margin_right = 18
	panel_style.content_margin_top = 14
	panel_style.content_margin_bottom = 14
	panel.add_theme_stylebox_override("panel", panel_style)
	root.add_child(panel)

	var stack := VBoxContainer.new()
	stack.add_theme_constant_override("separation", 5)
	panel.add_child(stack)

	var title := Label.new()
	title.text = "PRIMALBOUND WORLD"
	title.add_theme_color_override("font_color", PrimalPalette.AMBER_PALE)
	title.add_theme_font_size_override("font_size", 24)
	stack.add_child(title)

	var location := Label.new()
	location.text = "Mosswatch Outpost · Prototype Milestone 1"
	location.add_theme_color_override("font_color", PrimalPalette.MOSS)
	location.add_theme_font_size_override("font_size", 14)
	stack.add_child(location)

	_objective_label = Label.new()
	_objective_label.text = "Objective: Click the glowing fern and gather fibre."
	_objective_label.add_theme_color_override("font_color", Color.WHITE)
	stack.add_child(_objective_label)

	_resource_label = Label.new()
	_resource_label.text = "Mosswood Fibre: 0"
	_resource_label.add_theme_color_override("font_color", PrimalPalette.AMBER)
	stack.add_child(_resource_label)

	_companion_label = Label.new()
	_companion_label.text = "Raptor companion: Joining..."
	_companion_label.add_theme_color_override("font_color", PrimalPalette.MOSS)
	stack.add_child(_companion_label)

	_status_label = Label.new()
	_status_label.text = "Ready to explore"
	_status_label.add_theme_color_override("font_color", Color("#d9e2da"))
	stack.add_child(_status_label)

	var controls_panel := PanelContainer.new()
	controls_panel.set_anchors_preset(Control.PRESET_CENTER_BOTTOM)
	controls_panel.position = Vector2(-285, -64)
	controls_panel.size = Vector2(570, 42)
	controls_panel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var controls_style := StyleBoxFlat.new()
	controls_style.bg_color = Color(PrimalPalette.CHARCOAL.r, PrimalPalette.CHARCOAL.g, PrimalPalette.CHARCOAL.b, 0.88)
	controls_style.border_color = PrimalPalette.FOREST_GREEN
	controls_style.set_border_width_all(1)
	controls_style.set_corner_radius_all(8)
	controls_panel.add_theme_stylebox_override("panel", controls_style)
	root.add_child(controls_panel)

	var controls := Label.new()
	controls.text = "Left click: move/interact    Right-drag: rotate camera    Mouse wheel: zoom"
	controls.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	controls.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	controls.add_theme_color_override("font_color", PrimalPalette.CLOTH)
	controls_panel.add_child(controls)

func _on_resource_changed(resource_name: String, total: int) -> void:
	_resource_label.text = "%s: %d" % [resource_name, total]

func _on_status_changed(message: String) -> void:
	_status_label.text = message

func _on_gathered(_resource_name: String, _amount: int) -> void:
	_objective_label.text = "Milestone complete: movement, camera, companion and gathering are active."

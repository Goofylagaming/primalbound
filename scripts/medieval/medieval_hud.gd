class_name MedievalHUD
extends FrontierSiegeHUD

var manage_button: Button

func setup(world: Node) -> void:
	super.setup(world)
	for connection in village_button.pressed.get_connections():
		village_button.pressed.disconnect(connection.callable)
	village_button.text = "BUILD [B]"
	village_button.pressed.connect(adventure.toggle_build_mode)
	var toolbar := village_button.get_parent()
	manage_button = _button(toolbar, "TOWN [N]", open_village)
	manage_button.focus_mode = Control.FOCUS_NONE
	set_status("One procedural realm. B builds your town and fortifications; N manages residents, stock, guards and defence.")

func _build_page(body: VBoxContainer, s: HomesteadState, near: bool) -> void:
	_label(body, "WORLD-SPACE BUILDING", 18, PrimalPalette.AMBER)
	var note := _label(body, "Construction is placed directly on the map instead of fixed plots. Close this panel and press B to enter Build Mode.", 13)
	note.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	note.custom_minimum_size.x = 620
	_label(body, "B: free build / 1-9 structures / 0 wall / G gate / T road / R rotate", 13, PrimalPalette.AMBER_PALE)
	_label(body, "Economy structure capacity: %d slots / World pieces: %d of %d" % [HomesteadCatalog.PLOTS, adventure.build_system.records.size(), MedievalMapStore.BUILDING_LIMIT], 13)
	if not s.buildings.is_empty():
		_label(body, "Existing structures provide beds, worker capacity and storage exactly as shown on the Residents / Stock pages.", 12)

func open_village() -> void:
	if is_instance_valid(adventure.build_system):
		adventure.build_system.set_active(false)
	super.open_village()

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventKey and event.pressed and not event.echo:
		var code: int = event.physical_keycode if event.physical_keycode != 0 else event.keycode
		if code == KEY_B:
			if modal.visible:
				modal.hide()
			adventure.toggle_build_mode()
			get_viewport().set_input_as_handled()
			return
		if code == KEY_N:
			open_village()
			get_viewport().set_input_as_handled()
			return
	super._unhandled_input(event)

func refresh() -> void:
	super.refresh()
	if is_instance_valid(village_button):
		village_button.text = "BUILD [B]"
	if is_instance_valid(manage_button):
		var overlay := modal.visible or atlas_panel.visible or gear_panel.visible or pause_panel.visible
		manage_button.visible = not overlay

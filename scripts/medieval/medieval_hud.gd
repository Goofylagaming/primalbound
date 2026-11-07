class_name MedievalHUD
extends FrontierSiegeHUD

var manage_button: Button
var kingdom_button: Button

func setup(world: Node) -> void:
	super.setup(world)
	for connection in village_button.pressed.get_connections():
		village_button.pressed.disconnect(connection.callable)
	village_button.text = "BUILD [B]"
	village_button.pressed.connect(adventure.toggle_build_mode)
	var toolbar := village_button.get_parent()
	manage_button = _button(toolbar, "TOWN [N]", open_village)
	manage_button.focus_mode = Control.FOCUS_NONE
	kingdom_button = _button(toolbar, "KINGDOM [K]", open_kingdom)
	kingdom_button.focus_mode = Control.FOCUS_NONE
	set_status("B build / N town / K kingdom. Recruit a retinue, forge arms and conquer Ashcombe.")

func _build_page(body: VBoxContainer, s: HomesteadState, near: bool) -> void:
	_label(body, "WORLD-SPACE BUILDING", 18, PrimalPalette.AMBER)
	var note := _label(body, "Construction is placed directly on the map instead of fixed plots. Close this panel and press B to enter Build Mode.", 13)
	note.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	note.custom_minimum_size.x = 620
	_label(body, "B: free build / 1-9 structures / 0 wall / G gate / T road / R rotate", 13, PrimalPalette.AMBER_PALE)
	_label(body, "Economy structure capacity: %d slots / World pieces: %d of %d" % [HomesteadCatalog.PLOTS, adventure.build_system.records.size(), MedievalMapStore.BUILDING_LIMIT], 13)
	if not s.buildings.is_empty():
		_label(body, "Existing structures provide beds, worker capacity and storage exactly as shown on the Residents / Stock pages.", 12)

func open_kingdom() -> void:
	if not _may_open():
		return
	if is_instance_valid(adventure.build_system):
		adventure.build_system.set_active(false)
	var body: VBoxContainer = _service_title("KINGDOM / HOLLOW VALE")
	var owner: String = str(adventure.map_data.get("ashcombe_owner", "ashcombe"))
	var defeated: bool = bool(adventure.map_data.get("ashcombe_defeated", false))
	_label(body, "TERRITORY", 18, PrimalPalette.AMBER)
	_label(body, "Hollow Vale / PLAYER", 13, Color("a9c9ff"))
	if owner == "player":
		_label(body, "Ashcombe Holding / PLAYER CONTROLLED", 13, Color("a9c9ff"))
	elif defeated:
		var claim_note: Label = _label(body, "Ashcombe Holding / GARRISON DEFEATED / ride to the fort and interact with the claim marker.", 13, Color("e5c77f"))
		claim_note.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	else:
		_label(body, "Ashcombe Holding / LORD ASHCOMBE", 13, Color("e99a89"))

	_label(body, "RETINUE", 18, PrimalPalette.AMBER)
	_label(body, "Infantry %d / Archers %d / Cavalry %d / Total %d of 24" % [
		adventure.army_count("infantry"),
		adventure.army_count("archer"),
		adventure.army_count("cavalry"),
		adventure.total_army_count()
	], 13, PrimalPalette.AMBER_PALE)
	_label(body, "Forged military arms: %d" % adventure.blacksmith_arms(), 13)

	var forge: Button = _button(body, "Forge arms / 2 Ash Ore + 2 Flint + 1 Mosswood", _kingdom_forge)
	forge.disabled = not adventure.has_world_building("blacksmith") or adventure.in_combat()
	if not adventure.has_world_building("blacksmith"):
		forge.tooltip_text = "Build a Blacksmith first."

	var recruit_row: HBoxContainer = HBoxContainer.new()
	body.add_child(recruit_row)
	var infantry: Button = _button(recruit_row, "Recruit Infantry / 18c + 1 arms", _kingdom_recruit.bind("infantry"))
	var archer: Button = _button(recruit_row, "Recruit Archer / 22c + 1 arms", _kingdom_recruit.bind("archer"))
	var cavalry: Button = _button(recruit_row, "Recruit Cavalry / 40c + 2 arms", _kingdom_recruit.bind("cavalry"))
	infantry.disabled = not adventure.has_world_building("barracks") or adventure.total_army_count() >= 24
	archer.disabled = infantry.disabled
	cavalry.disabled = not adventure.has_world_building("stable") or adventure.total_army_count() >= 24

	_label(body, "ARMY ORDERS", 18, PrimalPalette.AMBER)
	var order_row: HBoxContainer = HBoxContainer.new()
	body.add_child(order_row)
	var rally: Button = _button(order_row, "Rally at Hollow Vale", _kingdom_order.bind("hold"))
	var follow: Button = _button(order_row, "Follow Lord", _kingdom_order.bind("follow"))
	var march: Button = _button(order_row, "March to Ashcombe", _kingdom_order.bind("march"))
	var empty: bool = int(adventure.total_army_count()) <= 0
	rally.disabled = empty
	follow.disabled = empty
	march.disabled = empty

	var requirements: Label = _label(body, "Barracks recruits infantry/archers. Stable recruits cavalry. Blacksmith forges arms. Troops exist physically on the map and can intercept enemy warbands.", 12)
	requirements.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART

func _kingdom_forge() -> void:
	adventure.forge_arms()
	open_kingdom()

func _kingdom_recruit(kind: String) -> void:
	adventure.recruit_army_unit(kind)
	open_kingdom()

func _kingdom_order(order_name: String) -> void:
	modal.hide()
	adventure.order_player_army(order_name)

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
		if code == KEY_K:
			open_kingdom()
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
		if is_instance_valid(kingdom_button):
			kingdom_button.visible = not overlay

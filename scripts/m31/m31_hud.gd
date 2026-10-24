class_name M31HUD
extends M301HUD
## M31 adds explorer appearance, human class presets, companion filters and rebinding.

var identity_notice := ""
var controls_notice := ""
var roster_query := ""
var roster_filter := "all"
var control_screen_open := false

func setup(world: Node) -> void:
	super.setup(world)
	for label in root_control.find_children("*", "Label", true, false):
		if label.text == "PRIMALBOUND / M30.1":
			label.text = "PRIMALBOUND / M31"
	if target_text:
		target_text.text = "%s/%s/%s/%s move · %s interact · %s gear · %s journal · Esc pause" % [
			M31Controls.key_label("move_forward"), M31Controls.key_label("move_left"), M31Controls.key_label("move_back"), M31Controls.key_label("move_right"),
			M31Controls.key_label("interact"), M31Controls.key_label("gear"), M31Controls.key_label("journal")
		]
	_button(pause_menu, "EXPLORER PROFILE & CLASS LOADOUTS", open_identity)
	_button(pause_menu, "KEYBOARD CONTROLS", open_controls)
	if not M31Controls.binding_changed.is_connected(_on_binding_changed):
		M31Controls.binding_changed.connect(_on_binding_changed)
	set_status("M31 / Explorer identity, class loadouts and remappable controls are ready.")
	refresh()

func refresh() -> void:
	super.refresh()
	if not is_instance_valid(health_text) or not is_instance_valid(adventure) or not adventure.fstate is M31State:
		return
	var state := adventure.fstate as M31State
	health_text.text = "%s · %d/100 HP · %s" % [state.profile().name, ceili(adventure.player.health), state.actual_class().capitalize()]

func _close_modal_to_pause() -> void:
	modal.hide()
	if restore_pause_menu_after_modal and get_tree().paused:
		pause_panel.show()
	restore_pause_menu_after_modal = false

func _profile_picker(parent: VBoxContainer, title: String, choices: Array, selected: String) -> OptionButton:
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 10)
	parent.add_child(row)
	var label := _label(row, title, 13)
	label.custom_minimum_size.x = 140
	var picker := OptionButton.new()
	picker.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	row.add_child(picker)
	for value in choices:
		picker.add_item(str(value).capitalize())
		picker.set_item_metadata(picker.item_count - 1, str(value))
		if str(value) == selected:
			picker.select(picker.item_count - 1)
	return picker

func _selected_value(picker: OptionButton) -> String:
	return str(picker.get_item_metadata(picker.selected)) if picker.selected >= 0 else ""

func open_identity() -> void:
	var body := _service_title("EXPLORER PROFILE & CLASS LOADOUTS")
	var state := adventure.fstate as M31State
	var profile := state.profile()
	var world := adventure as M31World
	var reason := world.identity_change_reason()
	_label(body, "The active combat class always follows your equipped main-hand item. Presets only remember equipment IDs you own.", 12).autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	if not identity_notice.is_empty():
		_label(body, identity_notice, 13, PrimalPalette.AMBER_PALE).autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	if not reason.is_empty():
		_label(body, reason, 12, PrimalPalette.AMBER_PALE).autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	var name_row := HBoxContainer.new()
	body.add_child(name_row)
	var name_label := _label(name_row, "Explorer name", 13)
	name_label.custom_minimum_size.x = 140
	var name_field := LineEdit.new()
	name_field.max_length = 24
	name_field.text = str(profile.name)
	name_field.placeholder_text = "Explorer"
	name_field.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	name_row.add_child(name_field)
	var body_picker := _profile_picker(body, "Body preset", M31State.BODY_PRESETS, str(profile.body))
	var face_picker := _profile_picker(body, "Head preset", M31State.FACE_PRESETS, str(profile.face))
	var hair_picker := _profile_picker(body, "Hair style", M31State.HAIR_PRESETS, str(profile.hair))
	var skin_picker := _profile_picker(body, "Skin tone", M31State.SKIN_TONES, str(profile.skin))
	var hair_color_picker := _profile_picker(body, "Hair color", M31State.HAIR_COLORS, str(profile.hair_color))
	var save_profile := _button(body, "SAVE EXPLORER PROFILE", func():
		var candidate := {
			"name": name_field.text.strip_edges(),
			"body": _selected_value(body_picker),
			"face": _selected_value(face_picker),
			"hair": _selected_value(hair_picker),
			"skin": _selected_value(skin_picker),
			"hair_color": _selected_value(hair_color_picker)
		}
		var result: Dictionary = world.save_explorer_profile(candidate)
		identity_notice = str(result.get("reason", ""))
		open_identity()
	)
	save_profile.disabled = not reason.is_empty()
	_label(body, "CURRENT CLASS / %s" % state.actual_class().to_upper(), 15, PrimalPalette.AMBER)
	_label(body, "Save the equipment currently worn into its matching class preset, or apply one below. Applying never moves, creates or borrows an item.", 12).autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	for class_id in M31State.CLASS_IDS:
		var stored := state.class_loadout(class_id)
		var quote := state.class_loadout_quote(class_id)
		var row := VBoxContainer.new()
		row.add_theme_constant_override("separation", 5)
		body.add_child(row)
		_label(row, "%s / %s" % [class_id.to_upper(), _loadout_summary(state, stored)], 12).autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		if not bool(quote.get("ok", false)):
			_label(row, str(quote.get("reason", "Loadout unavailable.")), 11, PrimalPalette.AMBER_PALE).autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		var actions := HBoxContainer.new()
		row.add_child(actions)
		var save_button := _button(actions, "SAVE CURRENT AS %s" % class_id.to_upper(), Callable(self, "_save_class_loadout").bind(class_id, state.save_class_loadout_token(class_id)))
		save_button.disabled = not reason.is_empty() or state.actual_class() != class_id
		var apply_button := _button(actions, "APPLY %s" % class_id.to_upper(), Callable(self, "_apply_class_loadout").bind(class_id, str(quote.get("token", ""))))
		apply_button.disabled = not bool(quote.get("ok", false)) or not reason.is_empty()
	_button(modal_content, "CLOSE", _close_modal_to_pause)

func _loadout_summary(state: M31State, loadout: Dictionary) -> String:
	var parts: Array[String] = []
	for slot in GearCatalog.SLOTS:
		var id := str(loadout.get(slot, ""))
		if id.is_empty():
			continue
		var item := GearCatalog.item(id)
		var label := str(item.get("name", id))
		if state.owned(id) < 1:
			label += " (missing)"
		parts.append("%s: %s" % [GearCatalog.slot_name(slot), label])
	return " · ".join(parts) if not parts.is_empty() else "No equipment saved"

func _save_class_loadout(class_id: String, token: String) -> void:
	var result: Dictionary = (adventure as M31World).save_class_loadout(class_id, token)
	identity_notice = str(result.get("reason", ""))
	open_identity()

func _apply_class_loadout(class_id: String, token: String) -> void:
	var result: Dictionary = (adventure as M31World).apply_class_loadout(class_id, token)
	identity_notice = str(result.get("reason", ""))
	open_identity()

func open_controls() -> void:
	control_screen_open = true
	var body := _service_title("KEYBOARD CONTROLS")
	_label(body, "Select a control, then press an unused key. Escape cancels a key change and remains the pause key.", 12).autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	if not controls_notice.is_empty():
		_label(body, controls_notice, 13, PrimalPalette.AMBER_PALE).autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	for entry in M31Controls.ACTIONS:
		var row := HBoxContainer.new()
		row.add_theme_constant_override("separation", 10)
		body.add_child(row)
		var label := _label(row, str(entry.label), 13)
		label.custom_minimum_size.x = 230
		var action := str(entry.id)
		var button_label := M31Controls.key_label(action)
		if M31Controls.capture_action == action:
			button_label = "Press to change · %s" % button_label
		var button := _button(row, button_label, Callable(self, "_begin_rebind").bind(action))
		button.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_button(body, "RESTORE DEFAULT KEYS", _reset_controls)
	_label(body, "Pause: Escape · Save: F5 · Load: F9 · Sound: M · Spell slots: 1–4", 11)
	_button(modal_content, "CLOSE", _close_controls)

func _begin_rebind(action: String) -> void:
	M31Controls.begin_rebind(action)
	controls_notice = "Press a new key for %s. Escape cancels." % M31Controls.action_label(action)
	call_deferred("open_controls")

func _reset_controls() -> void:
	var result: Dictionary = M31Controls.reset_defaults()
	controls_notice = str(result.get("reason", ""))
	open_controls()

func _close_controls() -> void:
	control_screen_open = false
	M31Controls.cancel_rebind()
	_close_modal_to_pause()

func _on_binding_changed(action: String, succeeded: bool, message: String) -> void:
	controls_notice = message
	if control_screen_open:
		call_deferred("open_controls")
	if is_instance_valid(target_text):
		target_text.text = "%s/%s/%s/%s move · %s interact · %s gear · %s journal · Esc pause" % [
			M31Controls.key_label("move_forward"), M31Controls.key_label("move_left"), M31Controls.key_label("move_back"), M31Controls.key_label("move_right"),
			M31Controls.key_label("interact"), M31Controls.key_label("gear"), M31Controls.key_label("journal")
		]
	refresh()

func open_companion_party() -> void:
	super.open_companion_party()
	if not party_view or not is_instance_valid(modal):
		return
	var roster := modal.find_child("CompanionRoster", true, false) as VBoxContainer
	if not is_instance_valid(roster):
		return
	var state := adventure.fstate as M31State
	var search := LineEdit.new()
	search.placeholder_text = "Search companion or species"
	search.text = roster_query
	roster.add_child(search)
	roster.move_child(search, 0)
	var filter := OptionButton.new()
	for pair in [["All companions", "all"], ["Active party", "active"], ["Reserve", "reserve"], ["Away / ready", "away"]]:
		filter.add_item(str(pair[0]))
		filter.set_item_metadata(filter.item_count - 1, str(pair[1]))
		if str(pair[1]) == roster_filter:
			filter.select(filter.item_count - 1)
	roster.add_child(filter)
	roster.move_child(filter, 1)
	search.text_changed.connect(func(value: String):
		roster_query = value
		_filter_roster(roster, state)
	)
	filter.item_selected.connect(func(index: int):
		roster_filter = str(filter.get_item_metadata(index))
		_filter_roster(roster, state)
	)
	_augment_roster_rows(roster, state)
	_filter_roster(roster, state)

func _augment_roster_rows(roster: VBoxContainer, state: M31State) -> void:
	for node in roster.get_children():
		if not node is CheckBox or not node.has_meta("creature_id"):
			continue
		var id := str(node.get_meta("creature_id"))
		if not state.creatures.has(id):
			continue
		var record: Dictionary = state.creature(id)
		var equipment: Array[String] = []
		for slot in CompanionGearCatalog.SLOTS:
			var uid := str(record.get("equipment", {}).get(slot, ""))
			if uid.is_empty():
				continue
			var item := state.gear_item(uid)
			var definition := CompanionGearCatalog.template(str(item.get("template_id", "")))
			equipment.append(str(definition.get("name", slot.capitalize())))
		var status := "AWAY / READY" if id in state.mission_away_ids() else "ACTIVE" if id in state.active_party else "RESERVE"
		var summary := "%s · %d%% growth · %d/%d HP · %s" % [status, int(record.growth), int(record.health), int(record.max_health), ", ".join(equipment) if not equipment.is_empty() else "no gear"]
		var detail := Label.new()
		detail.text = summary
		detail.add_theme_font_size_override("font_size", 10)
		detail.add_theme_color_override("font_color", Color("b8c8b5"))
		detail.set_meta("creature_id", id)
		roster.add_child(detail)
		roster.move_child(detail, node.get_index() + 1)
		var profile := CompanionCatalog.profile(id)
		node.tooltip_text = "%s · species %s · %s" % [str(record.display_name), str(record.get("species_id", "unknown")), summary]
	for preset in state.party_presets:
		if not preset is Dictionary or not preset.has("members"):
			continue
		var missing: Array[String] = []
		for id in preset.members:
			if not state.creatures.has(str(id)):
				missing.append(str(id))
		if missing.is_empty():
			continue
		var warning := _label(roster, "SAVED PACK %s · MISSING: %s" % [str(preset.get("name", "")), ", ".join(missing)], 10, PrimalPalette.AMBER_PALE)
		warning.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART

func _filter_roster(roster: VBoxContainer, state: M31State) -> void:
	var query := roster_query.strip_edges().to_lower()
	var away_ids := state.mission_away_ids()
	for node in roster.get_children():
		if not node.has_meta("creature_id"):
			continue
		var id := str(node.get_meta("creature_id"))
		var record: Dictionary = state.creature(id)
		var profile := CompanionCatalog.profile(id)
		var species := str(record.get("species_id", ""))
		var matches_text := query.is_empty() or str(record.get("display_name", "")).to_lower().contains(query) or str(profile.get("name", "")).to_lower().contains(query) or species.to_lower().contains(query)
		var is_active := id in state.active_party
		var is_away := id in away_ids
		var matches_filter := roster_filter == "all" or (roster_filter == "active" and is_active) or (roster_filter == "reserve" and not is_active and not is_away) or (roster_filter == "away" and is_away)
		node.visible = matches_text and matches_filter

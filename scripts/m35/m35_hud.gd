class_name M35HUD
extends M34HUD
## M35 keeps the Journal as a compact index and stores accessibility preferences outside campaign saves.

var hit_overlay: ColorRect
var hit_tween: Tween
var caption_time := 0.0
var connected_audio_id := 0
var performance_notice := ""

func setup(world: Node) -> void:
	super.setup(world)
	for label in root_control.find_children("*", "Label", true, false):
		if label.text == "PRIMALBOUND / M34":
			label.text = "PRIMALBOUND / M35"
	M35Preferences.apply_ui(root_control)
	_button(pause_menu, "GRAPHICS & ACCESSIBILITY", open_graphics_settings)
	_button(pause_menu, "EXPLORER JOURNAL / INDEX", open_explorer_journal)
	hit_overlay = ColorRect.new()
	hit_overlay.name = "M35HitFlash"
	hit_overlay.mouse_filter = Control.MOUSE_FILTER_IGNORE
	hit_overlay.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	hit_overlay.color = Color(0.95, 0.19, 0.10, 0.0)
	root_control.add_child(hit_overlay)
	if is_instance_valid(adventure.player) and adventure.player.has_signal("damage_taken"):
		if not adventure.player.damage_taken.is_connected(_on_player_damaged):
			adventure.player.damage_taken.connect(_on_player_damaged)
	set_status(_default_welcome_status())
	if not M35Preferences.preferences_changed.is_connected(_on_preferences_changed):
		M35Preferences.preferences_changed.connect(_on_preferences_changed)
	M35Preferences.apply_scene(adventure)

func _default_welcome_status() -> String:
	return "M35 / performance controls, accessibility options and the eight-category Explorer Journal."

func _process(delta: float) -> void:
	super._process(delta)
	caption_time = maxf(0.0, caption_time - delta)
	if caption_time <= 0.0 and is_instance_valid(status_text) and status_text.has_meta("m35_caption"):
		status_text.remove_meta("m35_caption")
		set_status(_default_welcome_status())
	if is_instance_valid(adventure) and is_instance_valid(adventure.audio):
		var audio_id: int = adventure.audio.get_instance_id()
		if audio_id != connected_audio_id:
			connected_audio_id = audio_id
			if adventure.audio.has_signal("cue_played") and not adventure.audio.cue_played.is_connected(_on_audio_cue):
				adventure.audio.cue_played.connect(_on_audio_cue)

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventKey and event.pressed and not event.echo and M31Controls.matches_event(event, "journal"):
		open_explorer_journal()
		get_viewport().set_input_as_handled()
		return
	super._unhandled_input(event)

func _on_audio_cue(kind: String) -> void:
	if not bool(M35Preferences.settings.captions):
		return
	var captions := {
		"craft": "Work order completed",
		"hit": "Damage taken",
		"heal": "Healing",
		"victory": "Victory",
		"hatch": "Egg hatched",
		"expedition_return": "Expedition returned",
		"prime_awaken": "Prime awakened",
		"guardian_telegraph": "Guardian attack warning",
		"mutant_phase": "Guardian phase changed",
		"mutant_special": "Guardian special attack",
		"melee_hit": "Melee strike",
		"ranged_hit": "Ranged hit",
		"magic_hit": "Magic impact",
		"melee_ability": "Shield guard raised",
		"ranged_ability": "Ranged shot released",
		"magic_ability": "Spell cast"
	}
	if not captions.has(kind):
		return
	set_status("CAPTION / " + str(captions[kind]))
	if is_instance_valid(status_text):
		status_text.set_meta("m35_caption", true)
	caption_time = 2.3

func _on_player_damaged(_amount: float) -> void:
	var flash_mode := str(M35Preferences.settings.hit_flash)
	if flash_mode != "off" and is_instance_valid(hit_overlay):
		if is_instance_valid(hit_tween):
			hit_tween.kill()
		var intensity := float(M35Preferences.settings.screen_effect_intensity)
		var alpha := (0.34 if flash_mode == "full" else 0.16) * intensity
		hit_overlay.color.a = alpha
		hit_tween = create_tween()
		hit_tween.tween_property(hit_overlay, "color:a", 0.0, 0.32)
	if bool(M35Preferences.settings.camera_shake):
		for node in get_tree().get_nodes_in_group("camera_controller"):
			if node.has_method("request_shake"):
				node.call("request_shake", float(M35Preferences.settings.screen_effect_intensity))

func _choice_row(parent: VBoxContainer, title: String, values: Array, selected: String, action: Callable) -> OptionButton:
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 10)
	parent.add_child(row)
	var label := _label(row, title, 12)
	label.custom_minimum_size.x = 180
	var picker := OptionButton.new()
	picker.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	row.add_child(picker)
	for value in values:
		picker.add_item(str(value).capitalize().replace("_", " "))
		picker.set_item_metadata(picker.item_count - 1, str(value))
		if str(value) == selected:
			picker.select(picker.item_count - 1)
	picker.item_selected.connect(func(index: int): action.call(str(picker.get_item_metadata(index))))
	return picker

func _slider_row(parent: VBoxContainer, title: String, minimum: float, maximum: float, step: float, value: float, action: Callable) -> HSlider:
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 10)
	parent.add_child(row)
	var label := _label(row, title, 12)
	label.custom_minimum_size.x = 180
	var slider := HSlider.new()
	slider.min_value = minimum
	slider.max_value = maximum
	slider.step = step
	slider.value = value
	slider.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	row.add_child(slider)
	var amount := _label(row, "%d%%" % roundi(value * 100.0), 11)
	amount.custom_minimum_size.x = 40
	slider.value_changed.connect(func(next: float):
		amount.text = "%d%%" % roundi(next * 100.0)
		action.call(next)
	)
	return slider

func _preference_changed(ok: bool) -> void:
	performance_notice = "Preferences saved separately from campaign progress." if ok else M35Preferences.write_error
	if is_instance_valid(modal) and modal.visible:
		set_status(performance_notice)
	M35Preferences.apply_ui(root_control)
	M35Preferences.apply_scene(adventure)

func _on_preferences_changed(_settings: Dictionary) -> void:
	if is_instance_valid(root_control):
		M35Preferences.apply_ui(root_control)
		M35Preferences.apply_scene(adventure)

func _service_title(title: String) -> VBoxContainer:
	var body := super._service_title(title)
	call_deferred("_apply_current_ui_scale")
	return body

func _apply_current_ui_scale() -> void:
	if is_instance_valid(root_control):
		M35Preferences.apply_ui(root_control)

func open_graphics_settings() -> void:
	var body := _service_title("GRAPHICS & ACCESSIBILITY")
	modal.offset_left = -340
	modal.offset_top = -265
	modal.offset_right = 340
	modal.offset_bottom = 265
	_label(body, "Settings save in a separate local preferences file. They never change campaign progress.", 12).autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	if not performance_notice.is_empty():
		_label(body, performance_notice, 11, PrimalPalette.AMBER_PALE).autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	var scroll := ScrollContainer.new()
	scroll.custom_minimum_size = Vector2(0, 410)
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	body.add_child(scroll)
	var list := VBoxContainer.new()
	list.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	scroll.add_child(list)
	_label(list, "PERFORMANCE", 14, PrimalPalette.AMBER)
	_choice_row(list, "Graphics preset", ["low", "balanced", "high"], str(M35Preferences.settings.graphics_preset), func(value: String): _preference_changed(M35Preferences.set_graphics_preset(value)))
	_choice_row(list, "Display size", M35Preferences.RESOLUTIONS, str(M35Preferences.settings.resolution), func(value: String): _preference_changed(M35Preferences.update_setting("resolution", value)))
	_choice_row(list, "Window mode", ["windowed", "borderless", "fullscreen"], str(M35Preferences.settings.window_mode), func(value: String): _preference_changed(M35Preferences.update_setting("window_mode", value)))
	_choice_row(list, "Frame rate cap", ["30", "60", "90", "120", "unlimited"], "unlimited" if int(M35Preferences.settings.fps_cap) == 0 else str(M35Preferences.settings.fps_cap), func(value: String): _preference_changed(M35Preferences.update_setting("fps_cap", 0 if value == "unlimited" else int(value))))
	_choice_row(list, "Shadow quality", ["low", "standard", "high"], str(M35Preferences.settings.shadow_quality), func(value: String): _preference_changed(M35Preferences.update_setting("shadow_quality", value)))
	_choice_row(list, "Effects quality", ["low", "standard", "high"], str(M35Preferences.settings.effect_quality), func(value: String): _preference_changed(M35Preferences.update_setting("effect_quality", value)))
	_choice_row(list, "Model quality", ["low", "standard", "high"], str(M35Preferences.settings.model_quality), func(value: String): _preference_changed(M35Preferences.update_setting("model_quality", value)))
	_label(list, "ACCESSIBILITY", 14, PrimalPalette.AMBER)
	_slider_row(list, "HUD size", 0.8, 1.35, 0.05, float(M35Preferences.settings.hud_scale), func(value: float): _preference_changed(M35Preferences.update_setting("hud_scale", value)))
	_slider_row(list, "Text size", 0.8, 1.35, 0.05, float(M35Preferences.settings.font_scale), func(value: float): _preference_changed(M35Preferences.update_setting("font_scale", value)))
	var captions := CheckBox.new()
	captions.text = "Show captions for sound cues"
	captions.button_pressed = bool(M35Preferences.settings.captions)
	list.add_child(captions)
	captions.toggled.connect(func(value: bool): _preference_changed(M35Preferences.update_setting("captions", value)))
	var shake := CheckBox.new()
	shake.text = "Camera shake"
	shake.button_pressed = bool(M35Preferences.settings.camera_shake)
	list.add_child(shake)
	shake.toggled.connect(func(value: bool): _preference_changed(M35Preferences.update_setting("camera_shake", value)))
	_choice_row(list, "Damage flash", ["off", "reduced", "full"], str(M35Preferences.settings.hit_flash), func(value: String): _preference_changed(M35Preferences.update_setting("hit_flash", value)))
	_slider_row(list, "Screen effect intensity", 0.0, 1.0, 0.05, float(M35Preferences.settings.screen_effect_intensity), func(value: float): _preference_changed(M35Preferences.update_setting("screen_effect_intensity", value)))
	_button(body, "CLOSE", _close_modal_to_pause)
	M35Preferences.apply_ui(root_control)

func _journal_count_summary() -> Dictionary:
	var state: Variant = adventure.fstate
	var summary := {"creatures": "Field Guide", "regions": "%s / region %d" % [int(adventure.tier), int(adventure.region)], "guardians": "Guardian research", "fossils": "Palaeontology", "expeditions": "Expedition Lodge", "lineages": "Nursery", "research": "Genetics Lab", "trophies": "Collection"}
	if state is FieldGuideState:
		var guide := (state as FieldGuideState).codex_summary()
		summary.creatures = "%d / %d documented" % [int(guide.discovered), int(guide.total)]
	if state is M32State:
		var ready := (state as M32State).readiness_index()
		summary.expeditions = "%d returns ready" % int(ready.missions)
	if state is M33State:
		var collection := (state as M33State).collection_summary()
		summary.fossils = "%d species · %d studied" % [int(collection.species), int(collection.researched)]
		summary.trophies = "%d trophies recorded" % int(collection.trophies)
	if state is NurseryState:
		var nursery := state as NurseryState
		summary.lineages = "%d bred companions · %d eggs" % [nursery.offspring_count(), nursery.nursery.eggs.size()]
	if state is MutantState:
		var mutant := state as MutantState
		var cleared := 0
		for record in mutant.mutant_research.values():
			if record is Dictionary and int(record.get("victories", 0)) > 0:
				cleared += 1
		summary.guardians = "%d / %d Guardians defeated" % [cleared, MutantCatalog.BOSS_IDS.size()]
	if state is GeneticsState:
		var genetics := state as GeneticsState
		summary.research = "%d hybrid species owned" % genetics.genetics.forged_species.size()
	return summary

func open_explorer_journal() -> void:
	var body := _service_title("EXPLORER JOURNAL / INDEX")
	modal.offset_left = -320
	modal.offset_top = -245
	modal.offset_right = 320
	modal.offset_bottom = 245
	var summary := _journal_count_summary()
	_label(body, "Choose an index to open its existing screen. This is a navigation page; nothing here starts a mission or spends resources.", 12).autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	var scroll := ScrollContainer.new()
	scroll.custom_minimum_size = Vector2(0, 365)
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	body.add_child(scroll)
	var list := VBoxContainer.new()
	list.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	scroll.add_child(list)
	var rows := [
		["CREATURES", summary.creatures, open_field_guide],
		["REGIONS", summary.regions, open_regions_index],
		["GUARDIANS", summary.guardians, open_set_collection],
		["FOSSILS", summary.fossils, open_palaeontology_index],
		["EXPEDITIONS", summary.expeditions, open_mission_lodge],
		["LINEAGES", summary.lineages, open_nursery],
		["RESEARCH", summary.research, open_genetics_lab],
		["TROPHIES", summary.trophies, open_trophies_index]
	]
	for entry in rows:
		var row := HBoxContainer.new()
		row.add_theme_constant_override("separation", 10)
		list.add_child(row)
		var count := _label(row, str(entry[1]), 11, PrimalPalette.AMBER_PALE)
		count.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		_button(row, "OPEN " + str(entry[0]), entry[2])
	if adventure.fstate is M32State:
		var ready := (adventure.fstate as M32State).readiness_index()
		var total := 0
		for key in ["events", "missions", "eggs", "crafts", "contracts", "journey"]:
			total += int(ready.get(key, 0))
		_label(body, "READY / %d optional reviews across events, Lodge returns, eggs, work orders, contracts and Journey rewards." % total, 11).autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_button(body, "CLOSE", _close_modal_to_pause)

func open_regions_index() -> void:
	var body := _service_title("REGIONS / VISITED MAPS")
	var state := adventure.fstate as M32State
	_label(body, "%d visited maps · current Tier %d / %s" % [state.map_visits.size(), int(adventure.tier), str(ExpeditionCatalog.NAMES[int(adventure.region)])], 13, PrimalPalette.AMBER_PALE)
	_label(body, "Regional events remain available after they are found. This Journal lists map records; the Expedition Board still handles dispatch and collection.", 12).autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	var scroll := ScrollContainer.new()
	scroll.custom_minimum_size = Vector2(0, 320)
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	body.add_child(scroll)
	var list := VBoxContainer.new()
	list.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	scroll.add_child(list)
	var maps: Array = state.map_visits.duplicate()
	maps.sort()
	for map_id in maps:
		var tier := 1 + int(map_id / ExpeditionCatalog.REGIONS)
		var region := int(map_id) % ExpeditionCatalog.REGIONS
		var event := M32Catalog.event_for_map(int(map_id))
		var suffix := ""
		if not event.is_empty():
			suffix = " · event resolved" if state.event_completed(int(map_id)) else " · event available"
		_label(list, "TIER %d / %s%s" % [tier, str(ExpeditionCatalog.NAMES[region]), suffix], 12, PrimalPalette.AMBER_PALE if not suffix.is_empty() else Color("aab7a9"))
	_button(body, "OPEN FIELD EVENTS & READINESS", open_readiness_journal)
	_button(body, "CLOSE", _close_modal_to_pause)

func open_trophies_index() -> void:
	var body := _service_title("TROPHIES & COLLECTIONS")
	var state: Variant = adventure.fstate
	if state is M33State:
		var summary := (state as M33State).collection_summary()
		_label(body, "%d / %d species sampled\n%d species researched\n%d palaeontology trophies" % [int(summary.species), FieldGuideCatalog.ORDER.size(), int(summary.researched), int(summary.trophies)], 14, PrimalPalette.AMBER_PALE)
	if state is MutantState:
		var mutant := state as MutantState
		_label(body, "MUTANT GUARDIAN RECORDS", 14, PrimalPalette.AMBER)
		for id in MutantCatalog.BOSS_IDS:
			var record: Dictionary = mutant.mutant_research.get(str(id), {})
			var profile := MutantCatalog.profile(str(id))
			_label(body, "%s · %d wins · %d set sources" % [str(profile.get("name", id)), int(record.get("victories", 0)), record.get("set_sources_discovered", []).size()], 12)
	_button(body, "OPEN PALAEONTOLOGY INDEX", open_palaeontology_index)
	_button(body, "BACK TO JOURNAL", open_explorer_journal)

func _close_modal_to_pause() -> void:
	super._close_modal_to_pause()
	M35Preferences.apply_ui(root_control)

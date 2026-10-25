class_name M32HUD
extends M31HUD
## M32 keeps status in the Field Journal and puts dispatch/extraction at the Lodge and field markers.

var selected_operation_map := -1
var selected_operation_type := "survey"
var selected_pack_slot := -1
var selected_supply_id := "none"
var selected_challenge := false
var operation_notice := ""

func setup(world: Node) -> void:
	super.setup(world)
	for label in root_control.find_children("*", "Label", true, false):
		if label.text == "PRIMALBOUND / M31":
			label.text = "PRIMALBOUND / M32"
	_button(pause_menu, "FIELD EVENTS & OPERATION JOURNAL", open_readiness_journal)
	if is_instance_valid(guide_text) and is_instance_valid(guide_text.get_parent()):
		_button(guide_text.get_parent(), "FIELD EVENTS & READINESS", open_readiness_journal)
	set_status("M32 / Optional regional events and active Expedition Operations. Events have no expiry; dispatch and extraction use the physical Lodge/field markers.")
	refresh()

func _guide_summary(s: FieldGuideState) -> String:
	var text := super._guide_summary(s)
	if adventure.fstate is M32State:
		var ready := (adventure.fstate as M32State).readiness_index()
		text += "\nFIELD INDEX / %d events · %d mission returns · %d eggs · %d crafts · %d contracts · %d Journey rewards ready\n" % [int(ready.events), int(ready.missions), int(ready.eggs), int(ready.crafts), int(ready.contracts), int(ready.journey)]
	return text

func open_mission_lodge() -> void:
	super.open_mission_lodge()
	if is_instance_valid(modal_content):
		_button(modal_content, "EXPEDITION OPERATIONS / ACTIVE FIELD RUNS", open_operation_board)

func open_field_guide() -> void:
	super.open_field_guide()
	if is_instance_valid(modal_content):
		_button(modal_content, "OPEN FIELD EVENTS & READINESS INDEX", open_readiness_journal)

func _map_title(map_id: int) -> String:
	var safe_id := clampi(map_id, 0, M32Catalog.MAX_MAP_ID)
	var target_tier := 1 + int(safe_id / ExpeditionCatalog.REGIONS)
	var target_region := safe_id % ExpeditionCatalog.REGIONS
	return "Tier %d / %s" % [target_tier, ExpeditionCatalog.NAMES[target_region]]

func _reward_summary(reward: Dictionary) -> String:
	var text := "%d Bones" % int(reward.get("bones", 0))
	for item in reward.get("cargo", {}):
		text += " · %s ×%d" % [str(item), int(reward.cargo[item])]
	return text

func _members_summary(ids: Array) -> String:
	var names: Array[String] = []
	var state := adventure.fstate as M32State
	for id in ids:
		var record := state.creature(str(id))
		names.append(str(record.get("display_name", id)))
	return ", ".join(names)

func open_readiness_journal() -> void:
	var body := _service_title("FIELD EVENTS / OPERATIONS / READINESS")
	var state := adventure.fstate as M32State
	var index := state.readiness_index()
	_label(body, "READY TO REVIEW", 15, PrimalPalette.AMBER)
	_label(body, "%d regional events · %d Lodge returns · %d eggs · %d Workbench orders · %d Field Contracts · %d Journey rewards" % [int(index.events), int(index.missions), int(index.eggs), int(index.crafts), int(index.contracts), int(index.journey)], 13).autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_label(body, "This index stays quiet until opened. Event markers and returned Lodge companions remain available; nothing expires while you are away.", 12).autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	var active: Dictionary = state.m32_meta.active_operation
	if not active.is_empty():
		var limit := 5 if bool(active.continued) else 3
		var status := "ready to extract" if int(active.step) >= limit else "at objective %d / %d" % [int(active.step) + 1, limit]
		_label(body, "ACTIVE OPERATION / %s / %s" % [_map_title(int(active.map_id)), status], 14, PrimalPalette.AMBER_PALE)
		_label(body, "%s · pack: %s\nBase reward: %s\nDeep route: %s" % [M32Catalog.operation_name(str(active.type)), _members_summary(active.pack_ids), _reward_summary(active.base_reward), _reward_summary(active.deep_reward)], 12).autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		if bool(active.challenge):
			var route_id := M32Catalog.challenge_route_id(int(active.map_id), str(active.type))
			var record: Dictionary = state.m32_meta.challenge_records.get(route_id, {"clears": 0, "best_score": 0})
			_label(body, "SEEDED CHALLENGE / %d clears · best %d/5" % [int(record.clears), int(record.best_score)], 12, PrimalPalette.AMBER_PALE)
		var retreat_button := _button(body, "RETREAT / END RUN WITHOUT REWARD", func():
			var result: Dictionary = (adventure as M32World).retreat_operation()
			operation_notice = str(result.get("reason", ""))
			open_readiness_journal()
		)
		retreat_button.disabled = adventure.in_combat()
	else:
		_label(body, "No active field operation. Dispatch a prepared run at the Mosswatch Expedition Board.", 12)
	var current_map := ExpeditionCatalog.map_id(adventure.tier, adventure.region)
	var current_event := M32Catalog.event_for_map(current_map)
	if current_event.is_empty():
		_label(body, "No regional event is indexed for this map.", 12)
	elif state.event_completed(current_map):
		_label(body, "CURRENT MAP / %s · RESOLVED" % str(current_event.name), 12)
	else:
		_label(body, "CURRENT MAP / %s · EVENT MARKER IN THE FIELD" % str(current_event.name), 12, PrimalPalette.AMBER_PALE)
		_label(body, str(current_event.description), 12).autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	var pending := state.pending_event_map_ids()
	_label(body, "VISITED MAP EVENTS / %d pending" % pending.size(), 14, PrimalPalette.AMBER)
	var scroll := ScrollContainer.new()
	scroll.custom_minimum_size = Vector2(0, 160)
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	body.add_child(scroll)
	var list := VBoxContainer.new()
	list.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	scroll.add_child(list)
	if pending.is_empty():
		_label(list, "All visited-map events are resolved. Campaign progression is unchanged by event availability.", 12)
	else:
		for map_id in pending:
			var definition := M32Catalog.event_for_map(int(map_id))
			_label(list, "%s · %s" % [_map_title(int(map_id)), str(definition.name)], 12)
	if not operation_notice.is_empty():
		_label(body, operation_notice, 12, PrimalPalette.AMBER_PALE).autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	var lodge_button := _button(body, "OPEN OPERATIONS BOARD", open_operation_board)
	lodge_button.disabled = not (adventure as M32World).lodge_available()
	lodge_button.tooltip_text = "Dispatch is available at the physical Expedition Board in Mosswatch."
	_button(body, "Close", func(): modal.hide())

func open_operation_board() -> void:
	var body := _service_title("EXPEDITION OPERATIONS / MOSSWATCH")
	var world := adventure as M32World
	var state := world.m32_state()
	var operation: Dictionary = state.m32_meta.active_operation
	if not operation.is_empty():
		var limit := 5 if bool(operation.continued) else 3
		_label(body, "ACTIVE / %s / %d of %d objectives complete" % [_map_title(int(operation.map_id)), int(operation.step), limit], 15, PrimalPalette.AMBER)
		_label(body, "%s · pack: %s" % [M32Catalog.operation_name(str(operation.type)), _members_summary(operation.pack_ids)], 13)
		_label(body, "Base reward: %s\nDeep route reward: %s" % [_reward_summary(operation.base_reward), _reward_summary(operation.deep_reward)], 12).autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		_label(body, "Travel to the marked field location in the selected map. Operations are player-driven and pause safely between objectives.", 12).autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		_button(body, "OPEN FIELD JOURNAL", open_readiness_journal)
		var retreat_button := _button(body, "RETREAT / NO REWARD", func():
			var result: Dictionary = world.retreat_operation()
			operation_notice = str(result.get("reason", ""))
			open_operation_board()
		)
		retreat_button.disabled = adventure.in_combat()
		return
	_label(body, "Choose a visited map, operation, saved pack and supplies. Dispatch freezes the seed and both reward previews. Loaded supplies are spent at start; rewards are granted once after extraction.", 12).autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	if not operation_notice.is_empty():
		_label(body, operation_notice, 12, PrimalPalette.AMBER_PALE).autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	if selected_operation_map not in state.map_visits:
		selected_operation_map = int(state.map_visits[0]) if not state.map_visits.is_empty() else 0
	var map_picker := OptionButton.new()
	map_picker.name = "M32OperationMap"
	for map_id in state.map_visits:
		map_picker.add_item(_map_title(int(map_id)))
		map_picker.set_item_metadata(map_picker.item_count - 1, int(map_id))
		if int(map_id) == selected_operation_map:
			map_picker.select(map_picker.item_count - 1)
	map_picker.item_selected.connect(func(index: int):
		selected_operation_map = int(map_picker.get_item_metadata(index))
		open_operation_board()
	)
	_add_picker_row(body, "DESTINATION", map_picker)
	var type_picker := OptionButton.new()
	for i in M32Catalog.OPERATION_IDS.size():
		type_picker.add_item(M32Catalog.OPERATION_NAMES[i])
		type_picker.set_item_metadata(type_picker.item_count - 1, M32Catalog.OPERATION_IDS[i])
		if M32Catalog.OPERATION_IDS[i] == selected_operation_type:
			type_picker.select(i)
	type_picker.item_selected.connect(func(index: int):
		selected_operation_type = str(type_picker.get_item_metadata(index))
		open_operation_board()
	)
	_add_picker_row(body, "OBJECTIVE", type_picker)
	var pack_picker := OptionButton.new()
	pack_picker.add_item("Active party / current slot order")
	pack_picker.set_item_metadata(0, -1)
	if selected_pack_slot == -1:
		pack_picker.select(0)
	for i in state.party_presets.size():
		var preset: Variant = state.party_presets[i]
		if not preset is Dictionary or not preset.has("members"):
			continue
		pack_picker.add_item("Pack %d · %s" % [i + 1, str(preset.get("name", "Saved pack"))])
		pack_picker.set_item_metadata(pack_picker.item_count - 1, i)
		if selected_pack_slot == i:
			pack_picker.select(pack_picker.item_count - 1)
	pack_picker.item_selected.connect(func(index: int):
		selected_pack_slot = int(pack_picker.get_item_metadata(index))
		open_operation_board()
	)
	_add_picker_row(body, "SAVED PACK", pack_picker)
	var supply_picker := OptionButton.new()
	supply_picker.add_item("No added supplies")
	supply_picker.set_item_metadata(0, "none")
	supply_picker.add_item("Field kit · 1 Field Dressing + 2 River Reed")
	supply_picker.set_item_metadata(1, "field_kit")
	for i in supply_picker.item_count:
		if str(supply_picker.get_item_metadata(i)) == selected_supply_id:
			supply_picker.select(i)
	supply_picker.item_selected.connect(func(index: int):
		selected_supply_id = str(supply_picker.get_item_metadata(index))
		open_operation_board()
	)
	_add_picker_row(body, "SUPPLIES", supply_picker)
	var challenge_toggle := CheckBox.new()
	challenge_toggle.text = "Seeded Trailblazer challenge / 5 objectives / record only"
	challenge_toggle.button_pressed = selected_challenge
	body.add_child(challenge_toggle)
	challenge_toggle.toggled.connect(func(value: bool):
		selected_challenge = value
		open_operation_board()
	)
	var quote := state.operation_quote(selected_operation_map, selected_operation_type, selected_pack_slot, selected_supply_id, selected_challenge)
	if bool(quote.get("ok", false)):
		var terms: Dictionary = quote.terms
		_label(body, "REVIEWED PACK / %s" % _members_summary(quote.party_ids), 13, PrimalPalette.AMBER_PALE)
		_label(body, "REVIEWED SUPPLIES / %s" % ("none" if terms.supplies.is_empty() else str(terms.supplies)), 12)
		_label(body, "SEEDED ROUTE / %d · 3 objectives, then choose extract or continue for 2 more" % int(quote.seed), 12)
		_label(body, "BASE EXTRACTION / %s\nDEEP EXTRACTION / %s" % [_reward_summary(quote.base_reward), _reward_summary(quote.deep_reward)], 13).autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		if selected_challenge:
			var route_id := M32Catalog.challenge_route_id(selected_operation_map, selected_operation_type)
			var record: Dictionary = state.m32_meta.challenge_records.get(route_id, {"clears": 0, "best_score": 0})
			_label(body, "CHALLENGE RECORD / %d clears · best %d/5. No currencies or materials are awarded." % [int(record.clears), int(record.best_score)], 12, PrimalPalette.AMBER_PALE)
	else:
		_label(body, str(quote.get("reason", "Review is unavailable.")), 13, PrimalPalette.AMBER_PALE).autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	var dispatch := _button(body, "DISPATCH ACTIVE OPERATION", func():
		var result: Dictionary = world.start_operation(selected_operation_map, selected_operation_type, selected_pack_slot, selected_supply_id, selected_challenge, str(quote.get("token", "")))
		operation_notice = str(result.get("reason", ""))
		open_operation_board()
	)
	dispatch.disabled = not bool(quote.get("ok", false)) or not world.lodge_available()
	dispatch.tooltip_text = "Dispatch only at the physical Mosswatch Expedition Board."
	if not world.lodge_available():
		_label(body, "Dispatch requires the Lodge Board in Mosswatch (Tier 1 / region 0). This screen is status-only elsewhere.", 12, PrimalPalette.AMBER_PALE).autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_button(body, "Close", func(): modal.hide())

func _add_picker_row(parent: VBoxContainer, title: String, picker: OptionButton) -> void:
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 12)
	parent.add_child(row)
	var label := _label(row, title, 12)
	label.custom_minimum_size.x = 95
	picker.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	row.add_child(picker)

func open_regional_event(map_id: int) -> void:
	var body := _service_title("REGIONAL FIELD EVENT")
	var world := adventure as M32World
	var state := world.m32_state()
	var definition := M32Catalog.event_for_map(map_id)
	if definition.is_empty() or not state.map_visits.has(map_id):
		_label(body, "Visit this map before reviewing its event.", 13)
		return
	_label(body, "%s · %s" % [_map_title(map_id), str(definition.name)], 16, PrimalPalette.AMBER)
	var description := _label(body, str(definition.description), 13)
	description.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	if FieldGuideCatalog.valid_id(str(definition.get("species_id", ""))):
		var species := FieldGuideCatalog.profile(str(definition.species_id))
		_label(body, "LIVING BESTIARY / %s / Evidence: %s" % [str(species.get("name", definition.species_id)), ", ".join(definition.get("research_events", []))], 12, PrimalPalette.AMBER_PALE)
	if state.event_completed(map_id):
		_label(body, "Resolved permanently for this save. Events do not expire or reset with the calendar.", 13)
		_button(body, "Close", func(): modal.hide())
		return
	var reward := M32Catalog.event_reward(str(definition.id), int(definition.tier))
	var review_token := state.event_token(map_id)
	_label(body, "REWARD PREVIEW / %s" % _reward_summary(reward), 13, PrimalPalette.AMBER_PALE).autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_label(body, "Rewards are committed together to the shared stockpile, then your pack. A full wallet or no room leaves the event untouched.", 12).autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	if not world.regional_event_available(map_id):
		_label(body, "Approach the field marker to resolve this event. Journal status is available anywhere.", 12)
	var action_name := "BEGIN ENCOUNTER" if M32Catalog.event_needs_combat(str(definition.id)) else "RESOLVE EVENT"
	var action := _button(body, action_name, func():
		if M32Catalog.event_needs_combat(str(definition.id)):
			world.begin_regional_event_encounter(map_id)
			modal.hide()
		else:
			var result: Dictionary = world.resolve_regional_event(map_id, review_token)
			operation_notice = str(result.get("reason", ""))
			if bool(result.get("ok", false)):
				modal.hide()
			else:
				open_regional_event(map_id)
	)
	action.disabled = not world.regional_event_available(map_id)
	_button(body, "Close", func(): modal.hide())

func open_operation_node() -> void:
	var body := _service_title("EXPEDITION OPERATION / FIELD OBJECTIVE")
	var world := adventure as M32World
	var state := world.m32_state()
	var operation: Dictionary = state.m32_meta.active_operation
	if operation.is_empty():
		_label(body, "No active operation is attached to this marker.", 13)
		return
	var step := int(operation.step)
	var challenge := bool(operation.challenge)
	var limit := 5 if bool(operation.continued) else 3
	_label(body, "%s / %s / objective %d" % [str(operation.id).to_upper(), M32Catalog.operation_name(str(operation.type)), mini(step + 1, limit)], 15, PrimalPalette.AMBER)
	_label(body, "Pack order: %s\nBase extraction: %s\nDeep extraction: %s" % [_members_summary(operation.pack_ids), _reward_summary(operation.base_reward), _reward_summary(operation.deep_reward)], 12).autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	if step < limit:
		var node: Dictionary = operation.nodes[step]
		_label(body, str(node.name), 14, PrimalPalette.AMBER_PALE)
		_label(body, str(node.description), 12).autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		if str(node.kind) == "encounter":
			_button(body, "BEGIN OPERATION ENCOUNTER", func():
				if world.begin_operation_encounter(): modal.hide()
			)
		else:
			_button(body, "COMPLETE FIELD OBJECTIVE", func():
				var result: Dictionary = world.operation_advance()
				operation_notice = str(result.get("reason", ""))
				if bool(result.get("ok", false)): open_operation_node()
				else: open_operation_node()
			)
	else:
		var finish_text := "The five-step seeded challenge is ready for its permanent route record." if challenge and step >= limit else "The reviewed route is complete. Extract now to receive the frozen reward, or abandon with no reward."
		_label(body, finish_text, 13).autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	if not operation_notice.is_empty():
		_label(body, operation_notice, 12, PrimalPalette.AMBER_PALE).autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	if step == 3 and not bool(operation.continued):
		if not challenge:
			_button(body, "EXTRACT / BASE REWARD", func():
				var result: Dictionary = world.extract_operation(str(operation.id), step)
				operation_notice = str(result.get("reason", ""))
				open_readiness_journal()
			)
		_button(body, "CONTINUE DEEPER / 2 MORE OBJECTIVES", func():
			var result: Dictionary = world.continue_operation(str(operation.id), step)
			operation_notice = str(result.get("reason", ""))
			open_operation_node()
		)
	elif step >= limit:
		_button(body, "EXTRACT / CLAIM REVIEWED REWARD", func():
			var result: Dictionary = world.extract_operation(str(operation.id), step)
			operation_notice = str(result.get("reason", ""))
			open_readiness_journal()
		)
	if challenge:
		_label(body, "Trailblazer challenge: complete all five seeded objectives for a permanent route record. No timed expiry, currency reward or companion loss.", 12, PrimalPalette.AMBER_PALE).autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	var retreat_button := _button(body, "RETREAT / NO REWARD", func():
		var result: Dictionary = world.retreat_operation()
		operation_notice = str(result.get("reason", ""))
		open_readiness_journal()
	)
	retreat_button.disabled = adventure.in_combat()
	_button(body, "Close", func(): modal.hide())

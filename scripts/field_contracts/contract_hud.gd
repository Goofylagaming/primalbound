class_name ContractHUD
extends ProfessionHUD

var journey_tab_index := -1
var journey_text: Label
var contract_view := ""

func setup(world: Node) -> void:
	super.setup(world)
	reset_confirm.title = "Begin a new M29 expedition?"
	reset_confirm.dialog_text = "Start fresh campaign progress? Weekly contracts and claimed Journey rewards stay recorded; the M28 source save remains unchanged."
	for label in root_control.find_children("*", "Label", true, false):
		if label.text == "PRIMALBOUND / M28": label.text = "PRIMALBOUND / M29"
	_button(pause_menu, "JOURNEY JOURNAL", open_journey_journal)
	var scroll := ScrollContainer.new()
	scroll.name = "Journey"
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	tabs.add_child(scroll)
	journey_tab_index = tabs.get_tab_count() - 1
	var column := VBoxContainer.new()
	column.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	scroll.add_child(column)
	journey_text = _label(column, "", 12)
	journey_text.custom_minimum_size = Vector2(238, 220)
	journey_text.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_button(column, "Open Journey Journal", open_journey_journal)
	set_status("M29 / Field Contracts and Journey. Claim weekly rewards at the Mosswatch board; review and pin Journey goals anywhere.")
	refresh()

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventKey and event.pressed and not event.echo:
		var code: int = event.physical_keycode if event.physical_keycode != 0 else event.keycode
		if code == KEY_K:
			open_journey_journal()
			get_viewport().set_input_as_handled()
			return
	super._unhandled_input(event)

func refresh() -> void:
	super.refresh()
	_refresh_journey_summary()

func _refresh_journey_summary() -> void:
	if not is_instance_valid(journey_text) or not is_instance_valid(adventure) or not adventure.fstate is ContractState:
		return
	var state := adventure.fstate as ContractState
	var pinned := state.pinned_journey_goal()
	var lines := ["JOURNEY / %d rewards claimed" % state.contract_meta.journey.claimed.size()]
	if pinned.is_empty():
		lines.append("No goal pinned. Choose one from the Journal.")
	else:
		lines.append("PINNED / %s" % str(pinned.name))
		lines.append("%s  %d / %d" % [str(pinned.chapter), int(pinned.progress), int(pinned.target)])
		lines.append("Reward ready to claim" if bool(pinned.earned) and not bool(pinned.claimed) else str(pinned.description))
	journey_text.text = "\n".join(lines)

func refresh_contract_views() -> void:
	_refresh_journey_summary()
	if not is_instance_valid(modal) or not modal.visible:
		return
	match contract_view:
		"weekly": open_contract_board()
		"journey": open_journey_journal()

func _reward_text(reward: Dictionary) -> String:
	return ContractCatalog.reward_text(reward)

func open_contract_board() -> void:
	if not adventure.contract_board_available():
		adventure.player.emit_status("Weekly contracts can only be claimed at the physical Mosswatch Field Contract Board.")
		return
	contract_view = "weekly"
	var body := _service_title("MOSSWATCH / WEEKLY FIELD CONTRACTS")
	var state := adventure.fstate as ContractState
	_label(body, "Protected week %d · Categories follow your field activity. Claims are saved as one transaction." % int(state.contract_meta.week_id), 12).autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	var ready_ids: Array[String] = []
	for row in state.weekly_contract_rows():
		var id := str(row.id)
		_label(body, str(row.category).to_upper(), 12, PrimalPalette.AMBER)
		var heading := _label(body, "%s  ·  %d / %d" % [str(row.name), int(row.progress), int(row.target)], 15, PrimalPalette.AMBER_PALE)
		heading.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		_label(body, str(row.description) + "\nReward: " + _reward_text(row.reward), 12).autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		var quote := state.quote_weekly_claim([id])
		var button_text := "CLAIMED" if bool(row.claimed) else ("CLAIM" if bool(row.ready) else "IN PROGRESS")
		var claim := _button(body, button_text, func():
			var ids: Array[String] = [id]
			var ok: bool = adventure.claim_weekly_contracts(ids, str(quote.get("token", "")))
			if not ok: set_status(adventure.contract_action_error())
			open_contract_board()
		)
		claim.disabled = bool(row.claimed) or not bool(quote.get("ok", false)) or not adventure.contract_board_available()
		if bool(row.ready) and not bool(row.claimed) and bool(quote.get("ok", false)):
			ready_ids.append(id)
	var claim_all_quote := state.quote_weekly_claim(ready_ids)
	var claim_all := _button(body, "CLAIM ALL READY", func():
		var ok: bool = adventure.claim_weekly_contracts(claim_all_quote.get("ids", []), str(claim_all_quote.get("token", "")))
		if not ok: set_status(adventure.contract_action_error())
		open_contract_board()
	)
	claim_all.disabled = not bool(claim_all_quote.get("ok", false)) or not adventure.contract_board_available()
	_button(body, "Journey Journal", open_journey_journal)

func open_journey_journal() -> void:
	contract_view = "journey"
	var body := _service_title("JOURNEY JOURNAL / PERMANENT MILESTONES")
	var state := adventure.fstate as ContractState
	_label(body, "Progress is read from your saved World state. Earned rewards stay available until claimed; pin one goal to keep it in the Field Guide.", 12).autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	var current_chapter := ""
	for goal in state.journey_goals():
		var chapter := str(goal.chapter)
		if chapter != current_chapter:
			current_chapter = chapter
			_label(body, chapter.to_upper(), 14, PrimalPalette.AMBER)
		var status := "CLAIMED" if bool(goal.claimed) else ("REWARD READY" if bool(goal.earned) else "%d / %d" % [int(goal.progress), int(goal.target)])
		var title := _label(body, "%s  ·  %s" % [str(goal.name), status], 14, PrimalPalette.AMBER_PALE)
		title.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		_label(body, str(goal.description) + "\nReward: " + _reward_text(goal.reward), 12).autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		var row := HBoxContainer.new()
		body.add_child(row)
		var id := str(goal.id)
		var pin := _button(row, "UNPIN" if bool(goal.pinned) else "PIN GOAL", func():
			if not adventure.pin_journey_goal(id): set_status("That goal could not be pinned.")
			open_journey_journal()
		)
		pin.disabled = bool(goal.claimed)
		var quote := state.quote_journey_claim(id)
		var claim := _button(row, "CLAIM REWARD", func():
			var ok: bool = adventure.claim_journey_reward(id, str(quote.get("token", "")))
			if not ok: set_status(adventure.contract_action_error())
			open_journey_journal()
		)
		claim.disabled = bool(goal.claimed) or not bool(quote.get("ok", false))
	_button(body, "Close", func(): modal.hide())

class_name SanctuaryHUD
extends FrontierHUD

var companion_roster_text: Label

func setup(world: Node) -> void:
	super.setup(world)
	for node in root_control.find_children("*", "Label", true, false):
		var label := node as Label
		if label != null and label.text == "M4 / THE WILDLANDS ATLAS":
			label.text = "M5 / THE LIVING SANCTUARY"
	reset_confirm.title = "Start a new M5 expedition?"
	reset_confirm.dialog_text = "Resets M5 progress only. M4 and browser-game saves are untouched.\nThe previous valid M5 save is retained as a backup."
	target_text.text = "Click move / K companions / Right-drag rotate / Wheel zoom"
	var scroll := ScrollContainer.new()
	scroll.name = "Companions"
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	tabs.add_child(scroll)
	var col := VBoxContainer.new()
	col.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	scroll.add_child(col)
	companion_roster_text = _label(col, "", 14)
	companion_roster_text.custom_minimum_size = Vector2(238, 270)
	companion_roster_text.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	refresh()

func refresh() -> void:
	super.refresh()
	if not is_instance_valid(adventure) or not adventure.fstate is SanctuaryState:
		return
	var s := adventure.fstate as SanctuaryState
	var profile := s.active_profile()
	companion_text.text = "%s / %s Lv.%d / %.1f damage" % [
		profile.name,
		profile.role,
		int(profile.level),
		float(profile.damage)
	]
	skills_text.text = skills_text.text.replace(
		"Ember gains bond XP on first clears.",
		"The active companion gains personal XP on first clears, landmarks and dungeon seals."
	)
	if is_instance_valid(companion_roster_text):
		companion_roster_text.text = _roster_summary(s)

func _roster_summary(s: SanctuaryState) -> String:
	var text := "SANCTUARY ROSTER\nK opens this journal tab.\nRecruit or swap companions at Mosswatch.\n"
	for id in CompanionCatalog.ORDER:
		var profile := CompanionCatalog.profile(id)
		var unlocked := s.unlocked_companions.has(id)
		var xp_value := int(s.companion_xp.get(id, 0))
		var marker := "ACTIVE" if s.active_companion == id else ("RECRUITED" if unlocked else "LOCKED")
		text += "\n%s / %s\n%s / %s\n" % [profile.name, profile.species, profile.role, marker]
		if unlocked:
			text += "Lv.%d / %d XP / %.1f damage\n" % [
				CompanionCatalog.level_from_xp(xp_value),
				xp_value,
				CompanionCatalog.attack_damage(id, xp_value)
			]
		else:
			text += CompanionCatalog.requirement(id) + "\n"
	return text

func open_sanctuary() -> void:
	var body := _service_title("MOSSWATCH SANCTUARY / COMPANION ROSTER")
	var s := adventure.fstate as SanctuaryState
	var intro := _label(
		body,
		"Only one dinosaur travels with the explorer. Recruited companions remain safely at the Sanctuary and keep their own XP.",
		14
	)
	intro.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	intro.custom_minimum_size.x = 570
	for id in CompanionCatalog.ORDER:
		var profile := CompanionCatalog.profile(id)
		var unlocked := s.unlocked_companions.has(id)
		var xp_value := int(s.companion_xp.get(id, 0))
		_label(body, "%s / %s / %s" % [profile.name, profile.species, profile.role], 18, PrimalPalette.AMBER_PALE)
		var details := _label(
			body,
			"%s\nLv.%d / %.1f damage / %.2fs attack rhythm\n%s" % [
				profile.description,
				CompanionCatalog.level_from_xp(xp_value),
				CompanionCatalog.attack_damage(id, xp_value),
				float(profile.attack_interval),
				s.requirement_progress(id)
			],
			13
		)
		details.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		if unlocked:
			var select := _button(
				body,
				"ACTIVE" if s.active_companion == id else "Travel with %s" % profile.name,
				_select_companion.bind(id)
			)
			select.disabled = s.active_companion == id
		else:
			var claim := _button(body, "Recruit %s" % profile.name, _claim_companion.bind(id))
			claim.disabled = not s.unlock_ready(id)
		var divider := HSeparator.new()
		body.add_child(divider)
	var note := _label(
		body,
		"Prototype note: Cinder and Tide currently use licensed rex/raptor archetype models while species-specific art is produced.",
		12,
		Color("aabca8")
	)
	note.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART

func _claim_companion(id: String) -> void:
	adventure.claim_companion(id)
	open_sanctuary()

func _select_companion(id: String) -> void:
	adventure.select_companion(id)
	open_sanctuary()

func open_route(group: int) -> void:
	var stage: int = adventure.next_at_camp(group)
	var body := _service_title(CampaignCatalog.ROUTES[adventure.region][group])
	if stage < 1:
		_label(body, "This route is locked. Clear earlier campaign stages first.", 16)
		return
	var info := CampaignCatalog.encounter(stage)
	var companion_name: String = str((adventure.fstate as SanctuaryState).active_profile().get("name", "Ember"))
	_label(body, "Stage %d / %s" % [stage, info.name], 18)
	_label(body, "%d HP / %d coins on first clear" % [int(info.hp), int(info.coins)], 16)
	_label(
		body,
		"Guardian: dodge its orange stomp warning." if info.boss else "Click the creature to attack. %s assists automatically." % companion_name,
		14
	)
	_label(body, "Replays award fewer coins and no first-clear XP.", 13)
	_button(body, "Begin encounter", func():
		adventure.begin_stage(group)
		modal.hide()
	)

func open_dungeon_gate() -> void:
	var body := _service_title(CampaignCatalog.DUNGEONS[adventure.region])
	var companion_name: String = str((adventure.fstate as SanctuaryState).active_profile().get("name", "Ember"))
	var text := _label(
		body,
		"A separate underground route with two sentries and a guardian.\n\nExplore the side rooms and defeat all three before opening the reliquary.\n\nFirst clear: 150 coins, a permanent journal seal, and 50 %s XP. Later clears: 20 coins.\n\nEnemy health and unfinished dungeon fights reset on exit or reload. Your first-clear seal is permanent.\n\nBring dressings. You can retreat through the entrance outside combat." % companion_name,
		16
	)
	text.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	text.custom_minimum_size.x = 570
	_button(body, "Enter dungeon", func():
		if adventure.request_zone(adventure.region, true):
			modal.hide()
	)

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventKey and event.pressed and not event.echo and event.keycode == KEY_K:
		tabs.current_tab = 3
		set_status("Companion journal opened. Visit Mosswatch Sanctuary to recruit or swap.")
		get_viewport().set_input_as_handled()
		return
	super._unhandled_input(event)

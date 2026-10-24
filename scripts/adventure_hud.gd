class_name AdventureHUD
extends CanvasLayer

var adventure: Node
var health_bar: ProgressBar
var health_text: Label
var companion_text: Label
var objective: Label
var inventory_text: Label
var skills_text: Label
var status_text: Label
var target_text: Label
var hover_text: Label
var sound_button: Button
var tabs: TabContainer
var modal: PanelContainer
var modal_content: VBoxContainer
var pause_panel: PanelContainer
var pause_menu: VBoxContainer
var reset_confirm: ConfirmationDialog
var refresh_clock := 0.0
var save_status := "Offline / local prototype"

func setup(world: Node) -> void:
	adventure = world
	process_mode = Node.PROCESS_MODE_ALWAYS
	add_to_group("hud")
	var root := Control.new()
	root.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(root)
	var theme := Theme.new()
	theme.default_font_size = 16
	for style in ["normal","hover","pressed","focus"]:
		var box := _style(Color("294138") if style == "normal" else Color("4b6045"))
		theme.set_stylebox(style,"Button",box)
	theme.set_color("font_color","Button",Color("f0e5c7"))
	root.theme = theme
	var left := _panel(root,Vector2(18,18),Vector2(306,178))
	var info := _column(left)
	_label(info,"PRIMALBOUND WORLD",22,PrimalPalette.AMBER)
	_label(info,"M3 / MOSSWATCH REBORN",12,Color("abc6b1"))
	health_text = _label(info,"EXPLORER",15)
	health_bar = ProgressBar.new()
	health_bar.custom_minimum_size = Vector2(270,12)
	health_bar.show_percentage = false
	health_bar.add_theme_stylebox_override("background",_style(Color("0f1815")))
	health_bar.add_theme_stylebox_override("fill",_style(Color("7a9d56")))
	info.add_child(health_bar)
	companion_text = _label(info,"EMBER / Bond 1",14,Color("b9d09a"))
	var right := _panel(root,Vector2(-318,18),Vector2(300,355),true)
	var right_col := _column(right)
	_label(right_col,"FIELD JOURNAL",18,PrimalPalette.AMBER)
	tabs = TabContainer.new()
	tabs.custom_minimum_size = Vector2(272,280)
	tabs.size_flags_vertical = Control.SIZE_EXPAND_FILL
	right_col.add_child(tabs)
	for title in ["Quest","Satchel","Skills"]:
		var box := VBoxContainer.new()
		box.name = title
		box.add_theme_constant_override("separation",12)
		tabs.add_child(box)
		var text := _label(box,"",16)
		text.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		text.custom_minimum_size = Vector2(255,240)
		match title:
			"Quest": objective = text
			"Satchel": inventory_text = text
			"Skills": skills_text = text
	var bottom := _panel(root,Vector2(18,-122),Vector2(-36,104))
	bottom.anchor_top = 1
	bottom.anchor_bottom = 1
	bottom.anchor_right = 1
	bottom.offset_right = -18
	var footer := _column(bottom)
	status_text = _label(footer,"Welcome to Mosswatch. Click Keeper Mara to begin.",16,Color("f0e5c7"))
	status_text.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation",10)
	footer.add_child(row)
	_button(row,"HEAL  [H]",func(): adventure.use_dressing())
	_button(row,"SAVE  [F5]",func(): adventure.save_progress(true))
	_button(row,"LOAD  [F9]",func(): adventure.load_progress(true))
	_button(row,"MENU  [Esc]",toggle_pause)
	target_text = _label(row,"Click move / Right-drag rotate / Wheel zoom / M sound",13,Color("a0b7a7"))
	target_text.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	target_text.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	hover_text = _label(root,"",18,PrimalPalette.AMBER_PALE)
	hover_text.set_anchors_and_offsets_preset(Control.PRESET_CENTER_BOTTOM)
	hover_text.offset_top = -157
	hover_text.offset_bottom = -127
	hover_text.offset_left = -330
	hover_text.offset_right = 330
	hover_text.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	hover_text.add_theme_constant_override("outline_size",6)
	hover_text.add_theme_color_override("font_outline_color",Color("17251d"))
	modal = _panel(root,Vector2(-260,-175),Vector2(520,350))
	modal.anchor_left = 0.5
	modal.anchor_right = 0.5
	modal.anchor_top = 0.5
	modal.anchor_bottom = 0.5
	modal.visible = false
	modal_content = _column(modal)
	pause_panel = _panel(root,Vector2(-190,-180),Vector2(380,360))
	pause_panel.anchor_left = 0.5
	pause_panel.anchor_right = 0.5
	pause_panel.anchor_top = 0.5
	pause_panel.anchor_bottom = 0.5
	pause_panel.visible = false
	pause_menu = _column(pause_panel)
	var menu := pause_menu
	_label(menu,"EXPEDITION PAUSED",22,PrimalPalette.AMBER)
	_button(menu,"Resume",toggle_pause)
	sound_button = _button(menu,"SFX: ON  [M]",toggle_audio)
	_button(menu,"Save progress",func(): adventure.save_progress(true))
	_button(menu,"New expedition...",func(): reset_confirm.popup_centered())
	_button(menu,"Save and quit",func():
		if adventure.save_progress(true):
			M24Music.stop_for_exit()
			get_tree().quit()
	)
	_label(menu,"Offline prototype. No online accounts or trading.",13)
	reset_confirm = ConfirmationDialog.new()
	reset_confirm.title = "Start a new expedition?"
	reset_confirm.dialog_text = "This resets this prototype's local progress only.\nYour previous save is retained as a backup."
	root.add_child(reset_confirm)
	reset_confirm.confirmed.connect(func():
		get_tree().paused = false
		adventure.new_expedition()
	)
	adventure.player.status_changed.connect(set_status)
	refresh()

func _style(color: Color) -> StyleBoxFlat:
	var box := StyleBoxFlat.new()
	box.bg_color = color
	box.border_color = Color("63704b")
	box.set_border_width_all(1)
	box.set_corner_radius_all(5)
	box.content_margin_left = 10
	box.content_margin_right = 10
	box.content_margin_top = 8
	box.content_margin_bottom = 8
	return box

func _panel(parent: Control, pos: Vector2, size: Vector2, right: bool = false) -> PanelContainer:
	var panel := PanelContainer.new()
	parent.add_child(panel)
	if right:
		panel.anchor_left = 1
		panel.anchor_right = 1
	panel.offset_left = pos.x
	panel.offset_top = pos.y
	panel.offset_right = pos.x+size.x
	panel.offset_bottom = pos.y+size.y
	panel.add_theme_stylebox_override("panel",_style(Color(0.065,0.10,0.085,0.94)))
	return panel

func _column(parent: Node) -> VBoxContainer:
	var col := VBoxContainer.new()
	col.add_theme_constant_override("separation",9)
	parent.add_child(col)
	return col

func _label(parent: Node, text: String, size: int = 16, color: Color = Color("d5dfca")) -> Label:
	var label := Label.new()
	label.text = text
	label.add_theme_font_size_override("font_size",size)
	label.add_theme_color_override("font_color",color)
	label.mouse_filter = Control.MOUSE_FILTER_IGNORE
	parent.add_child(label)
	return label

func _button(parent: Node, text: String, action: Callable) -> Button:
	var button := Button.new()
	button.text = text
	button.custom_minimum_size.y = 34
	button.pressed.connect(action)
	parent.add_child(button)
	return button

func set_status(message: String) -> void:
	status_text.text = message

func _process(delta: float) -> void:
	refresh_clock -= delta
	if refresh_clock <= 0 and is_instance_valid(adventure):
		refresh_clock = 0.15
		refresh()

func refresh() -> void:
	var s: AdventureState = adventure.state
	health_bar.value = adventure.player.health
	health_text.text = "EXPLORER   %d / 100 HP" % ceili(adventure.player.health)
	companion_text.text = "EMBER  /  Bond %d  /  %d XP" % [s.bond_level(),s.bond_xp]
	objective.text = s.objective() + "\n\n" + adventure.direction_hint() + "\n\n" + save_status
	inventory_text.text = "SATCHEL  %d / %d\n" % [s.used(),AdventureState.CAPACITY]
	for item in AdventureState.ITEMS:
		inventory_text.text += "\n%s   %d" % [item,s.count(item)]
	inventory_text.text += "\n\nEquipped: " + ("Flint Spear" if s.spear else "Unarmed")
	skills_text.text = "EXPLORER SKILLS\n"
	for skill in AdventureState.SKILLS:
		skills_text.text += "\n%s  Lv.%d  (%d XP)" % [skill,s.level(skill),int(s.xp.get(skill,0))]
	skills_text.text += "\n\nEmber gains bond XP from victories. Higher bond increases its damage."

func _clear_modal() -> void:
	for child in modal_content.get_children():
		modal_content.remove_child(child)
		child.queue_free()

func show_dialogue(message: String) -> void:
	_clear_modal()
	_label(modal_content,"MOSSWATCH OUTPOST",20,PrimalPalette.AMBER)
	var text := _label(modal_content,message,17)
	text.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	text.custom_minimum_size = Vector2(470,200)
	_button(modal_content,"Continue",func(): modal.hide())
	modal.show()
	refresh()

func open_workbench() -> void:
	_clear_modal()
	_label(modal_content,"MOSSWATCH WORKBENCH",20,PrimalPalette.AMBER)
	_label(modal_content,"Flint Spear / 13 damage / automatically equipped",16)
	_label(modal_content,"3 Mosswood Fibre + 2 Mosswood + 2 Flint",14)
	_button(modal_content,"Craft Flint Spear",func(): adventure.craft_at_bench("spear"))
	_label(modal_content,"Field Dressing / restores 40 HP\n2 Mosswood Fibre + 1 Mosswood",15)
	_button(modal_content,"Craft Field Dressing",func(): adventure.craft_at_bench("dressing"))
	_button(modal_content,"Close",func(): modal.hide())
	modal.show()

func toggle_pause() -> void:
	if modal.visible:
		modal.hide()
		if get_tree().paused:
			pause_panel.show()
			return
	get_tree().paused = not get_tree().paused
	pause_panel.visible = get_tree().paused

func _unhandled_input(event: InputEvent) -> void:
	if not event is InputEventKey or not event.pressed or event.echo:
		return
	if M31Controls.matches_event(event, "journal"):
		tabs.current_tab = 0
		get_viewport().set_input_as_handled()
		return
	match event.keycode:
		KEY_ESCAPE: toggle_pause()
		KEY_F5: adventure.save_progress(true)
		KEY_F9: adventure.load_progress(true)
		KEY_H:
			if not get_tree().paused:
				adventure.use_dressing()
		KEY_I: tabs.current_tab = 1
		KEY_M: toggle_audio()
		_: return
	get_viewport().set_input_as_handled()

func set_hover(text: String) -> void:
	if is_instance_valid(hover_text): hover_text.text = text

func toggle_audio() -> void:
	if is_instance_valid(adventure.audio):
		adventure.audio.set_muted(not adventure.audio.muted)
		sound_button.text = "SFX: %s  [M]" % ("OFF" if adventure.audio.muted else "ON")

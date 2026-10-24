class_name SquadHUD
extends GearHUD
var command_panel: PanelContainer
var skill_button: Button
var stance_button: Button
var recall_button: Button
var skill_meter: ProgressBar
var command_hint: Label
var target_panel: PanelContainer
var target_name: Label
var target_health: ProgressBar
var target_state: Label
var stomp_meter: ProgressBar
var favourite_button: Button
var sword_setup: Button
var spear_setup: Button
var inspected_id := ""

func setup(world: Node) -> void:
	super.setup(world)
	for label in root_control.find_children("*","Label",true,false):
		if label.text=="M7 / THE FIELD ARMOURY": label.text="M8 / THE BONDED HUNT"
	reset_confirm.title="Start a new M8 expedition?"
	reset_confirm.dialog_text="Reset M8 only? The previous valid M8 save is backed up. M7 and the browser game remain untouched."
	import_confirm.title="Import your M7 expedition?"
	import_confirm.dialog_text="Replace this M8 expedition with a copy of M7? All equipment and companions are retained. M7 is never changed; the previous valid M8 checkpoint is backed up."
	for connection in import_confirm.confirmed.get_connections(): import_confirm.confirmed.disconnect(connection.callable)
	import_confirm.confirmed.connect(func():
		get_tree().paused=false;pause_panel.hide();adventure.import_m7()
	)
	for button in pause_panel.find_children("*","Button",true,false):
		if button.text=="Import M6 progress...": button.text="Import M7 progress..."
	target_text.text="Q skill / F stance / X recall"
	tabs.get_child(3).name="Bond"
	_build_commands()
	_add_gear_tools()
	set_status("Select an enemy, then %s for your companion skill. F: Assist/Passive. %s: recall. %s: gear." % [M31Controls.key_label("companion_skill"),M31Controls.key_label("companion_recall"),M31Controls.key_label("gear")])
	refresh()

func _build_commands() -> void:
	command_panel=_panel(root_control,Vector2(-440,-223),Vector2(880,78))
	command_panel.anchor_left=0.5;command_panel.anchor_right=0.5
	command_panel.anchor_top=1;command_panel.anchor_bottom=1
	var col:=_column(command_panel)
	col.add_theme_constant_override("separation",4)
	var row:=HBoxContainer.new();row.add_theme_constant_override("separation",10);col.add_child(row)
	skill_button=_button(row,"",func(): adventure.queue_companion_skill())
	skill_button.custom_minimum_size.x=270
	stance_button=_button(row,"",_toggle_stance)
	stance_button.custom_minimum_size.x=195
	recall_button=_button(row,"RECALL [X]",func(): adventure.recall_companion())
	recall_button.custom_minimum_size.x=135
	for button in [skill_button,stance_button,recall_button]: button.focus_mode=Control.FOCUS_NONE
	skill_meter=ProgressBar.new();skill_meter.custom_minimum_size=Vector2(190,15)
	skill_meter.size_flags_horizontal=Control.SIZE_EXPAND_FILL;skill_meter.show_percentage=false
	skill_meter.add_theme_stylebox_override("fill",_style(Color("caa25b")))
	row.add_child(skill_meter)
	command_hint=_label(col,"",12,PrimalPalette.AMBER_PALE)
	command_hint.clip_text=true
	target_panel=_panel(root_control,Vector2(-264,16),Vector2(528,103))
	target_panel.anchor_left=0.5;target_panel.anchor_right=0.5
	var target_col:=_column(target_panel);target_col.add_theme_constant_override("separation",4)
	target_name=_label(target_col,"",15,PrimalPalette.AMBER_PALE)
	target_name.clip_text=true;target_name.custom_minimum_size.x=500
	target_health=ProgressBar.new();target_health.custom_minimum_size=Vector2(500,12);target_health.show_percentage=false
	target_health.add_theme_stylebox_override("fill",_style(Color("b97455")))
	target_col.add_child(target_health)
	target_state=_label(target_col,"",13)
	stomp_meter=ProgressBar.new();stomp_meter.custom_minimum_size=Vector2(500,8);stomp_meter.show_percentage=false
	stomp_meter.add_theme_stylebox_override("fill",_style(Color("efb34b")))
	target_col.add_child(stomp_meter)
	# Overlays remain above the new HUD and cannot click through to commands.
	for panel in [modal,atlas_panel,gear_panel,pause_panel]: root_control.move_child(panel,root_control.get_child_count()-1)

func _add_gear_tools() -> void:
	var right: Node=item_list.get_parent()
	var tools:=HBoxContainer.new();tools.add_theme_constant_override("separation",8)
	right.add_child(tools);right.move_child(tools,1)
	sword_setup=_button(tools,"Best sword + shield",func(): _act("best","sword"))
	spear_setup=_button(tools,"Best spear",func(): _act("best","spear"))
	item_list.custom_minimum_size.y=174
	item_details.custom_minimum_size.y=120
	favourite_button=_button(equip_button.get_parent(),"Favourite",func(): _act("favourite",selected_id()))
	var note:=_label(right,"Favourites protect every copy from selling and salvage.",12,PrimalPalette.AMBER_PALE)
	note.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART

func _toggle_stance() -> void:
	var s:=adventure.fstate as SquadState
	adventure.set_companion_stance("passive" if s.companion_mode=="assist" else "assist")

func _item_selected() -> void:
	super._item_selected()
	if not is_instance_valid(favourite_button) or not adventure.fstate is SquadState: return
	var s:=adventure.fstate as SquadState
	var id:=selected_id()
	if id!=inspected_id:
		inspected_id=id
		item_list.ensure_current_is_visible()
	favourite_button.disabled=id.is_empty() or not adventure.can_change_gear()
	favourite_button.text="Unprotect" if s.favourites.has(id) else "Favourite"
	if s.favourites.has(id):
		sell_button.disabled=true;salvage_button.disabled=true

func _refresh_gear() -> void:
	super._refresh_gear()
	if not is_instance_valid(sword_setup) or not gear_panel.visible or not adventure.fstate is SquadState: return
	var s:=adventure.fstate as SquadState
	for i in range(displayed_ids.size()):
		var id:=displayed_ids[i]
		var text: String="%s  x%d%s%s" % [GearCatalog.item(id).name,s.owned(id),"  [WORN]" if s.worn(id) else "","  [FAV]" if s.favourites.has(id) else ""]
		item_list.set_item_text(i,text)
	sword_setup.disabled=not adventure.can_change_gear()
	spear_setup.disabled=sword_setup.disabled
	gear_summary.text+="   /   FAVOURITES %d" % s.favourites.size()

func refresh() -> void:
	super.refresh()
	if not is_instance_valid(command_panel) or not is_instance_valid(adventure) or not adventure.fstate is SquadState: return
	var s:=adventure.fstate as SquadState
	var overlay:=modal.visible or atlas_panel.visible or gear_panel.visible or pause_panel.visible or get_tree().paused
	command_panel.visible=not overlay
	var info:=SquadCatalog.skill(s.active_companion)
	var cooldown:=float(s.skill_cooldowns[s.active_companion])
	var busy:=not (adventure.companion as SquadCompanion).skill_id.is_empty()
	var available: bool=adventure.command_available()
	var target:=adventure.player.combat_target as SquadEnemy
	var alive:=is_instance_valid(target) and not target.dead
	skill_button.text="%s [%s]%s" % [info.name,M31Controls.key_label("companion_skill")," / %ds" % ceili(cooldown) if cooldown>0 else (" / READY" if not busy else " / CASTING")]
	skill_button.tooltip_text=str(info.description)
	skill_button.disabled=not available or not alive or cooldown>0 or busy or s.companion_mode!="assist" or adventure.command_queued
	stance_button.text="%s [%s]" % ["ASSIST" if s.companion_mode=="assist" else "PASSIVE",M31Controls.key_label("companion_stance")]
	stance_button.disabled=not available
	recall_button.disabled=not available
	skill_meter.value=100.0*(1.0-cooldown/float(info.cooldown))
	var buff: String="PACK RALLY %.1fs / +35%% damage" % s.rally_remaining if s.rally_remaining>0 else str(info.description)
	command_hint.text="%s / %s" % [str(s.active_profile().name),buff]
	if s.companion_mode=="passive": command_hint.text="PASSIVE: companion follows without attacking. Press %s to restore Assist." % M31Controls.key_label("companion_stance")
	if is_instance_valid(companion_roster_text):
		companion_roster_text.text=_roster_summary(s)+"\nCOMMANDS\n%s: active skill / %s: Assist or Passive / %s: Recall\n" % [M31Controls.key_label("companion_skill"),M31Controls.key_label("companion_stance"),M31Controls.key_label("companion_recall")]
		for id in SquadCatalog.ORDER:
			companion_roster_text.text+="\n%s / %s\n%s\n" % [CompanionCatalog.profile(id).name,SquadCatalog.skill(id).name,SquadCatalog.skill(id).description]
		if not adventure.combat_events.is_empty(): companion_roster_text.text+="\nRECENT EVENTS\n"+"\n".join(adventure.combat_events)
	if not alive:
		for candidate in adventure.enemies:
			if is_instance_valid(candidate) and candidate is SquadEnemy and candidate.engaged and not candidate.dead:
				target=candidate;alive=true;break
	target_panel.visible=alive and not overlay
	if alive:
		target_name.text="%s / %d HP" % [target.display_name,ceili(target.health)]
		target_health.value=100.0*target.health/maxf(1,target.max_health)
		if target.windup>0:
			target_state.text="STOMP IN %.1fs / MOVE OUT OF THE ORANGE CIRCLE" % target.windup
			target_state.add_theme_color_override("font_color",PrimalPalette.AMBER)
		else:
			target_state.text=target.effect_text()
			if target_state.text.is_empty(): target_state.text="Guardian: ground attacks bypass shields" if target.boss else "Direct attacks can be blocked from the front"
			target_state.add_theme_color_override("font_color",Color("cbdcc8"))
		stomp_meter.visible=target.windup>0
		stomp_meter.value=100.0*target.windup/1.8

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventKey and event.pressed and not event.echo:
		var skill := M31Controls.matches_event(event,"companion_skill")
		var recall := M31Controls.matches_event(event,"companion_recall")
		var stance := M31Controls.matches_event(event,"companion_stance")
		if skill or recall or stance:
			if adventure.command_available():
				if skill: adventure.queue_companion_skill()
				elif recall: adventure.recall_companion()
				else:
					var mode := "passive" if (adventure.fstate as SquadState).companion_mode=="assist" else "assist"
					adventure.set_companion_stance(mode)
			get_viewport().set_input_as_handled()
			return
	super._unhandled_input(event)

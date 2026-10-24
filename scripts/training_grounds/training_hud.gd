class_name TrainingHUD
extends GrowthHUD

var training_notice := ""
var training_target_id := ""
var training_team: Array = []
var training_team_label := "Current active party"
var training_target_picker: OptionButton
var training_team_picker: OptionButton
var end_training_button: Button
var _target_choices: Array[Dictionary] = []
var _team_choices: Array[Dictionary] = []
var _last_training_refresh := 0.0

func setup(world: Node) -> void:
	super.setup(world)
	for label in root_control.find_children("*","Label",true,false):
		if label.text == "PRIMALBOUND / M26":
			label.text = "PRIMALBOUND / M27"
	set_status("M27 / Training Grounds. Practice and assessment use reached targets inside a no-reward sandbox at the Mosswatch yard.")
	_button(pause_menu,"TRAINING GROUNDS",_open_training_from_pause)
	end_training_button = _button(pause_menu,"END PRACTICE SESSION",_stop_training)
	end_training_button.visible = false

func _open_training_from_pause() -> void:
	get_tree().paused = false
	pause_panel.hide()
	call_deferred("open_training_grounds")

func _stop_training() -> void:
	if not adventure.training_session_active:
		return
	get_tree().paused = false
	pause_panel.hide()
	adventure.finish_training_session("Stopped by player")

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventKey and event.pressed and not event.echo and event.keycode == KEY_ESCAPE:
		if is_instance_valid(atlas_panel) and atlas_panel.visible:
			atlas_panel.hide()
		if adventure.training_session_active:
			if modal.visible:
				modal.hide()
				if get_tree().paused:
					pause_panel.show()
					get_viewport().set_input_as_handled()
					return
			get_tree().paused = not get_tree().paused
			pause_panel.visible = get_tree().paused
			get_viewport().set_input_as_handled()
			return
	super._unhandled_input(event)

func open_training_grounds() -> void:
	if not adventure.training_yard_available():
		adventure.player.emit_status("Approach the physical Mosswatch Training Grounds outside combat.")
		return
	var body := _service_title("MOSSWATCH / TRAINING GROUNDS")
	var state := adventure.fstate as GrowthState
	_label(body,"Practice Session runs one real-time World fight. Assessment runs the same controlled trial and records a sample report for comparing builds.",13).autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_label(body,"Sandbox rules: no Bones, Coins or materials spent; no ammo or Aether lost; no gear or campaign progress; no first-clear, DNA or set rewards; no real companion downed state. Nothing is saved from a trial.",12,PrimalPalette.AMBER_PALE).autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	if not training_notice.is_empty():
		_label(body,training_notice,13,PrimalPalette.AMBER_PALE).autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	var target_row := HBoxContainer.new();body.add_child(target_row)
	_label(target_row,"REACHED TARGET",13,PrimalPalette.AMBER)
	training_target_picker = OptionButton.new();training_target_picker.size_flags_horizontal = Control.SIZE_EXPAND_FILL;target_row.add_child(training_target_picker)
	_target_choices = TrainingCatalog.available_targets(state,adventure.tier)
	var selected_index := 0
	for index in _target_choices.size():
		var target: Dictionary = _target_choices[index]
		training_target_picker.add_item("%s / %s" % [TrainingCatalog.kind_label(str(target.kind)),str(target.name)])
		if str(target.id) == training_target_id:
			selected_index = index
	if not _target_choices.is_empty():
		training_target_picker.select(selected_index)
		training_target_id = str(_target_choices[selected_index].id)
	training_target_picker.item_selected.connect(func(index:int):training_target_id=str(_target_choices[index].id))
	var team_row := HBoxContainer.new();body.add_child(team_row)
	_label(team_row,"SANDBOX PARTY",13,PrimalPalette.AMBER)
	training_team_picker = OptionButton.new();training_team_picker.size_flags_horizontal = Control.SIZE_EXPAND_FILL;team_row.add_child(training_team_picker)
	_team_choices.clear()
	var active_ids: Array = state.active_party.duplicate(true)
	_team_choices.append({"label":"Current active party","members":active_ids})
	for preset in state.party_presets:
		if not preset is Dictionary or not preset.has("members"):
			continue
		_team_choices.append({"label":str(preset.get("name","Saved party")),"members":preset.members.duplicate(true)})
	var selected_team := 0
	for index in _team_choices.size():
		var choice: Dictionary = _team_choices[index]
		training_team_picker.add_item(str(choice.label))
		if str(choice.label) == training_team_label and choice.members == training_team:
			selected_team = index
	if training_team.is_empty():
		training_team = active_ids
		training_team_label = "Current active party"
	training_team_picker.select(selected_team)
	training_team = _team_choices[selected_team].members.duplicate(true)
	training_team_label = str(_team_choices[selected_team].label)
	training_team_picker.item_selected.connect(func(index:int):
		training_team = _team_choices[index].members.duplicate(true)
		training_team_label = str(_team_choices[index].label))
	if _target_choices.is_empty():
		_label(body,"No targets are available yet. Clear or reach a campaign encounter, Guardian, or final Guardian; mutants appear after discovery.",13).autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	var buttons := HBoxContainer.new();body.add_child(buttons)
	var practice := _button(buttons,"BEGIN PRACTICE",func():_start_training("practice"))
	var assessment := _button(buttons,"BEGIN ASSESSMENT SAMPLE",func():_start_training("assessment"))
	practice.disabled = _target_choices.is_empty()
	assessment.disabled = _target_choices.is_empty()
	_label(body,"ASSESSED RUNS ARE SAMPLES. They describe this team's actual trial; they are not a win probability or a promise about future fights.",11).autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_append_recent_trials(body)
	_button(body,"CLOSE",func():modal.hide())

func _start_training(mode: String) -> void:
	var target := training_target_id
	if is_instance_valid(training_target_picker) and training_target_picker.selected >= 0 and training_target_picker.selected < _target_choices.size():
		target = str(_target_choices[training_target_picker.selected].id)
	var team := training_team.duplicate(true)
	if is_instance_valid(training_team_picker) and training_team_picker.selected >= 0 and training_team_picker.selected < _team_choices.size():
		team = _team_choices[training_team_picker.selected].members.duplicate(true)
	var result: Dictionary = adventure.start_training_session(target,mode,team)
	if not result.ok:
		training_notice = str(result.reason)
		open_training_grounds()
		return
	training_notice = ""
	if is_instance_valid(end_training_button):
		end_training_button.visible = true
	modal.hide()
	set_status("%s / %s / %s" % ["ASSESSMENT SAMPLE" if mode == "assessment" else "PRACTICE SESSION",str(adventure.training_target.get("name","")),adventure.training_duration_text()])

func refresh_training_session(elapsed_msec: int) -> void:
	_last_training_refresh += 1.0
	if _last_training_refresh < 20.0:
		return
	_last_training_refresh = 0.0
	var minutes := elapsed_msec / 60000
	var seconds := int(elapsed_msec / 1000) % 60
	set_status("%s / %s / %02d:%02d / Press Esc and choose END PRACTICE SESSION to stop." % ["ASSESSMENT SAMPLE" if adventure.training_mode == "assessment" else "PRACTICE SESSION",str(adventure.training_target.get("name","")),minutes,seconds])

func open_training_session() -> void:
	if not adventure.training_session_active:
		return
	var body := _service_title("%s / %s" % ["ASSESSMENT SAMPLE" if adventure.training_mode == "assessment" else "PRACTICE SESSION",str(adventure.training_target.get("name",""))])
	_label(body,"Time %s\nDamage dealt / explorer: %.1f · party: %.1f\nDamage received / explorer: %.1f · party: %.1f\nHealing %.1f · downs %d · abilities %d" % [adventure.training_duration_text(),float(adventure.training_metrics.player_damage),float(adventure.training_metrics.companion_damage),float(adventure.training_metrics.player_taken),float(adventure.training_metrics.companion_taken),float(adventure.training_metrics.healing),int(adventure.training_metrics.downs),int(adventure.training_metrics.abilities)],13).autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_label(body,"This live session is a disposable copy. Close this panel to keep fighting; use END PRACTICE SESSION in the pause menu to stop.",12,PrimalPalette.AMBER_PALE).autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_button(body,"CLOSE / CONTINUE FIGHT",func():modal.hide())

func show_training_report(report: Dictionary, target: Dictionary, mode: String) -> void:
	if is_instance_valid(end_training_button):
		end_training_button.visible = false
	var body := _service_title("%s / SAMPLED RESULT" % ("ASSESSMENT" if mode == "assessment" else "PRACTICE"))
	_label(body,"%s / %s / %s / %.1f seconds" % [str(report.target_kind),str(report.target),str(report.result),float(report.elapsed_seconds)],14,PrimalPalette.AMBER_PALE)
	_label(body,"Damage dealt / explorer %.1f · companions %.1f\nDamage received / explorer %.1f · companions %.1f\nHealing %.1f · companions downed %d · abilities used %d\nAmmo that would be spent %d · Aether that would be spent %.1f" % [float(report.explorer_damage_dealt),float(report.companion_damage_dealt),float(report.explorer_damage_received),float(report.companion_damage_received),float(report.healing),int(report.downs),int(report.abilities_used),int(report.ammunition_used),float(report.aether_used)],13).autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_label(body,"The result describes this sandbox trial only. It is not a guaranteed win chance. Your real campaign, party health, equipment, resources and save were restored.",12).autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	if mode == "assessment":
		_button(body,"RUN ANOTHER ASSESSMENT SAMPLE",func():_restart_training(str(target.get("id","")),"assessment"))
	else:
		_button(body,"REPEAT PRACTICE",func():_restart_training(str(target.get("id","")),"practice"))
	_button(body,"BACK TO TRAINING GROUNDS",func():open_training_grounds())
	_append_recent_trials(body)
	_button(body,"CLOSE",func():modal.hide())

func _restart_training(target_id: String, mode: String) -> void:
	var result: Dictionary = adventure.start_training_session(target_id,mode,adventure.fstate.active_party.duplicate(true))
	if result.ok:
		if is_instance_valid(end_training_button):
			end_training_button.visible = true
		modal.hide()
	else:
		training_notice = str(result.reason)
		open_training_grounds()

func _append_recent_trials(body: VBoxContainer) -> void:
	if adventure.training_reports.is_empty():
		return
	_label(body,"RECENT SESSION-ONLY TRIALS / NO WIN PROBABILITY",12,PrimalPalette.AMBER)
	for report in adventure.training_reports.slice(0,5):
		_label(body,"%s / %s / %s / %.1fs / explorer %.0f + party %.0f damage" % [str(report.mode).capitalize(),str(report.target),str(report.result),float(report.elapsed_seconds),float(report.explorer_damage_dealt),float(report.companion_damage_dealt)],11).autowrap_mode = TextServer.AUTOWRAP_WORD_SMART

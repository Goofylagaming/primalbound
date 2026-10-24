extends Node

func _ready() -> void:
	var world: TrainingWorld = load("res://scenes/training.tscn").instantiate()
	add_child(world)
	await get_tree().create_timer(2.0).timeout
	var ok := world.ready_for_play and is_instance_valid(world.training_point) and world.tier == 1 and world.region == 0
	if ok:
		world.player.global_position = world.training_point.global_position
		world.open_training_grounds()
		ok = world.hud.modal.visible and not world.training_session_active
		var labels: Array[Node] = world.hud.modal.find_children("*","Label",true,false)
		var title_found := false
		for node in labels:
			if (node as Label).text.contains("MOSSWATCH / TRAINING GROUNDS"):
				title_found = true
		ok = ok and title_found
		var gear_guide_button_found := false
		for node in world.hud.pause_panel.find_children("*","Button",true,false):
			if (node as Button).text == "QUICK GEAR GUIDE":
				gear_guide_button_found = node.get_parent() == world.hud.pause_menu
		var audio_settings_button_found := false
		for node in world.hud.pause_panel.find_children("*","Button",true,false):
			if (node as Button).text == "MUSIC & SOUND SETTINGS":
				audio_settings_button_found = node.get_parent() == world.hud.pause_menu
		world.hud.open_growth_guide()
		var gear_tip_found := false
		for node in world.hud.modal.find_children("*","Label",true,false):
			if (node as Label).text.contains("BETTER GEAR / QUICK GUIDE"):
				gear_tip_found = true
		ok = ok and gear_guide_button_found and gear_tip_found
		world.hud.open_growth_focus()
		var growth_station_replaced_guide := true
		var growth_focus_found := false
		for node in world.hud.modal.find_children("*","Label",true,false):
			if (node as Label).text.contains("BETTER GEAR / QUICK GUIDE"):
				growth_station_replaced_guide = false
			if (node as Label).text.contains("Shared stockpile:"):
				growth_focus_found = true
		ok = ok and growth_station_replaced_guide and growth_focus_found and audio_settings_button_found
		world.hud.open_growth_guide()
		var escape := InputEventKey.new();escape.keycode = KEY_ESCAPE;escape.pressed = true
		world.hud._unhandled_input(escape)
		var escape_opens_pause := get_tree().paused and world.hud.pause_panel.visible and not world.hud.modal.visible
		world.hud._unhandled_input(escape)
		var escape_resumes := not get_tree().paused and not world.hud.pause_panel.visible
		ok = ok and escape_opens_pause and escape_resumes
		world.player.global_position = world.armoury_point.global_position
		world.hud.open_companion_party()
		var tier_picker_found := false
		for node in world.hud.modal.find_children("*","OptionButton",true,false):
			if (node as OptionButton).name == "GearTierCategory":
				tier_picker_found = (node as OptionButton).item_count == 10
				break
		ok = ok and tier_picker_found
		world.hud.modal.hide()
		var state := world.fstate as GrowthState
		var owned := state.owned_creature_ids()
		if not owned.is_empty():
			state.frontier = 1
			state.active_party = [str(owned[0])]
			state.set_companion_summoned(true)
			world.apply_party_runtime()
			world.player.global_position = world.training_point.global_position
			var started: Dictionary = world.start_training_session("stage:1","practice",state.active_party.duplicate(true))
			ok = ok and bool(started.get("ok",false))
			if bool(started.get("ok",false)):
				var trial_escape := InputEventKey.new();trial_escape.keycode = KEY_ESCAPE;trial_escape.pressed = true
				world.hud._unhandled_input(trial_escape)
				var menu_opened := get_tree().paused and world.hud.pause_panel.visible and not world.hud.modal.visible
				world.hud._unhandled_input(trial_escape)
				var menu_closed := not get_tree().paused and not world.hud.pause_panel.visible
				world.finish_training_session()
				ok = ok and menu_opened and menu_closed
		else:
			ok = false
	print("[Primalbound World] M27 UI PASS: physical Training Grounds open the reached-target practice and assessment board" if ok else "FAIL: M27 physical Training Grounds UI")
	get_tree().quit(0 if ok else 1)

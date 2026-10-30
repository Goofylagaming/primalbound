extends Node
## Invoke the production Save and Quit callback, including live audio when rendered.
func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	call_deferred("run")

func run() -> void:
	# Isolate writes without changing the catalog shared by inherited suites.
	M36Profiles.profiles = [M36Profiles._record("m367-exit", "Exit regression")]
	M36Profiles.active_profile_id = "m367-exit"
	M36Profiles.legacy_path = "user://m367_exit_missing_legacy.json"
	var world := load("res://scenes/m36_world.tscn").instantiate() as M36World
	add_child(world)
	for index in 900:
		await get_tree().physics_frame
		if world.ready_for_play: break
	if not world.ready_for_play:
		push_error("FAIL: exit fixture startup")
		get_tree().quit(1)
		return
	await get_tree().create_timer(5.0).timeout
	var hud := world.hud as M36HUD
	hud.toggle_pause()
	await get_tree().process_frame
	var buttons := hud.pause_menu.find_children("*", "Button", true, false).filter(func(button: Button): return button.text == "Save and quit")
	if buttons.size() != 1 or not get_tree().paused:
		push_error("FAIL: production Save and Quit action is not available while paused")
		get_tree().quit(1)
		return
	# A failed save must leave the session and normal UI feedback available.
	var store := world.m36_save()
	var original := store.read_envelope(M36Profiles.profile_path(), M36Profiles.active_profile_id)
	world.save_blocked = true
	(buttons[0] as Button).pressed.emit()
	world.save_blocked = false
	if M24Music.shutting_down or world.audio.shutting_down or store.read_envelope(M36Profiles.profile_path(), M36Profiles.active_profile_id) != original:
		push_error("FAIL: rejected Save and Quit changed the profile or shut down audio")
		get_tree().quit(1)
		return
	var before := world.audio.played_count
	(buttons[0] as Button).pressed.connect(func():
		var envelope := world.m36_save().read_envelope(M36Profiles.profile_path(), M36Profiles.active_profile_id)
		if not M36Save.valid_envelope(envelope, M36Profiles.active_profile_id):
			push_error("FAIL: Save and Quit did not persist a valid profile")
			get_tree().quit(1)
		elif not world.audio.shutting_down or world.audio.played_count != before:
			push_error("FAIL: Save and Quit started feedback audio after shutdown")
			get_tree().quit(1)
		else:
			for child in world.audio.get_children():
				if child is AudioStreamPlayer and (child.playing or child.stream != null):
					push_error("FAIL: feedback stream remained active during shutdown")
					get_tree().quit(1)
					return
			print("[Primalbound World] M36.7 EXIT PASS: failed-save preservation, persisted profile and stopped feedback")
	)
	if OS.get_cmdline_user_args().has("--diagnostic-unpause"): get_tree().paused = false
	print("M367 EXIT CALLBACK paused=%s path=%s" % [get_tree().paused, ProjectSettings.globalize_path(M36Profiles.profile_path())])
	if OS.get_cmdline_user_args().has("--diagnostic-input"):
		(buttons[0] as Button).pressed.connect(func(): print("M367 EXIT REQUESTED VIA INPUT"))
		var center := (buttons[0] as Button).get_global_rect().get_center()
		for pressed in [true, false]:
			var event := InputEventMouseButton.new()
			event.button_index = MOUSE_BUTTON_LEFT
			event.position = center
			event.pressed = pressed
			Input.parse_input_event(event)
			await get_tree().process_frame
	else:
		(buttons[0] as Button).pressed.emit()
		print("M367 EXIT REQUESTED")

extends Node
## Rendered source/package audit, always launched with a disposable profile.
func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	call_deferred("run")

func frames(count: int) -> void:
	for index in count: await get_tree().process_frame

func capture(name: String) -> void:
	await frames(5)
	await RenderingServer.frame_post_draw
	var folder := "user://m367_visual"
	DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path(folder))
	var path := folder.path_join(name + ".png")
	var error := get_viewport().get_texture().get_image().save_png(path)
	print("M367 CAPTURE %s %s" % [error, ProjectSettings.globalize_path(path)])

func run() -> void:
	var world := load("res://scenes/m36_world.tscn").instantiate() as M36World
	world.testing = true
	add_child(world)
	for index in 900:
		await get_tree().physics_frame
		if world.ready_for_play: break
	if not world.ready_for_play:
		push_error("FAIL: Visual audit World startup")
		get_tree().quit(1)
		return
	M24Music.stop_for_exit()
	await frames(12)
	world.set_process(false)
	world.set_physics_process(false)
	var camera := world.camera_controller.get_camera() as Camera3D
	var original_camera := camera.global_transform
	world.camera_controller.set_process(false)
	world.camera_controller.set_physics_process(false)
	for stage in [30, 130]:
		world._spawn_stage(stage, world.zone_serial)
		var enemy: FrontierEnemy = world.enemies[0]
		enemy.set_physics_process(false)
		camera.global_position = enemy.global_position + Vector3(-7, 5, -8)
		camera.look_at(enemy.global_position + Vector3(0, 1, 0))
		await capture("guardian-" + str(stage))
	for enemy in world.enemies: enemy.queue_free()
	world.enemies.clear()
	var original_projection := camera.projection
	var original_size := camera.size
	camera.projection = Camera3D.PROJECTION_ORTHOGONAL
	camera.size = 85
	var town_center := Vector3(-62, 0, 46)
	camera.global_position = town_center + Vector3(18, 80, 24)
	camera.look_at(town_center)
	await capture("mosswatch-wide")
	camera.projection = original_projection
	camera.size = original_size
	camera.global_transform = original_camera
	world.hud.set_status("Mosswatch / disposable visual-audit profile")
	await capture("mosswatch")
	var hud := world.hud as M36HUD
	hud.toggle_pause()
	await capture("pause")
	for title in ["MUSIC & SOUND SETTINGS", "MUTANT SET COLLECTION", "QUICK GEAR GUIDE"]:
		var matches := hud.pause_menu.find_children("*", "Button", true, false).filter(func(button: Button): return button.text == title)
		if matches.size() != 1:
			push_error("FAIL: Pause action missing: " + title)
			continue
		if not hud.pause_panel.visible: hud.toggle_pause()
		(matches[0] as Button).pressed.emit()
		await frames(3)
		print("M367 MENU %s pause=%s modal=%s" % [title, hud.pause_panel.visible, hud.modal.visible])
		await capture(title.to_lower().replace(" ", "-").replace("&", "and"))
		# Use the game's real Escape dispatch for the close path.
		var event := InputEventKey.new()
		event.keycode = KEY_ESCAPE
		event.pressed = true
		Input.parse_input_event(event)
		await frames(2)
		event = InputEventKey.new()
		event.keycode = KEY_ESCAPE
		event.pressed = false
		Input.parse_input_event(event)
		await frames(2)
		print("M367 ESC pause=%s modal=%s" % [hud.pause_panel.visible, hud.modal.visible])
	get_tree().paused = false
	M24Music.stop_for_exit()
	world.queue_free()
	await frames(3)
	print("[Primalbound World] M36.7 VISUAL CAPTURES COMPLETE")
	get_tree().quit()

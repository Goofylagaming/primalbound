extends Node
## Mosswatch waystone title must stay a readable in-world sign, not a HUD banner.
var checks := 0
var failures: Array[String] = []

func check(ok: bool, message: String) -> void:
	checks += 1
	if not ok:
		failures.append(message)
		push_error("FAIL: " + message)

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	call_deferred("run")

func frames(count: int) -> void:
	for _index in count:
		await get_tree().process_frame

func run() -> void:
	var world := load("res://scenes/m36_world.tscn").instantiate() as M36World
	world.testing = true
	add_child(world)
	for _index in 900:
		await get_tree().physics_frame
		if world.ready_for_play:
			break
	check(world.ready_for_play, "Mosswatch scene becomes ready")
	if not world.ready_for_play:
		_finish(world)
		return
	var music := get_node_or_null("/root/M24Music")
	if music != null and music.has_method("stop_for_exit"):
		music.call("stop_for_exit")
	await frames(8)
	var viewport_size := get_viewport().get_visible_rect().size
	check(viewport_size == Vector2(1280, 720), "Mosswatch visual check renders at 1280x720, saw %s" % viewport_size)
	var sign := _atlas_sign(world)
	check(sign != null, "Waystone / World Atlas label exists in Mosswatch")
	if sign == null:
		_finish(world)
		return
	check(sign.text == "Waystone / World Atlas", "waystone sign keeps its in-world title")
	check(sign.billboard == BaseMaterial3D.BILLBOARD_ENABLED, "waystone title still faces the camera")
	check(not sign.no_depth_test, "waystone title keeps depth testing")
	check(sign.fixed_size, "waystone title uses a capped screen size so close angles cannot stretch it")
	var bounds: AABB = sign.get_aabb()
	check(bounds.size.length() < 0.85, "waystone title mesh is a caption, not a multi-metre banner: %s" % bounds.size)
	var camera := world.camera_controller.get_camera() as Camera3D
	var screen_h := sign.font_size * sign.pixel_size / (2.0 * tan(deg_to_rad(camera.fov * 0.5))) * viewport_size.y
	check(screen_h > 14.0 and screen_h < 36.0, "waystone title stays a readable caption at 1280x720 (%.1f px tall)" % screen_h)
	check(is_instance_valid(world.hud) and is_instance_valid(world.hud.atlas_panel) and not world.hud.atlas_panel.visible, "closed atlas panel stays hidden during play")
	await _capture(sign, "default")
	world.camera_controller.set_process(false)
	world.camera_controller.set_physics_process(false)
	# Overhead angle that previously stretched the world-sized billboard across the HUD.
	camera.global_position = sign.global_position + Vector3(-1.2, 2.4, 1.6)
	camera.look_at(sign.global_position + Vector3(0, -0.4, -3.0))
	await frames(3)
	await _capture(sign, "overhead")
	_finish(world)

func _atlas_sign(world: Node) -> Label3D:
	for node in world.find_children("*", "Label3D", true, false):
		var label := node as Label3D
		if label.text == "Waystone / World Atlas":
			return label
	return null

func _capture(sign: Label3D, name: String) -> void:
	if DisplayServer.get_name() == "headless":
		print("ATLAS SIGN CAPTURE skipped headless %s" % name)
		return
	await frames(2)
	await RenderingServer.frame_post_draw
	var image := get_viewport().get_texture().get_image()
	var folder := "user://m367_atlas_sign"
	DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path(folder))
	var path := folder.path_join(name + ".png")
	var error := image.save_png(path)
	print("ATLAS SIGN CAPTURE %s %s %s text=%s" % [error, image.get_size(), ProjectSettings.globalize_path(path), sign.text])
	if image.get_width() < 16 or image.get_height() < 16:
		return
	var hud_top := image.get_height() - 120
	var gold := 0
	var min_x := image.get_width()
	var max_x := -1
	for y in range(hud_top, image.get_height(), 2):
		for x in range(0, image.get_width(), 2):
			if not _gold_pixel(image.get_pixel(x, y)):
				continue
			gold += 1
			min_x = mini(min_x, x)
			max_x = maxi(max_x, x)
	var span := 0 if max_x < min_x else max_x - min_x
	print("ATLAS SIGN HUD GOLD %s count=%s span=%s" % [name, gold, span])
	if gold == 0:
		check(true, "%s HUD band has no oversized waystone title pixels" % name)
		return
	check(gold < 900 and span < 520, "%s HUD band is clear of an oversized waystone title (gold samples %d, span %d)" % [name, gold, span])

func _gold_pixel(color: Color) -> bool:
	return color.r > 0.72 and color.g > 0.48 and color.g < 0.92 and color.b < 0.55 and color.r > color.b + 0.28

func _finish(world: Node) -> void:
	if is_instance_valid(world):
		world.queue_free()
	await frames(3)
	print("[Primalbound World] M36.7 ATLAS SIGN %s: %d checks / Mosswatch waystone title stays off the HUD" % ["PASS" if failures.is_empty() else "FAIL", checks])
	get_tree().quit(0 if failures.is_empty() else 1)

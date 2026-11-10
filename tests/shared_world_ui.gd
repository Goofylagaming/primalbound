extends Node
## SC04 acceptance: actual input events, bounded panels and measured logical viewports.
var checks: int = 0
var failures: Array[String] = []

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	call_deferred("run")

func check(ok: bool, message: String) -> void:
	checks += 1
	if not ok:
		failures.append(message)
		push_error("FAIL: SC02_UI " + message)

func frames(count: int = 3) -> void:
	for _frame in range(count):
		await get_tree().process_frame

func key(code: Key) -> void:
	for pressed in [true, false]:
		var event := InputEventKey.new()
		event.keycode = code
		event.pressed = pressed
		Input.parse_input_event(event)
		await frames(2)

func button_named(root: Node, text: String) -> Button:
	for node in root.find_children("*", "Button", true, false):
		if str(node.text).to_upper() == text.to_upper() and node.is_visible_in_tree() and not node.is_queued_for_deletion():
			return node as Button
	return null

func within_clipping(control: Control) -> bool:
	var rect: Rect2 = control.get_global_rect()
	var parent: Node = control.get_parent()
	while parent != null:
		if parent is Control and parent.clip_contents:
			if not (parent as Control).get_global_rect().grow(2.0).encloses(rect):
				return false
		parent = parent.get_parent()
	return get_viewport().get_visible_rect().grow(2.0).encloses(rect)

func activate(button: Button, title: String) -> void:
	check(is_instance_valid(button) and not button.disabled, title + " is available")
	if not is_instance_valid(button) or button.disabled:
		return
	button.grab_focus()
	await frames()
	if not within_clipping(button):
		var chain: Array = []
		var ancestor: Node = button
		while ancestor != null:
			if ancestor is Control:
				chain.append({"name": str(ancestor.name), "rect": str(ancestor.get_global_rect()), "clips": ancestor.clip_contents})
			ancestor = ancestor.get_parent()
		print("SC02_UI_CLIP " + JSON.stringify({"control": title, "chain": chain, "viewport": str(get_viewport().get_visible_rect())}))
	check(within_clipping(button), title + " scrolls into view when keyboard-focused")
	await key(KEY_ENTER)

func progress(state: GrowthState) -> Dictionary:
	return {"wallet": state.creature_wallet.duplicate(true), "creatures": state.creatures.duplicate(true),
		"xp": state.growth_training_xp.duplicate(true), "party": state.active_party.duplicate(true),
		"codex": state.snapshot().get("codex", {}).duplicate(true), "frontier": state.frontier}

func capture(name: String, expected: Vector2i) -> void:
	if not OS.get_cmdline_user_args().has("--sc-capture"):
		return
	check(DisplayServer.get_name() != "headless", "capture requires a real graphical renderer")
	if DisplayServer.get_name() == "headless":
		return
	await RenderingServer.frame_post_draw
	var image: Image = get_viewport().get_texture().get_image()
	check(image.get_size() == expected, name + " PNG has the measured logical viewport dimensions")
	DirAccess.make_dir_recursive_absolute("res://reports/shared-world/ui")
	check(image.save_png("res://reports/shared-world/ui/%dx%d-%s.png" % [expected.x, expected.y, name]) == OK, name + " native PNG is retained")

func run() -> void:
	var world := load("res://scenes/m36_world.tscn").instantiate() as M36World
	add_child(world)
	for _frame in range(900):
		await get_tree().physics_frame
		if world.ready_for_play:
			break
	check(world.ready_for_play, "actual M36 World is ready")
	if not world.ready_for_play:
		await finish(world)
		return
	var hud := world.hud as M36HUD
	var state := world.fstate as GrowthState
	world.player.set_physics_process(false)
	world.player.global_position = world.growth_focus.global_position + Vector3(0, 0.3, 0)
	await frames(6)
	var before: Dictionary = progress(state)
	for dimensions in [Vector2i(1280, 720), Vector2i(960, 600)]:
		var window: Window = get_window()
		window.content_scale_mode = Window.CONTENT_SCALE_MODE_DISABLED
		window.content_scale_size = Vector2i.ZERO
		window.content_scale_factor = 1.0
		if DisplayServer.get_name() != "headless":
			window.mode = Window.MODE_WINDOWED
		window.size = dimensions
		await frames(6)
		check(Vector2i(get_viewport().get_visible_rect().size) == dimensions, "measured logical viewport is %dx%d, not a scaled 1280x720 capture" % [dimensions.x, dimensions.y])
		if not get_tree().paused:
			await key(KEY_ESCAPE)
		check(get_tree().paused and hud.pause_panel.visible, "Escape opens pause before menu navigation")
		hud.open_field_guide()
		await frames()
		await activate(hud.modal.find_child("SharedCatalogueEntry", true, false) as Button, "Field Guide catalogue entry")
		check(hud.shared_screen == "catalogue" and hud.modal.visible, "Enter opens the in-game reference")
		check(get_viewport().get_visible_rect().grow(2.0).encloses(hud.modal.get_global_rect()), "catalogue panel remains inside the measured viewport")
		hud.shared_catalogue_search.grab_focus()
		await key(KEY_TAB)
		var focused: Control = get_viewport().gui_get_focus_owner()
		check(is_instance_valid(focused) and hud.modal.is_ancestor_of(focused), "Tab moves to another reference control, not the game behind it")
		hud.shared_catalogue_search.text = "galli"
		hud.shared_catalogue_search.text_changed.emit("galli")
		await frames()
		await capture("catalogue", dimensions)
		await activate(button_named(hud.modal, "BACK TO FIELD GUIDE"), "Catalogue Back")
		check(hud.modal.find_child("SharedCatalogueEntry", true, false) != null, "Back returns to the existing Field Guide")
		await activate(hud.modal.find_child("CompanionPlannerEntry", true, false) as Button, "Field Guide planner entry")
		check(hud.shared_screen == "planner", "Enter opens the companion planner")
		check(get_viewport().get_visible_rect().grow(2.0).encloses(hud.modal.get_global_rect()), "planner panel remains inside the measured viewport")
		await capture("planner", dimensions)
		await key(KEY_ESCAPE)
		check(not hud.modal.visible and hud.pause_panel.visible and get_tree().paused, "Escape leaves planner and returns to pause without resuming")
		hud.open_shared_catalogue()
		await frames()
		await key(KEY_ESCAPE)
		check(not hud.modal.visible and hud.pause_panel.visible and get_tree().paused, "Escape from the focused search field returns to pause")
		await activate(button_named(hud.pause_menu, "Resume"), "Resume")
		check(not get_tree().paused and not hud.modal.visible and not hud.pause_panel.visible, "Resume leaves no hidden pause or stranded modal")
		check(progress(state) == before, "reference, keyboard navigation and planning never alter World progress")
	# Review/cancel through the physical service; no simulated purchase or bypass.
	hud.open_training_planner()
	await frames()
	check(not get_tree().paused, "physical-service planner stays in the unpaused service flow")
	hud._review_milestone_order(state.owned_creature_ids()[0])
	await frames()
	await activate(button_named(hud.modal, "CANCEL / BACK TO PLAN"), "Cancel reviewed order")
	check(hud.shared_screen == "planner" and progress(state) == before, "Cancel returns to the plan without spending or resetting XP")
	await key(KEY_ESCAPE)
	check(not hud.modal.visible and not get_tree().paused, "Escape closes an unpaused service panel without pausing gameplay")
	await finish(world)

func finish(world: Node) -> void:
	get_tree().paused = false
	M24Music.stop_for_exit()
	world.queue_free()
	await frames()
	print("SC02_UI PASS: %d checks" % checks if failures.is_empty() else "FAIL: SC02_UI / %d failures" % failures.size())
	get_tree().quit(0 if failures.is_empty() else 1)

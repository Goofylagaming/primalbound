extends Node

var checks := 0
var failures: Array[String] = []

func check(ok: bool, message: String) -> void:
	checks += 1
	if not ok:
		failures.append(message)
		push_error("FAIL: " + message)

func frames(count: int) -> void:
	for _index in count:
		await get_tree().process_frame

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	call_deferred("run")

func run() -> void:
	var world := load("res://scenes/m36_world.tscn").instantiate() as M36World
	world.testing = true
	add_child(world)
	for _frame in 900:
		await get_tree().physics_frame
		if world.ready_for_play:
			break
	check(world.ready_for_play and world.hud is M36HUD, "M36.4 starts the existing world and pause menu")
	if not world.ready_for_play:
		get_tree().quit(1)
		return
	var hud := world.hud as M36HUD
	await frames(2)
	var viewport_rect := get_viewport().get_visible_rect()
	var panel_rect := hud.pause_panel.get_global_rect()
	check(panel_rect.position.x >= viewport_rect.position.x and panel_rect.end.x <= viewport_rect.end.x and panel_rect.position.y >= viewport_rect.position.y and panel_rect.end.y <= viewport_rect.end.y, "the centered pause panel stays inside the visible screen")
	var pause_viewport := hud.pause_scroll.get_parent() as Control if is_instance_valid(hud.pause_scroll) else null
	check(is_instance_valid(pause_viewport) and pause_viewport.get_parent() == hud.pause_panel and hud.pause_menu.get_parent() == hud.pause_scroll, "the full pause-menu button list is contained in a vertical scroll area")
	var final_action: Button
	for button in hud.pause_menu.find_children("*", "Button", true, false):
		if button.text == "ACCOUNT & SAVE RECOVERY":
			final_action = button
	hud.toggle_pause()
	await frames(2)
	if not is_instance_valid(hud.pause_scroll):
		world.queue_free()
		await frames(3)
		get_tree().quit(1)
		return
	var scroll_bar := hud.pause_scroll.get_v_scroll_bar()
	check(get_tree().paused and hud.pause_panel.visible and scroll_bar.max_value > 0.0, "long pause menus can scroll without growing past the screen")
	if scroll_bar.max_value > 0.0:
		hud.pause_scroll.scroll_vertical = int(scroll_bar.max_value)
		await frames(2)
	var visible_scroll := hud.pause_scroll.get_global_rect()
	var action_rect := final_action.get_global_rect() if is_instance_valid(final_action) else Rect2()
	check(is_instance_valid(final_action) and action_rect.position.y >= visible_scroll.position.y and action_rect.end.y <= visible_scroll.end.y, "the last pause option can be scrolled fully into view")
	if get_tree().paused:
		hud.toggle_pause()
	M24Music.stop_for_exit()
	world.queue_free()
	await frames(3)
	print("[Primalbound World] M36.4 UI %s: %d checks / bounded pause panel and reachable lower buttons" % ["PASS" if failures.is_empty() else "FAIL", checks])
	get_tree().quit(1 if not failures.is_empty() else 0)

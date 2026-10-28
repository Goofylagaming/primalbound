extends Node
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
	for index in count: await get_tree().process_frame

func escape() -> void:
	for pressed in [true, false]:
		var event := InputEventKey.new()
		event.keycode = KEY_ESCAPE
		event.pressed = pressed
		Input.parse_input_event(event)
		await frames(2)

func building_footprint(root: Node3D) -> Rect2:
	var bounds := AABB()
	var first := true
	for child in root.find_children("*", "MeshInstance3D", true, false):
		var visual := child as MeshInstance3D
		if visual.mesh == null: continue
		var box: AABB = visual.global_transform * visual.get_aabb()
		bounds = box if first else bounds.merge(box)
		first = false
	return Rect2(Vector2(bounds.position.x, bounds.position.z), Vector2(bounds.size.x, bounds.size.z))

func run() -> void:
	var world := load("res://scenes/m36_world.tscn").instantiate() as M36World
	world.testing = true
	add_child(world)
	for index in 900:
		await get_tree().physics_frame
		if world.ready_for_play: break
	check(world.ready_for_play, "Disposable World becomes ready")
	if world.ready_for_play:
		await frames(12)
		var focus := world.growth_focus.global_position
		var shape := BoxShape3D.new()
		shape.size = Vector3(5.2, 1.5, 5.2)
		var query := PhysicsShapeQueryParameters3D.new()
		query.shape = shape
		query.transform = Transform3D(Basis.IDENTITY, focus + Vector3(0, 1.2, 0))
		query.collision_mask = 1
		query.collide_with_areas = false
		var blockers := world.get_world_3d().direct_space_state.intersect_shape(query)
		check(blockers.is_empty(), "Full Growth Focus platform footprint clears world obstacles")
		var pad := Rect2(Vector2(-67.5, 28), Vector2(39, 32))
		check(pad.encloses(Rect2(Vector2(focus.x - 2.6, focus.z - 2.6), Vector2(5.2, 5.2))), "Growth platform fits completely on the central town pad")
		var nearest := WorldNavigation.nearest(world, focus)
		check(nearest.is_finite() and Vector2(nearest.x - focus.x, nearest.z - focus.z).length() <= 1.0, "Growth Focus remains on navigable town ground")
		# Existing M9/M36.6 player plots and their board keep this reserved parcel.
		var homestead := Rect2(-79, 63, 65, 25)
		var buildings: Array[Node3D] = [world.lodge_art, world.nursery_art, world.genetics_lab_art, world.training_art]
		for child in world.zone_root.get_children():
			if child is CompanionArmouryArt: buildings.append(child)
		for child in world.specialist_art.values(): buildings.append(child)
		check(buildings.size() == 7, "All seven relocated service buildings are checked against the player Homestead")
		for building in buildings:
			var footprint := building_footprint(building)
			check(footprint.has_area() and not footprint.intersects(homestead), "Service geometry clears existing player plots and village board: " + str(building.get_script().resource_path))
		var courtyards := get_tree().get_nodes_in_group("mosswatch_service_courtyard")
		check(courtyards.size() >= 2, "The service courtyards expose their actual rendered floor geometry")
		for courtyard in courtyards:
			var box: AABB = courtyard.global_transform * courtyard.get_aabb()
			check(not Rect2(Vector2(box.position.x, box.position.z), Vector2(box.size.x, box.size.z)).intersects(homestead), "Courtyard floors preserve the existing Homestead parcel")
		var services := 0
		for point in world.points:
			if point.kind not in ["mission_lodge", "nursery", "genetics_lab", "armoury", "growth_focus", "training_grounds", "specialist_facility"]: continue
			services += 1
			var pos: Vector3 = point.global_position
			check(Rect2(-84, -40, 50, 114).has_point(Vector2(pos.x, pos.z)) and Vector2(pos.x, pos.z).length() < 90, "Service stays in Mosswatch district away from boundary hills: " + point.display_name)
			var closest := WorldNavigation.nearest(world, pos)
			check(closest.is_finite() and Vector2(closest.x - pos.x, closest.z - pos.z).length() <= 1, "Service entrance is on navigable ground: " + point.display_name)
			var path := NavigationServer3D.map_get_path(world.get_world_3d().navigation_map, world.player.global_position, pos, true)
			check(path.size() >= 2 and Vector2(path[-1].x - pos.x, path[-1].z - pos.z).length() <= 1, "A walkable path connects town to the service: " + point.display_name)
			var clear_of_camps := true
			for camp in CampaignCatalog.CAMP_POINTS:
				clear_of_camps = clear_of_camps and pos.distance_to(camp) >= 20
			check(clear_of_camps, "Service remains away from campaign combat camps: " + point.display_name)
		check(services >= 12, "All six primary stations and six specialist upgrade entrances are checked")
		world.player.global_position = focus + Vector3(0, 0.3, 0)
		check(world.growth_focus_available(), "Physical Growth service is available at its platform")
		var wallet: Dictionary = world.fstate.creature_wallet.duplicate(true)
		var hud := world.hud as M36HUD
		check(hud.root_control.find_children("*", "Label", true, false).filter(func(label: Label): return label.text == "PRIMALBOUND / M36.7").size() == 1, "HUD version follows the M36.7 project metadata")
		await escape()
		check(get_tree().paused and hud.pause_panel.visible and not hud.modal.visible, "Escape opens the general pause menu from gameplay")
		for title in ["MUSIC & SOUND SETTINGS", "MUTANT SET COLLECTION", "QUICK GEAR GUIDE"]:
			var matches := hud.pause_menu.find_children("*", "Button", true, false).filter(func(button: Button): return button.text == title)
			check(matches.size() == 1, "Pause action remains reachable: " + title)
			if matches.size() != 1: continue
			(matches[0] as Button).pressed.emit()
			await frames(2)
			check(hud.modal.visible and not hud.pause_panel.visible and get_tree().paused, "Submenu replaces the pause panel without resuming the game")
			var closes := hud.modal.find_children("*", "Button", true, false).filter(func(button: Button): return button.text.to_lower() == "close" and button.is_visible_in_tree())
			check(closes.size() == 1, "Submenu has exactly one visible Close action: " + title)
			if not closes.is_empty(): (closes[0] as Button).pressed.emit()
			await frames(2)
			check(not hud.modal.visible and hud.pause_panel.visible and get_tree().paused, "Close returns to the existing pause menu")
			(matches[0] as Button).pressed.emit()
			await frames(2)
			await escape()
			check(not hud.modal.visible and hud.pause_panel.visible and get_tree().paused, "Escape returns from the submenu to pause")
		check(world.fstate.creature_wallet == wallet, "Viewing settings and guides spends no creature resources")
		var resume := hud.pause_menu.find_children("*", "Button", true, false).filter(func(button: Button): return button.text == "Resume")
		if get_tree().paused and resume.size() == 1: (resume[0] as Button).pressed.emit()
		await frames(2)
		check(not get_tree().paused and not hud.pause_panel.visible and not hud.modal.visible, "Resume leaves no hidden paused state or stranded modal")
	M24Music.stop_for_exit()
	world.queue_free()
	await frames(3)
	print("[Primalbound World] M36.7 UI %s: %d checks / accessible Growth Focus and single-close pause screens" % ["PASS" if failures.is_empty() else "FAIL", checks])
	get_tree().quit(1 if not failures.is_empty() else 0)

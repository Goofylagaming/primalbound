extends Node

func _ready() -> void:
	call_deferred("run")

func frames(n: int) -> void:
	for _i in range(n): await get_tree().physics_frame

func capture(title: String) -> void:
	await RenderingServer.frame_post_draw
	var path := OS.get_environment("PRIMALBOUND_CAPTURE_DIR")
	if path.is_empty(): path = "user://"
	get_viewport().get_texture().get_image().save_png(path.path_join("PrimalboundWorld-M12-" + title + ".png"))

func fund_local(s: FrontierHomesteadState, amount: int = 2000) -> void:
	s.village_stock = {"Mosswood":amount, "Mosswood Fibre":amount, "Flint":amount, "Ash Ore":amount, "River Reed":amount}
	var record: Dictionary = s.homesteads[str(s.active_map_id())]
	record.stock = s.village_stock

func develop(s: FrontierHomesteadState, workers: int = 6) -> void:
	fund_local(s)
	for entry in [[0,"home"],[1,"lumber"],[2,"garden"],[3,"quarry"],[4,"cottage"],[5,"store"]]:
		s.build(int(entry[0]), str(entry[1]))
	for plot in range(6):
		s.upgrade_building(plot)
		s.upgrade_building(plot)
	for i in range(mini(workers, SettlementCatalog.PEOPLE.size())):
		var id: String = SettlementCatalog.PEOPLE[i]
		s.recruit(id)
		s.assign_job(id, ["logging","foraging","quarrying"][i % 3])

func run() -> void:
	get_tree().root.size = Vector2i(1280,720)
	var world: Node = load("res://scenes/frontier_home.tscn").instantiate()
	add_child(world)
	for _i in range(1200):
		await frames(1)
		if world.ready_for_play: break
	if not world.ready_for_play:
		get_tree().quit(1)
		return
	var s := world.fstate as FrontierHomesteadState
	s.coins = 100000
	develop(s, 9)
	await world._switch_zone(0, false, false)
	world.player.global_position = WorldNavigation.nearest(world.player, HomesteadCatalog.BOARD + Vector3(0,0,-9)) + Vector3(0,.1,0)
	world.companion.global_position = world.player.global_position + Vector3(2,0,1)
	world.camera_controller.setup(world.player)
	world.camera_controller._yaw = deg_to_rad(-18)
	world.camera_controller._pitch = deg_to_rad(-58)
	world.camera_controller.set_zoom(38)
	world.hud.set_status("Mosswatch homestead / local plots, housing and workers / B Homestead / network spans all maps")
	await frames(30)
	await capture("Mosswatch-Homestead")

	# Develop a completely separate later-map homestead to demonstrate isolation.
	world.tier = 4
	await world._switch_zone(7, false, false)
	await frames(12)
	fund_local(s)
	develop(s, 12)
	world.player.global_position = WorldNavigation.nearest(world.player, HomesteadCatalog.BOARD + Vector3(0,0,-9)) + Vector3(0,.1,0)
	world.companion.global_position = world.player.global_position + Vector3(2,0,1)
	world.camera_controller.setup(world.player)
	world.camera_controller._yaw = deg_to_rad(22)
	world.camera_controller._pitch = deg_to_rad(-56)
	world.camera_controller.set_zoom(38)
	world.hud.set_status("Tier 4 local homestead / independent house + stock + residents / workers produce 2x base output")
	await frames(30)
	await capture("Tier4-Homestead")

	world.hud.village_page = "network"
	world.hud.open_village()
	await frames(12)
	await capture("Homestead-Network")
	world.free()
	print("[Primalbound World] FRONTIER HOME CAPTURE PASS: actual M12 per-map homestead captures")
	get_tree().quit()

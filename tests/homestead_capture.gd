extends Node
func _ready() -> void: call_deferred("run")
func frames(n: int) -> void:
	for _i in range(n): await get_tree().physics_frame
func capture(name_text: String) -> void:
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png("/mnt/data/PrimalboundWorld-M10-"+name_text+".png")
func run() -> void:
	get_tree().root.size=Vector2i(1280,720)
	var world: Node=load("res://scenes/homestead.tscn").instantiate();add_child(world)
	for _i in range(900):
		await frames(1)
		if world.ready_for_play: break
	if not world.ready_for_play: get_tree().quit(1);return
	var s:=world.fstate as HomesteadState
	s.coins=1000;s.bank={"Mosswood":1000,"Flint":400,"Mosswood Fibre":400}
	for pair in [[0,"home"],[1,"lumber"],[2,"garden"],[5,"quarry"],[6,"cottage"],[7,"store"],[8,"cottage"]]: s.build(pair[0],pair[1])
	for i in range(6): s.recruit(HomesteadCatalog.PEOPLE[i]);s.assign_job(HomesteadCatalog.PEOPLE[i],["logging","foraging","quarrying"][i/2])
	await world._switch_zone(0,false,false)
	world.player.global_position=WorldNavigation.nearest(world.player,Vector3(-50,0,76))+Vector3(0,0.1,0)
	world.companion.global_position=world.player.global_position+Vector3(2,0,0)
	world.camera_controller.setup(world.player);world.camera_controller._yaw=deg_to_rad(-15);world.camera_controller._pitch=deg_to_rad(-58);world.camera_controller.set_zoom(38)
	world.hud.set_status("Your home, recruited residents and gathering sites / [B] village management / [L] enemy loot")
	await frames(30);await capture("Village")
	world.player.global_position=HomesteadCatalog.BOARD+Vector3(0,0,-2);world.camera_controller.setup(world.player)
	world.hud.village_page="people";world.hud.open_village();await frames(15);await capture("Residents")
	world.hud.modal.hide();s.frontier=51
	for i in range(8): s.award_random_loot(1,i,true,false)
	world.hud.open_loot();await frames(15);await capture("Loot")
	world.free();print("[Primalbound World] HOMESTEAD CAPTURE PASS: actual engine village, resident and loot panels")
	get_tree().quit()

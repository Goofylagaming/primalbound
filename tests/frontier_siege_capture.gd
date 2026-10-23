extends Node
func frames(n:int)->void:
	for _i in range(n):await get_tree().physics_frame
func capture(name:String)->void:
	await RenderingServer.frame_post_draw
	var image:=get_viewport().get_texture().get_image();image.save_png("res://reports/M14-%s.png"%name)
func run()->void:
	get_tree().root.size=Vector2i(1280,720);var world=load("res://scenes/frontier_siege.tscn").instantiate();add_child(world)
	for _i in range(1200):await frames(1);if world.ready_for_play:break
	var s:=world.fstate as FrontierSiegeState;s.coins=100000;s.bank={"Mosswood":1000,"Mosswood Fibre":500,"Flint":500,"Ash Ore":100};s.frontier=200
	s.build(0,"home");s.build(1,"store");s.recruit("Rowan");s.buy_storage_upgrade();s.buy_storage_upgrade();s.meta().defense=2;s.assign_guard("Rowan",true)
	await world._switch_zone(0,false,false);world.player.global_position=WorldNavigation.nearest(world.player,HomesteadCatalog.BOARD+Vector3(0,0,-8))+Vector3(0,.1,0);world.camera_controller.setup(world.player);world.camera_controller._pitch=deg_to_rad(-55);world.camera_controller.set_zoom(36);await frames(20);await capture("Supply-Yard")
	world.raid_start(true);await frames(20);await capture("Raid")
	print("[Primalbound World] FRONTIER SIEGE CAPTURE PASS: actual M14 supply yard and raid captures");get_tree().quit()
func _ready()->void:process_mode=Node.PROCESS_MODE_ALWAYS;call_deferred("run")

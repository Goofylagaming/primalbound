extends Node
func _ready()->void:call_deferred("run")
func frames(n:int)->void:
	for _i in range(n):await get_tree().physics_frame
func capture(title:String)->void:
	await RenderingServer.frame_post_draw
	var path:=OS.get_environment("PRIMALBOUND_CAPTURE_DIR");if path.is_empty():path="user://"
	get_viewport().get_texture().get_image().save_png(path.path_join("PrimalboundWorld-M13-"+title+".png"))
func fund(s:FrontierTradeState)->void:
	s.village_stock.clear()
	for item in ["Mosswood","Mosswood Fibre","Flint","Ash Ore","River Reed"]:s.village_stock[item]=120
func develop(s:FrontierTradeState,residents:int=4)->void:
	fund(s)
	for e in [[0,"home"],[1,"store"],[2,"lumber"],[3,"garden"],[4,"quarry"]]:s.build(int(e[0]),str(e[1]))
	for i in range(mini(residents,SettlementCatalog.PEOPLE.size())):s.recruit(SettlementCatalog.PEOPLE[i])
func run()->void:
	get_tree().root.size=Vector2i(1280,720);var world:Node=load("res://scenes/frontier_trade.tscn").instantiate();add_child(world)
	for _i in range(1200):await frames(1);if world.ready_for_play:break
	if not world.ready_for_play:get_tree().quit(1);return
	var s:=world.fstate as FrontierTradeState;s.coins=100000;develop(s,5);s.assign_specialist("Rowan","carpenter");s.tick_village(60);s.upgrade_defense()
	await world._switch_zone(0,false,false);world.player.global_position=WorldNavigation.nearest(world.player,HomesteadCatalog.BOARD+Vector3(0,0,-9))+Vector3(0,.1,0);world.camera_controller.setup(world.player);world.camera_controller._yaw=deg_to_rad(-18);world.camera_controller._pitch=deg_to_rad(-58);world.camera_controller.set_zoom(38);await frames(25);await capture("Greenward-Exchange")
	world.tier=4;await world._switch_zone(1,false,false);await frames(10);develop(s,5);s.assign_specialist("Rowan","smith");s.tick_village(60);s.upgrade_defense();await world._switch_zone(1,false,false);world.player.global_position=WorldNavigation.nearest(world.player,HomesteadCatalog.BOARD+Vector3(0,0,-9))+Vector3(0,.1,0);world.camera_controller.setup(world.player);world.camera_controller._yaw=deg_to_rad(20);world.camera_controller._pitch=deg_to_rad(-56);world.camera_controller.set_zoom(38);await frames(25);await capture("Emberstone-Exchange")
	world.hud.village_page="industry";world.hud.open_village();await frames(10);await capture("Specialists")
	print("[Primalbound World] FRONTIER TRADE CAPTURE PASS: actual M13 exchange captures");get_tree().quit()

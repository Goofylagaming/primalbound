extends Node
func frames(n:int)->void:
 for _i in range(n):await get_tree().physics_frame
func _ready()->void:call_deferred("run")
func run()->void:
 get_tree().root.size=Vector2i(1280,720);var world=load("res://scenes/frontier_stronghold.tscn").instantiate();add_child(world)
 for _i in range(900):await frames(1);if world.ready_for_play:break
 var s:=world.fstate as FrontierStrongholdState;s.coins=100000;s.inventory={"Mosswood":4000,"Mosswood Fibre":2500,"Flint":2500,"Ash Ore":1500};s.village_stock={};s.build(0,"home");s.build(1,"store")
 for i in range(8):s.build_wall(i)
 for i in range(4):s.build_tower(i)
 for _i in range(3):s.build_guard_post()
 await world._switch_zone(0,false,false);world.player.global_position=WorldNavigation.nearest(world.player,HomesteadCatalog.BOARD+Vector3(0,0,-9))+Vector3(0,.1,0);world.camera_controller.setup(world.player);world.camera_controller._pitch=deg_to_rad(-55);world.camera_controller.set_zoom(38);await frames(20);await RenderingServer.frame_post_draw;get_viewport().get_texture().get_image().save_png("res://reports/M15-Stronghold.png")
 s.obtain("t05_halberd");s.equip("t05_halberd");world.player.sync_equipment();world.hud.toggle_gear();await frames(10);await RenderingServer.frame_post_draw;get_viewport().get_texture().get_image().save_png("res://reports/M15-Arsenal.png")
 print("[Primalbound World] FRONTIER STRONGHOLD CAPTURE PASS: stronghold and tiered arsenal captured");get_tree().quit()

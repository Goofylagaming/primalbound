extends Node
func frames(n:int)->void:
 for _i in range(n):await get_tree().physics_frame
func _ready()->void:call_deferred("run")
func run()->void:
 get_tree().root.size=Vector2i(1280,720)
 var world=load("res://scenes/workshop.tscn").instantiate();add_child(world)
 for _i in range(900):
  await frames(1)
  if world.ready_for_play:break
 var s:=world.fstate as WorkshopState
 var smith:FrontierPoint=null
 for point in world.points:
  if point.kind=="smith":smith=point;break
 if is_instance_valid(smith):
  world.player.global_position=smith.global_position+Vector3(0,0.1,1.5)
  s.frontier=1;s.village_stock={"Mosswood":200,"Flint":200,"Mosswood Fibre":200,"Ash Ore":100,"River Reed":100,"Ancient Fragment":10}
  world.workshop_queue("gear","t01_dagger");world.workshop_queue("ammo","01_arrow");world.workshop_queue("dressing","dressing")
  WorkshopArt.refresh(world.workshop_board,s)
 await frames(10);await RenderingServer.frame_post_draw
 get_viewport().get_texture().get_image().save_png("res://reports/M18-Physical-Workshop.png")
 world.hud.open_workshop();await frames(10);await RenderingServer.frame_post_draw
 get_viewport().get_texture().get_image().save_png("res://reports/M18-Work-Orders.png")
 print("[Primalbound World] WORKSHOP CAPTURE PASS: physical board and queue UI captured")
 world.free();get_tree().quit()

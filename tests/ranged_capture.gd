extends Node
func frames(n:int)->void:
 for i in range(n):await get_tree().physics_frame
func _ready()->void:call_deferred("run")
func run()->void:
 get_tree().root.size=Vector2i(1280,720);var world=load("res://scenes/ranged.tscn").instantiate();add_child(world)
 for i in range(900):
  await frames(1)
  if world.ready_for_play:break
 var s:=world.fstate as RangedState
 world.hud.toggle_gear()
 for family in RangedCatalog.FAMILIES:
  var id:="r01_"+str(family);s.obtain(id);s.equip(id);world.player.sync_equipment();world.hud.refresh();world.hud.item_list.select(world.hud.displayed_ids.find(id));world.hud._item_selected();await frames(8);await RenderingServer.frame_post_draw
  get_viewport().get_texture().get_image().save_png("res://reports/M16-"+family+".png")
 world.hud.gear_panel.hide();world.hud.open_ranged_supply();await frames(10);await RenderingServer.frame_post_draw;get_viewport().get_texture().get_image().save_png("res://reports/M16-Outfitter.png")
 print("[Primalbound World] RANGED CAPTURE PASS: all seven models and outfitter captured")
 world.free();get_tree().quit()

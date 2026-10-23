extends Node

func frames(n:int)->void:
 for _i in range(n):await get_tree().physics_frame

func _ready()->void:call_deferred("run")

func run()->void:
 get_tree().root.size=Vector2i(1280,720)
 var world=load("res://scenes/magic.tscn").instantiate()
 add_child(world)
 for _i in range(900):
  await frames(1)
  if world.ready_for_play:break
 var s:=world.fstate as MagicState
 world.hud.toggle_gear()
 for family in MagicCatalog.MAIN_FAMILIES:
  var id:="m01_"+str(family)
  s.obtain(id);s.equip(id);world.player.sync_equipment();world.hud.refresh()
  if world.hud.displayed_ids.has(id):
   world.hud.item_list.select(world.hud.displayed_ids.find(id));world.hud._item_selected()
  await frames(8);await RenderingServer.frame_post_draw
  get_viewport().get_texture().get_image().save_png("res://reports/M17-"+family+".png")
 world.hud.gear_panel.hide()
 world.hud.open_spellbook();await frames(10);await RenderingServer.frame_post_draw
 get_viewport().get_texture().get_image().save_png("res://reports/M17-Spellbook.png")
 world.hud.open_magic_supply();await frames(10);await RenderingServer.frame_post_draw
 get_viewport().get_texture().get_image().save_png("res://reports/M17-Arcanist-Outfitter.png")
 print("[Primalbound World] MAGIC CAPTURE PASS: caster models, Spellbook and Arcanist Outfitter captured")
 world.free();get_tree().quit()

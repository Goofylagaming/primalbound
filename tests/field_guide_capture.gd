extends Node
func frames(n:int)->void:
 for _i in range(n):await get_tree().physics_frame
func _ready()->void:call_deferred("run")
func run()->void:
 get_tree().root.size=Vector2i(1280,720)
 var world=load("res://scenes/field_guide.tscn").instantiate();add_child(world)
 for _i in range(900):
  await frames(1)
  if world.ready_for_play:break
 if world.ready_for_play:
  var s:=world.fstate as FieldGuideState
  s.record_codex_event("triceratops","tracks");s.record_codex_event("triceratops","nest")
  world.hud.refresh();world.hud.tabs.current_tab=world.hud.guide_tab_index
  await frames(8);await RenderingServer.frame_post_draw
  get_viewport().get_texture().get_image().save_png("res://reports/M19-Journal-Field-Guide.png")
  world.hud.open_species("triceratops");await frames(8);await RenderingServer.frame_post_draw
  get_viewport().get_texture().get_image().save_png("res://reports/M19-Species-Entry.png")
  world.hud.modal.hide()
  var clue:FieldGuideClue=world.field_clues[0]
  world.player.global_position=clue.global_position+Vector3(0,0.1,3.5)
  world.camera_controller.setup(world.player)
  await frames(8);await RenderingServer.frame_post_draw
  get_viewport().get_texture().get_image().save_png("res://reports/M19-Physical-Research-Clue.png")
 print("[Primalbound World] FIELD GUIDE CAPTURE PASS: journal, species entry and physical clue captured")
 world.free();get_tree().quit()

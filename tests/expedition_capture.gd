extends Node
func _ready() -> void: call_deferred("run")
func frames(n: int) -> void:
	for i in range(n): await get_tree().process_frame
func capture(file: String) -> void:
	await frames(12)
	if DisplayServer.get_name() != "headless":
		var err:=get_viewport().get_texture().get_image().save_png("user://"+file)
		print("CAPTURE ",file," ",err)
func run() -> void:
	get_tree().root.size=Vector2i(1280,720)
	var world: Node=load("res://scenes/expedition.tscn").instantiate();add_child(world)
	for i in range(1200):
		await get_tree().physics_frame
		if world.ready_for_play:break
	if not world.ready_for_play:get_tree().quit(1);return
	await capture("m6-tier1-town.png")
	world.hud.toggle_atlas()
	world.hud.atlas_tier.select(9);world.hud._atlas_selection(19)
	await capture("m6-all-tiers-atlas.png")
	world.tier=2;await world._switch_zone(3,false,false)
	world.player.global_position=world.camps()[0]+Vector3(0,0.3,0)
	world.companion.global_position=world.player.global_position+Vector3(2,0,1)
	world.camera_controller.setup(world.player)
	await capture("m6-tier2-frostfang.png")
	world.tier=10;await world._switch_zone(19,false,false)
	world.player.global_position=world.camps()[1]+Vector3(0,0.3,0)
	world.companion.global_position=world.player.global_position+Vector3(2,0,1)
	world.camera_controller.setup(world.player)
	await capture("m6-tier10-throne.png")
	world.hud.toggle_atlas(true)
	await capture("m6-tier10-local.png")
	world.queue_free();await frames(8)
	print("[Primalbound World] EXPEDITION CAPTURE PASS")
	get_tree().quit()

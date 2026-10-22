extends Node
func _ready() -> void: call_deferred("run")
func run() -> void:
	get_tree().root.size=Vector2i(1280,720)
	var world: Node=load("res://scenes/equipment.tscn").instantiate()
	add_child(world)
	for _i in range(600):
		await get_tree().physics_frame
		if world.ready_for_play: break
	if not world.ready_for_play:
		push_error("Equipment scene did not boot");get_tree().quit(1);return
	if OS.get_cmdline_user_args().has("--show-iron"):
		for kind in GearCatalog.TYPES: world.fstate.obtain("iron_"+kind)
		for slot in GearCatalog.SLOTS:
			world.fstate.equip("iron_"+str({"main":"sword","off":"shield"}.get(slot,slot)))
	world.player.sync_equipment()
	world.hud.toggle_gear()
	if OS.get_cmdline_user_args().has("--show-iron"):
		world.hud.item_list.select(world.hud.displayed_ids.find("iron_sword"))
		world.hud._item_selected()
	for _i in range(30): await get_tree().process_frame
	if DisplayServer.get_name()!="headless":
		await RenderingServer.frame_post_draw
		var output:="/mnt/data/PrimalboundWorld-M7-Armoury.png" if OS.get_cmdline_user_args().has("--show-iron") else "/mnt/data/PrimalboundWorld-M7-Scout.png"
		get_viewport().get_texture().get_image().save_png(output)
	print("[Primalbound World] GEAR CAPTURE PASS")
	world.free()
	get_tree().quit()

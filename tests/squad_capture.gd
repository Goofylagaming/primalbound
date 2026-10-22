extends Node
func _ready() -> void: call_deferred("run")
func run() -> void:
	get_tree().root.size=Vector2i(1280,720)
	var world: Node=load("res://scenes/squad.tscn").instantiate();add_child(world)
	for _i in range(700):
		await get_tree().physics_frame
		if world.ready_for_play: break
	if not world.ready_for_play: push_error("FAIL: M8 capture did not boot");get_tree().quit(1);return
	# Staged visual fixtures only; player save paths are disabled by capture mode.
	for id in GearCatalog.ids(): world.fstate.obtain(id)
	world.fstate.best_loadout("sword");world.fstate.set_favourite("iron_sword")
	world.player.sync_equipment();world.hud.toggle_gear()
	world.hud.item_list.select(world.hud.displayed_ids.find("iron_sword"));world.hud._item_selected()
	for _i in range(25): await get_tree().process_frame
	await capture("Armoury")
	world.hud.gear_panel.hide()
	world.fstate.frontier=11;world.fstate.claim_companion("cinder");world.apply_active_companion()
	world._spawn_stage(10,world.zone_serial)
	var enemy: SquadEnemy=world.enemies[0]
	world.player.global_position=enemy.global_position+Vector3(0,0,4.3)
	world.companion.global_position=enemy.global_position+Vector3(-3,0,2.5)
	world.player.combat_target=enemy
	world.player.set_physics_process(false);world.companion.set_physics_process(false);enemy.set_physics_process(false)
	world.player.face_point(enemy.global_position)
	world.companion.rotation.y=0.5
	enemy.engaged=true;enemy.health=110;enemy.max_health=145;enemy.windup=1.4
	enemy.warning_ring.global_position=enemy.global_position+Vector3(0,0.06,0);enemy.warning_ring.show()
	world.camera_controller.setup(world.player);world.camera_controller.set_zoom(13)
	world.hud.set_status("Guardian winding up. Q: Breaker Bite can interrupt; otherwise move out of the orange circle.")
	for _i in range(25): await get_tree().process_frame
	world.hud.refresh()
	await capture("Combat")
	world.hud.tabs.current_tab=3
	world.hud.refresh()
	for _i in range(15): await get_tree().process_frame
	await capture("Companions")
	world.free()
	print("[Primalbound World] SQUAD CAPTURE PASS: actual in-engine armoury and command HUD captured")
	get_tree().quit()
func capture(title: String) -> void:
	if DisplayServer.get_name()=="headless": return
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png("/mnt/data/PrimalboundWorld-M8-"+title+".png")

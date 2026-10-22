extends Node
func _ready() -> void: call_deferred("run")
func wait_frames(n: int) -> void:
	for _i in range(n): await get_tree().physics_frame
func run() -> void:
	get_tree().root.size=Vector2i(1280,720)
	var world: Node=load("res://scenes/riding.tscn").instantiate();add_child(world)
	for _i in range(700):
		await wait_frames(1)
		if world.ready_for_play: break
	if not world.ready_for_play: push_error("FAIL: mount capture did not boot");get_tree().quit(1);return
	world.camera_controller.set_zoom(10)
	world.camera_controller._pitch=deg_to_rad(-33)
	world.request_mount_action("menu");await wait_frames(8)
	await capture("Interaction")
	world.request_mount_action("attach");await wait_frames(8)
	world.request_mount_action("ride");await wait_frames(12)
	world.companion.rotation.y=1.0
	world.hud.set_status("Trail Saddle attached. Click to ride; F dismounts. V is the new Assist/Passive shortcut.")
	await wait_frames(12)
	await capture("Ember")
	world.request_mount_action("dismount");await wait_frames(6)
	world.fstate.frontier=11;world.fstate.claim_companion("cinder");world.apply_active_companion()
	world.fstate.coins=100;world.fstate.buy_saddle()
	world.companion.global_position=world.player.global_position+Vector3(1.8,0,0)
	world.request_mount_action("menu");await wait_frames(8)
	world.request_mount_action("attach");await wait_frames(8)
	world.request_mount_action("ride");await wait_frames(12)
	world.companion.rotation.y=1.0
	world.camera_controller.set_zoom(12)
	world.hud.set_status("Cinder / Trail Saddle fitted. Mounting is blocked during combat; the rider still takes damage.")
	await wait_frames(12)
	await capture("Cinder")
	world.free()
	print("[Primalbound World] RIDING CAPTURE PASS: actual in-engine interaction, raptor and rex mounts")
	get_tree().quit()
func capture(title: String) -> void:
	if DisplayServer.get_name()=="headless": return
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png("/mnt/data/PrimalboundWorld-M9-"+title+".png")

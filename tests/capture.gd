extends Node
func _ready() -> void:
	call_deferred("capture")
func capture() -> void:
	var world: Node = load("res://scenes/main.tscn").instantiate()
	add_child(world)
	world.state.talk()
	world.camera_controller.set_zoom(18)
	world.player.global_position = Vector3(-8,0.2,6)
	world.camera_controller.setup(world.player)
	for _i in range(70):
		await get_tree().process_frame
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png("user://m2-outpost.png")
	world.player.global_position = Vector3(13,0.1,-15)
	world.player.velocity = Vector3.ZERO
	world.companion.global_position = Vector3(15,0.2,-14)
	world.state.spear = true
	world.state.quest = 3
	world.camera_controller.setup(world.player)
	for _i in range(40):
		await get_tree().process_frame
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png("user://m2-wilderness.png")
	get_tree().quit()

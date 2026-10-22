extends Node
func _ready() -> void: call_deferred("capture")
func settle(count: int) -> void:
	for _i in range(count): await get_tree().process_frame
func shot(name: String) -> void:
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png("user://"+name)
func capture() -> void:
	var world: Node = load("res://scenes/main.tscn").instantiate()
	add_child(world)
	world.state.talk()
	world.player.global_position = Vector3(-10.5,0.1,6)
	world.player.rotation.y = 2.5
	world.companion.global_position = Vector3(-8.2,0.1,5.4)
	world.companion.rotation.y = 1.3
	world.companion.set_physics_process(false)
	world.camera_controller.set_zoom(15)
	world.camera_controller.setup(world.player)
	await settle(50)
	await shot("m3-outpost.png")
	# Staged side view for checking model scale, equipment and creature silhouette.
	world.state.spear = true
	world.state.quest = 3
	for enemy in world.enemies: enemy.set_physics_process(false)
	world.player.global_position = Vector3(6,0.1,-7)
	world.player.rotation.y = 2.5
	world.player.velocity = Vector3.ZERO
	world.companion.global_position = Vector3(8.4,0.1,-7.2)
	world.companion.rotation.y = 1.45
	world.camera_controller.set_zoom(10.5)
	world.camera_controller.setup(world.player)
	await settle(40)
	await shot("m3-companions.png")
	# The Alpha encounter shown with real attack state and live warning circle.
	var alpha: WildEnemy = world.enemies[2]
	world.player.global_position = alpha.home+Vector3(-2.0,0.1,2)
	world.companion.global_position = alpha.home+Vector3(2.0,0.1,1.5)
	world.companion.set_physics_process(true)
	world.camera_controller.set_zoom(17)
	world.camera_controller.setup(world.player)
	alpha.set_physics_process(true)
	alpha.stomp_cooldown = 0.1
	world.player.attack(alpha)
	await settle(45)
	await shot("m3-alpha.png")
	get_tree().quit()

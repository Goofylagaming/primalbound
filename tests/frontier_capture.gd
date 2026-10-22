extends Node
var world: Node
func _ready() -> void: call_deferred("run")
func frames(n: int) -> void:
	for _i in range(n): await get_tree().process_frame
func shot(name: String) -> void:
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png("user://"+name)
	print("CAPTURE ",name)
func view(pos: Vector3,zoom: float=20) -> void:
	world.player.cancel_action()
	world.player.global_position=pos+Vector3(0,0.1,0)
	world.player.rotation.y=2.4
	world.companion.global_position=pos+Vector3(2,0.1,-0.5)
	world.companion.rotation.y=1.7
	world.camera_controller.set_zoom(zoom)
	world.camera_controller.setup(world.player)
	await frames(12)
func run() -> void:
	world=load("res://scenes/frontier.tscn").instantiate();add_child(world)
	await frames(12)
	await view(Vector3(-49,0,43),24)
	await shot("m4-mosswatch.png")
	world.hud.toggle_atlas()
	await frames(8)
	await shot("m4-atlas.png")
	world.hud.atlas_panel.hide()
	await view(Vector3(-55,0,43.8),14)
	world.service_point=world.points[0]
	world.hud.open_merchant()
	await frames(6)
	await shot("m4-merchant.png")
	world.hud.modal.hide()
	await world._switch_zone(1,false)
	await view(Vector3(-7,0,26),26)
	await shot("m4-cinderrest.png")
	await world._switch_zone(2,false)
	await view(Vector3(-7,0,26),26)
	await shot("m4-delta.png")
	await world._switch_zone(2,true)
	for enemy in world.enemies: enemy.set_physics_process(false)
	await view(Vector3(0,0,-50),24)
	await shot("m4-dungeon.png")
	get_tree().quit()

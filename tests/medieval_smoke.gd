extends SceneTree

func _initialize() -> void:
	var required: Array[String] = [
		"res://scripts/player_controller.gd",
		"res://scripts/riding/riding_player.gd",
		"res://scripts/riding/riding_companion.gd",
		"res://scripts/settlement/settlement_world.gd",
		"res://scripts/frontier_siege/frontier_siege_world.gd",
		"res://scripts/medieval/medieval_player.gd",
		"res://scripts/medieval/medieval_horse.gd",
		"res://scripts/medieval/medieval_enemy.gd",
		"res://scripts/medieval/medieval_raider.gd",
		"res://scripts/medieval/medieval_art.gd",
		"res://scripts/medieval/medieval_world.gd",
		"res://scenes/medieval_world.tscn"
	]
	for path in required:
		var resource: Resource = load(path)
		if resource == null:
			push_error("MEDIEVAL SMOKE: could not load " + path)
			quit(1)
			return

	var packed := load("res://scenes/medieval_world.tscn") as PackedScene
	if packed == null:
		push_error("MEDIEVAL SMOKE: main scene is not a PackedScene")
		quit(1)
		return

	var instance := packed.instantiate()
	if instance == null:
		push_error("MEDIEVAL SMOKE: main scene could not instantiate")
		quit(1)
		return
	instance.free()

	if str(ProjectSettings.get_setting("application/config/name", "")) != "Hollow Valley Medieval":
		push_error("MEDIEVAL SMOKE: application identity was not separated")
		quit(1)
		return
	if str(ProjectSettings.get_setting("application/config/custom_user_dir_name", "")) != "HollowValleyMedievalPrototype":
		push_error("MEDIEVAL SMOKE: save directory is not isolated")
		quit(1)
		return

	print("MEDIEVAL_SMOKE_OK")
	quit(0)

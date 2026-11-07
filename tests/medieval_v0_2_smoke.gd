extends Node

func _ready() -> void:
	call_deferred("_run")

func _run() -> void:
	for path in [
		"res://scripts/medieval/medieval_map_store.gd",
		"res://scripts/medieval/medieval_build_system.gd",
		"res://scripts/medieval/medieval_hud.gd",
		"res://scripts/medieval/medieval_world.gd",
		"res://scenes/medieval_world.tscn"
	]:
		if load(path) == null:
			push_error("MEDIEVAL V0.2: could not load " + path)
			get_tree().quit(1)
			return

	if HomesteadCatalog.BOARD != Vector3.ZERO:
		push_error("MEDIEVAL V0.2: settlement board is not centered on the single realm")
		get_tree().quit(1)
		return

	var store = MedievalMapStore.new()
	var fresh = store.fresh()
	if not MedievalMapStore.valid(fresh) or int(fresh.seed) < 1:
		push_error("MEDIEVAL V0.2: procedural map seed validation failed")
		get_tree().quit(1)
		return

	var packed = load("res://scenes/medieval_world.tscn") as PackedScene
	var world = packed.instantiate() as MedievalWorld
	if world == null:
		push_error("MEDIEVAL V0.2: world scene did not instantiate as MedievalWorld")
		get_tree().quit(1)
		return
	add_child(world)

	for _frame in range(720):
		await get_tree().physics_frame
		if world.ready_for_play:
			break

	if not world.ready_for_play:
		push_error("MEDIEVAL V0.2: world never reached ready_for_play")
		get_tree().quit(1)
		return
	if world.map_seed < 1:
		push_error("MEDIEVAL V0.2: runtime map seed missing")
		get_tree().quit(1)
		return
	if world.floor_rects.is_empty() or (world.floor_rects[0] as Rect2).size.x < 250.0:
		push_error("MEDIEVAL V0.2: single-map navigation bounds are too small")
		get_tree().quit(1)
		return
	if world.build_system == null:
		push_error("MEDIEVAL V0.2: build system missing")
		get_tree().quit(1)
		return
	if str(ProjectSettings.get_setting("application/config/custom_user_dir_name", "")) != "HollowValleyMedievalPrototype":
		push_error("MEDIEVAL V0.2: save directory isolation lost")
		get_tree().quit(1)
		return

	print("MEDIEVAL_V0_2_SMOKE_OK seed=", world.map_seed, " resources=", world.resources.size(), " obstacles=", world.scenery.obstacles.size())
	get_tree().quit(0)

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
			push_error("MEDIEVAL V0.3: could not load " + path)
			get_tree().quit(1)
			return

	if HomesteadCatalog.PLOTS < 48:
		push_error("MEDIEVAL V0.3: economy structure pool was not expanded")
		get_tree().quit(1)
		return

	var strategic_record := {
		"version": MedievalMapStore.VERSION,
		"seed": 77,
		"buildings": [{
			"kind":"blacksmith",
			"plot":-1,
			"x":20.0,
			"z":20.0,
			"rotation":0.0
		}]
	}
	if not MedievalMapStore.valid(strategic_record):
		push_error("MEDIEVAL V0.3: strategic world pieces are not valid map records")
		get_tree().quit(1)
		return

	var packed := load("res://scenes/medieval_world.tscn") as PackedScene
	var world := packed.instantiate() as MedievalWorld
	if world == null:
		push_error("MEDIEVAL V0.3: world scene did not instantiate")
		get_tree().quit(1)
		return
	add_child(world)

	for _frame in range(720):
		await get_tree().physics_frame
		if world.ready_for_play:
			break

	if not world.ready_for_play:
		push_error("MEDIEVAL V0.3: world never reached ready_for_play")
		get_tree().quit(1)
		return
	if world.build_system == null:
		push_error("MEDIEVAL V0.3: build system missing")
		get_tree().quit(1)
		return
	for kind in ["blacksmith","barracks","stable","wall","gate","road"]:
		if kind not in MedievalBuildSystem.ORDER:
			push_error("MEDIEVAL V0.3: missing build kind " + kind)
			get_tree().quit(1)
			return
	if world.get_node_or_null("ProceduralMedievalRealm/AshcombeHolding") == null:
		push_error("MEDIEVAL V0.3: Ashcombe Holding missing")
		get_tree().quit(1)
		return
	if not world.player_building_forbidden(MedievalWorld.ASHCOMBE_CENTER, "wall"):
		push_error("MEDIEVAL V0.3: rival territory is not reserved")
		get_tree().quit(1)
		return

	var ashcombe_count := 0
	for enemy in world.enemies:
		if is_instance_valid(enemy) and str(enemy.enemy_id).begins_with("ashcombe_"):
			ashcombe_count += 1
	if ashcombe_count != 7:
		push_error("MEDIEVAL V0.3: expected 7 Ashcombe garrison actors, found %d" % ashcombe_count)
		get_tree().quit(1)
		return

	print("MEDIEVAL_V0_3_SMOKE_OK seed=", world.map_seed, " plots=", HomesteadCatalog.PLOTS, " garrison=", ashcombe_count)
	get_tree().quit(0)

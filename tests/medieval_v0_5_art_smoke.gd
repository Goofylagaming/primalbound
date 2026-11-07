extends Node

func _ready() -> void:
	call_deferred("_run")

func _fail(message: String) -> void:
	push_error("MEDIEVAL V0.5: " + message)
	get_tree().quit(1)

func _run() -> void:
	for path in [
		"res://scripts/medieval/medieval_knight_visual.gd",
		"res://scripts/medieval/medieval_horse_visual.gd",
		"res://scripts/medieval/medieval_player.gd",
		"res://scripts/medieval/medieval_army_unit.gd",
		"res://scripts/medieval/medieval_enemy.gd",
		"res://scripts/medieval/medieval_raider.gd",
		"res://scripts/medieval/medieval_horse.gd",
		"res://scripts/medieval/medieval_world.gd"
	]:
		if load(path) == null:
			_fail("could not load " + path)
			return

	var packed := load("res://scenes/medieval_world.tscn") as PackedScene
	var world := packed.instantiate() as MedievalWorld
	if world == null:
		_fail("world scene did not instantiate")
		return
	add_child(world)

	for _frame in range(720):
		await get_tree().physics_frame
		if world.ready_for_play:
			break
	if not world.ready_for_play:
		_fail("world never reached ready_for_play")
		return

	if not world.player._visual_root is MedievalKnightVisual:
		_fail("player did not receive MedievalKnightVisual")
		return
	var player_visual := world.player._visual_root as MedievalKnightVisual
	if player_visual.medieval_body_mounts.size() < 6:
		_fail("player modular body did not build enough animated attachments")
		return
	if player_visual.medieval_palette.is_empty() or str(player_visual.medieval_unit_type) != "lord":
		_fail("player lord palette/profile missing")
		return

	var visible_primal_meshes := 0
	if is_instance_valid(player_visual.model):
		for node_value in player_visual.model.find_children("*", "MeshInstance3D", true, false):
			if (node_value as MeshInstance3D).visible:
				visible_primal_meshes += 1
	if visible_primal_meshes != 0:
		_fail("Primalbound Rogue mesh is still visibly rendered")
		return

	if not world.companion is MedievalHorse:
		_fail("player mount is not MedievalHorse")
		return
	var horse_visual_found := false
	for child in world.companion.get_children():
		if child is MedievalHorseVisual:
			horse_visual_found = true
			if child.get_child_count() < 12:
				_fail("new horse visual is missing expected model parts")
				return
	if not horse_visual_found:
		_fail("player warhorse visual was not created")
		return

	var garrison_visuals := 0
	var cavalry_horses := 0
	var ashcombe_palette_found := false
	for unit in world.army_units:
		if not is_instance_valid(unit) or not unit is MedievalArmyUnit:
			continue
		var army_unit := unit as MedievalArmyUnit
		if army_unit.faction == "ashcombe":
			if not army_unit.visual is MedievalKnightVisual:
				_fail("Ashcombe army unit is still using old ActorVisual")
				return
			garrison_visuals += 1
			var knight_visual := army_unit.visual as MedievalKnightVisual
			if knight_visual.medieval_palette.get("cloth", Color.WHITE) == Color("7f3038"):
				ashcombe_palette_found = true
			if army_unit.unit_type == "cavalry":
				for child in army_unit.get_children():
					if child is MedievalHorseVisual:
						cavalry_horses += 1
	if garrison_visuals != 7:
		_fail("expected 7 modular Ashcombe garrison visuals, found %d" % garrison_visuals)
		return
	if cavalry_horses < 1:
		_fail("Ashcombe cavalry did not receive new warhorse")
		return
	if not ashcombe_palette_found:
		_fail("Ashcombe burgundy faction palette was not applied")
		return

	var test_enemy := MedievalEnemy.new()
	test_enemy.adventure = world
	test_enemy.enemy_id = "art_test_enemy"
	test_enemy.position = Vector3(20, 0.2, 20)
	world.zone_root.add_child(test_enemy)
	await get_tree().process_frame
	if not test_enemy.visual is MedievalKnightVisual:
		_fail("ordinary human enemy still uses old Rogue visual")
		return

	print("MEDIEVAL_V0_5_ART_SMOKE_OK body_mounts=", player_visual.medieval_body_mounts.size(), " garrison=", garrison_visuals, " cavalry_horses=", cavalry_horses)
	get_tree().quit(0)

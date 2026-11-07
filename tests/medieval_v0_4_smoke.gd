extends Node

func _ready() -> void:
	call_deferred("_run")

func _fail(message: String) -> void:
	push_error("MEDIEVAL V0.4: " + message)
	get_tree().quit(1)

func _run() -> void:
	for path in [
		"res://scripts/medieval/medieval_map_store.gd",
		"res://scripts/medieval/medieval_army_unit.gd",
		"res://scripts/medieval/medieval_claim_point.gd",
		"res://scripts/medieval/medieval_hud.gd",
		"res://scripts/medieval/medieval_world.gd",
		"res://scenes/medieval_world.tscn"
	]:
		if load(path) == null:
			_fail("could not load " + path)
			return

	var fresh := MedievalMapStore.new().fresh()
	if str(fresh.get("ashcombe_owner", "")) != "ashcombe":
		_fail("fresh territory owner missing")
		return
	if not fresh.get("army") is Dictionary or int((fresh.army as Dictionary).get("infantry", -1)) != 0:
		_fail("fresh army roster invalid")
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

	var garrison := 0
	for unit in world.army_units:
		if is_instance_valid(unit) and unit.faction == "ashcombe" and unit.unit_id.begins_with("ashcombe_garrison_"):
			garrison += 1
	if garrison != 7:
		_fail("expected 7 Ashcombe garrison units, found %d" % garrison)
		return

	var strategic_buildings := [
		{"kind":"blacksmith","plot":-1,"x":12.0,"z":12.0,"rotation":0.0},
		{"kind":"barracks","plot":-1,"x":22.0,"z":12.0,"rotation":0.0},
		{"kind":"stable","plot":-1,"x":32.0,"z":12.0,"rotation":0.0}
	]
	world.map_data.buildings = strategic_buildings.duplicate(true)
	world.build_system.records = strategic_buildings.duplicate(true)
	if not world.map_store.write(world.map_data):
		_fail("could not persist strategic test buildings")
		return

	var state := world.fstate as FrontierSiegeState
	state.village_stock["Ash Ore"] = 30
	state.village_stock["Flint"] = 30
	state.village_stock["Mosswood"] = 30
	state.coins = 200

	for _i in range(3):
		if not world.forge_arms():
			_fail("Blacksmith forge action failed")
			return
	if world.blacksmith_arms() != 3:
		_fail("expected 3 forged arms, found %d" % world.blacksmith_arms())
		return

	if not world.recruit_army_unit("infantry"):
		_fail("infantry recruitment failed")
		return
	if not world.recruit_army_unit("cavalry"):
		_fail("cavalry recruitment failed")
		return
	if world.army_count("infantry") != 1 or world.army_count("cavalry") != 1:
		_fail("persistent army counts were not updated")
		return

	world.order_player_army("march")
	var marching_players := 0
	for unit in world.army_units:
		if is_instance_valid(unit) and not unit.dead and unit.faction == "player":
			if unit.order == "march":
				marching_players += 1
	if marching_players < 2:
		_fail("player army march order did not reach physical units")
		return

	world._spawn_enemy_warband()
	var first_warband: MedievalArmyUnit = null
	var warband_count := 0
	for unit in world.army_units:
		if is_instance_valid(unit) and unit.faction == "ashcombe" and unit.warband and not unit.dead:
			warband_count += 1
			if first_warband == null:
				first_warband = unit
	if warband_count != 4 or first_warband == null:
		_fail("expected a 4-unit physical Ashcombe warband")
		return
	var before_distance := first_warband.global_position.distance_to(MedievalWorld.HOMESTEAD_TARGET)
	for _frame in range(120):
		await get_tree().physics_frame
	if not is_instance_valid(first_warband):
		_fail("warband disappeared before completing movement check")
		return
	var after_distance := first_warband.global_position.distance_to(MedievalWorld.HOMESTEAD_TARGET)
	if after_distance >= before_distance - 0.5:
		_fail("warband did not physically march toward Hollow Vale")
		return

	var garrison_copy := world.army_units.duplicate()
	for value in garrison_copy:
		if not value is MedievalArmyUnit:
			continue
		var unit := value as MedievalArmyUnit
		if unit.faction == "ashcombe" and unit.unit_id.begins_with("ashcombe_garrison_") and not unit.dead:
			unit.take_unit_damage(9999.0)
	await get_tree().process_frame
	if not bool(world.map_data.get("ashcombe_defeated", false)):
		_fail("Ashcombe garrison defeat did not persist")
		return
	if not is_instance_valid(world.ashcombe_claim_point):
		_fail("claim point did not appear after garrison defeat")
		return

	world.claim_ashcombe()
	if str(world.map_data.get("ashcombe_owner", "")) != "player":
		_fail("Ashcombe conquest did not persist player ownership")
		return
	if world.player_building_forbidden(MedievalWorld.ASHCOMBE_CENTER, "wall"):
		_fail("captured Ashcombe territory remained blocked for construction")
		return

	print("MEDIEVAL_V0_4_SMOKE_OK arms=", world.blacksmith_arms(), " army=", world.total_army_count(), " owner=", world.map_data.ashcombe_owner)
	get_tree().quit(0)

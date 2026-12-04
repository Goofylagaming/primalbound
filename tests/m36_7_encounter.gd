extends Node
## Repeating a cleared Fernway stage must not stack corpses, and the hover
## line must use the same live stage title and hit points as the nameplate.
var checks := 0
var failures: Array[String] = []

func check(ok: bool, message: String) -> void:
	checks += 1
	if not ok:
		failures.append(message)
		push_error("FAIL: " + message)

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	call_deferred("run")

func frames(count: int) -> void:
	for _index in count:
		await get_tree().process_frame

func run() -> void:
	var world := load("res://scenes/m36_world.tscn").instantiate() as M36World
	world.testing = true
	add_child(world)
	for _index in 900:
		await get_tree().physics_frame
		if world.ready_for_play:
			break
	check(world.ready_for_play, "Mosswatch scene becomes ready")
	if not world.ready_for_play:
		_finish(world)
		return
	world.testing = true
	var music := get_node_or_null("/root/M24Music")
	if music != null and music.has_method("stop_for_exit"):
		music.call("stop_for_exit")
	# A loaded profile must not decide which map or fight this check starts.
	world.player.combat_target = null
	world.in_dungeon = false
	world.tier = 1
	world.region = 0
	world.pending_spawn = false
	world.transitioning = false
	for enemy in world.enemies.duplicate():
		if is_instance_valid(enemy) and enemy.has_method("dismiss_corpse"):
			enemy.dismiss_corpse()
	world.enemies.clear()
	var specimens: Variant = world.get("field_species")
	if specimens is Array:
		for specimen in specimens:
			if is_instance_valid(specimen):
				specimen.engaged = false
	# Let a deferred checkpoint restore finish before this check chooses a stage.
	await frames(90)
	# Frontier 18 would be the wrong number if a tooltip used campaign progress
	# instead of the stage 10 encounter that Fernway actually starts.
	world.fstate.frontier = 18
	var info := ExpeditionCatalog.encounter(10)
	check(str(info.name) == "Alpha Carnotaurus" and is_equal_approx(float(info.hp), 93.0), "stage 10 Alpha Carnotaurus still has 93 HP")
	var camp: Vector3 = world.camps()[0]
	check(str(ExpeditionCatalog.route_name(0, 0)) == "Fernway Trail", "group 0 is Fernway Trail")
	for repeat_index in 3:
		world.fstate.frontier = 18
		world.player.global_position = camp + Vector3(0, 0.2, 0)
		world.player.combat_target = null
		var started := world.begin_stage(0)
		check(started, "Fernway begin encounter %d" % (repeat_index + 1))
		var foe: FrontierEnemy = null
		for _wait in 30:
			await get_tree().physics_frame
			if not world.enemies.is_empty() and is_instance_valid(world.enemies[0]):
				foe = world.enemies[0]
				break
		await frames(2)
		var bodies := _stage_bodies(world)
		check(bodies.size() == 1 and foe != null and is_instance_valid(foe), "only the live Fernway enemy remains after start %d (found %d)" % [repeat_index + 1, bodies.size()])
		if foe == null:
			continue
		check(foe.stage == 10 and foe.display_name == "10 / Alpha Carnotaurus", "nameplate title uses stage 10, not frontier 18")
		check(is_equal_approx(foe.max_health, 93.0) and is_equal_approx(foe.health, 93.0) and is_equal_approx(foe.hit_damage, float(info.damage)), "combat stats stay the catalog 93 HP")
		foe.health = 61.0
		check(foe.nameplate_text() == "10 / Alpha Carnotaurus\n61 / 93 HP", "nameplate uses the live hit points")
		check(foe.hover_line() == "10 / Alpha Carnotaurus / 61 / 93 HP", "hover uses the same live stage title and hit points")
		check(not foe.hover_line().begins_with("18 /"), "hover does not substitute frontier 18")
		world.player.combat_target = foe
		world.hud.refresh()
		var panel := ""
		var readout: Variant = world.hud.get("target_name")
		if readout is Label:
			panel = (readout as Label).text
		check(panel == foe.hover_line(), "target readout matches the live nameplate source: %s" % panel)
		var before_hp := foe.max_health
		var before_damage := foe.hit_damage
		foe.defeat()
		check(is_equal_approx(foe.max_health, before_hp) and is_equal_approx(foe.hit_damage, before_damage), "defeating the encounter does not change its combat stats")
		check(foe.dead and _stage_bodies(world).size() == 1, "corpse stays briefly so the defeat can be seen")
		await frames(8)
		check(world.begin_stage(0), "repeat the cleared Fernway stage")
		await frames(4)
	var left := _stage_bodies(world)
	check(left.size() == 1 and is_instance_valid(left[0]) and not left[0].dead, "three repeats leave a single living Alpha Carnotaurus")
	if not left.is_empty() and is_instance_valid(left[0]):
		left[0].defeat()
	for _index in 220:
		await get_tree().physics_frame
		if _stage_bodies(world).is_empty():
			break
	check(_stage_bodies(world).is_empty(), "the defeated encounter body despawns after the short delay")
	_finish(world)

func _stage_bodies(world: Node) -> Array[FrontierEnemy]:
	var found: Array[FrontierEnemy] = []
	if not is_instance_valid(world.zone_root):
		return found
	for node in world.zone_root.get_children():
		if node is FrontierEnemy:
			var foe := node as FrontierEnemy
			var id := str(foe.enemy_id)
			if id.begins_with("stage_") or id.begins_with("dungeon_"):
				found.append(foe)
	return found

func _finish(world: Node) -> void:
	if is_instance_valid(world):
		world.queue_free()
	await frames(3)
	print("[Primalbound World] M36.7 ENCOUNTER %s: %d checks / Fernway corpses and live hover" % ["PASS" if failures.is_empty() else "FAIL", checks])
	get_tree().quit(0 if failures.is_empty() else 1)

extends Node
## M36.4 integration smoke: spawn an isolated Mini Rex in the current World.
## Never writes a profile, alters a release map, or changes real player progress.

var checks := 0
var failures: Array[String] = []

func _ready() -> void:
	call_deferred("_run")

func check(ok: bool, detail: String) -> void:
	checks += 1
	if not ok:
		failures.append(detail)
		push_error("FAIL: " + detail)

func _run() -> void:
	var world := load("res://scenes/m36_world.tscn").instantiate() as M36World
	check(world != null, "Current M36 World scene instantiates")
	if world == null:
		get_tree().quit(1)
		return
	world.testing = true
	add_child(world)
	for _frame in 900:
		await get_tree().physics_frame
		if world.ready_for_play:
			break
	world.testing = true # Keep profile writes disabled throughout this isolated test.
	check(world.ready_for_play and world.hud is M36HUD, "M36.4 gameplay world and HUD are ready")
	if not world.ready_for_play:
		world.queue_free()
		await get_tree().process_frame
		get_tree().quit(1)
		return

	var previous_stage: int = int(world.fstate.frontier)
	check(previous_stage > 0, "Test world starts with valid stage progress")
	var before_version: int = int(world.snapshot().get("version", -1))
	var scene := load("res://scenes/mini_rex_enemy.tscn") as PackedScene
	check(scene != null, "Mini Rex scene is available to the M36 world")
	if scene == null:
		world.queue_free()
		get_tree().quit(1)
		return

	var rex := scene.instantiate() as MiniRexEnemy
	check(rex is FrontierEnemy, "Mini Rex implements the active FrontierEnemy combat contract")
	if rex == null:
		world.queue_free()
		get_tree().quit(1)
		return
	rex.instance_enemy_id = "mini_rex_m36_isolated_test"
	rex.adventure = world
	rex.stage = previous_stage
	rex.configured_hp = 45.0
	rex.hit_damage = 3.0
	rex.position = WorldNavigation.nearest(world, world.player.global_position + Vector3(12.0, 0.0, 2.0))
	world.zone_root.add_child(rex)
	world.enemies.append(rex)
	for _frame in 180:
		await get_tree().process_frame
		if is_instance_valid(rex.visual) and is_instance_valid(rex.visual.animator):
			break

	check(rex.max_health == 45.0 and rex.health == 45.0, "Current World configurable stage HP works on the Mini Rex")
	check(is_instance_valid(rex.visual) and is_equal_approx(rex.visual.scale.x, 0.4), "Current World streaming preserves 40% Mini Rex proportions")
	check(is_instance_valid(rex.visual) and is_instance_valid(rex.visual.animator), "Current World streams the Mini Rex animated T. rex mesh")
	check(world.enemies.has(rex) and rex.enemy_id == "mini_rex_m36_isolated_test", "Current World tracks the test enemy separately from campaign spawns")

	rex.take_damage(5.0, false)
	check(is_equal_approx(rex.health, 40.0) and not rex.dead, "Current World hit/damage callbacks reduce Mini Rex health correctly")
	check(world.in_combat(), "Current World combat detection recognizes an engaged Mini Rex")
	rex.take_damage(999.0, false)
	check(rex.dead and not world.in_combat(), "Mini Rex defeat ends the current combat encounter")
	check(int(world.fstate.frontier) == previous_stage + 1, "Current World's stage-completion callback handles Mini Rex defeat")
	check(world.testing and int(world.snapshot().get("version", -1)) == before_version, "Test preserves M36 campaign schema and disables save writes")

	M24Music.stop_for_exit()
	world.queue_free()
	await get_tree().process_frame
	if failures.is_empty():
		print("[Primalbound World] MINI REX M36 INTEGRATION PASS: %d checks / live World scene, collision, streamed art, combat and stage completion" % checks)
		get_tree().quit(0)
	else:
		printerr("[Primalbound World] MINI REX M36 INTEGRATION FAIL: %d of %d checks" % [failures.size(), checks])
		get_tree().quit(1)

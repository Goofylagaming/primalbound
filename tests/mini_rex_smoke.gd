extends Node
## Standalone, save-free Godot smoke test for the unplaced Mini Rex prototype.
## Run: godot --headless --path . -- --mini-rex-test

const EXPECTED_SIZE := 0.4
var checks := 0
var failures: Array[String] = []

func _ready() -> void:
	call_deferred("_run")

func check(condition: bool, title: String) -> void:
	checks += 1
	if not condition:
		failures.append(title)
		push_error("FAIL: " + title)

func find_collision(actor: Node3D) -> CollisionShape3D:
	for child in actor.get_children():
		if child is CollisionShape3D:
			return child as CollisionShape3D
	return null

func has_combat_clips(visual: ActorVisual) -> bool:
	if not is_instance_valid(visual) or not is_instance_valid(visual.animator):
		return false
	for state in ["idle", "walk", "run", "attack", "death"]:
		if not visual.clips.has(state):
			return false
		if not visual.animator.has_animation(str(visual.clips.get(state, ""))):
			return false
	return true

func _run() -> void:
	await get_tree().process_frame
	var original_streaming: bool = M35AssetStreamer.enabled
	M35AssetStreamer.enabled = false
	var packed := load("res://scenes/mini_rex_enemy.tscn") as PackedScene
	check(packed != null, "Mini Rex scene parses and loads")
	check(ResourceLoader.exists("res://assets/models/Trex.fbx"), "licensed Quaternius T. rex asset exists")
	if packed == null:
		M35AssetStreamer.enabled = original_streaming
		get_tree().quit(1)
		return

	var alpha := WildEnemy.new()
	alpha.boss = true
	add_child(alpha)
	var rex := packed.instantiate() as MiniRexEnemy
	check(rex != null, "Mini Rex instantiates as the expected enemy class")
	if rex == null:
		M35AssetStreamer.enabled = original_streaming
		get_tree().quit(1)
		return
	rex.instance_enemy_id = "mini_rex_direct_smoke"
	add_child(rex)
	await get_tree().process_frame

	check(rex is FrontierEnemy and not rex.boss and rex.max_health == 40.0, "Mini Rex has current World enemy health and no Alpha boss logic")
	check(rex.enemy_id == "mini_rex_direct_smoke" and rex.display_name == "Mini Rex", "Mini Rex has a separate persistent enemy ID")
	check(is_instance_valid(rex.visual) and rex.visual.kind == "alpha", "Mini Rex reuses the existing T. rex visual role")
	check(is_equal_approx(rex.visual.scale.x, EXPECTED_SIZE) and is_equal_approx(rex.visual.scale.y, EXPECTED_SIZE), "Mini Rex visual is 40% of the Alpha")
	check(has_combat_clips(rex.visual), "Mini Rex has imported rig and idle/walk/run/attack/death animations")

	var collider := find_collision(rex)
	var capsule: CapsuleShape3D = null
	if collider != null:
		capsule = collider.shape as CapsuleShape3D
	check(capsule != null, "Mini Rex has a capsule collider")
	if capsule != null:
		check(is_equal_approx(capsule.radius, 0.75 * EXPECTED_SIZE), "Mini Rex collision radius follows its visual scale")
		check(is_equal_approx(capsule.height, 2.4 * EXPECTED_SIZE) and is_equal_approx(collider.position.y, 1.2 * EXPECTED_SIZE), "Mini Rex collision height is reduced and grounded")

	if has_combat_clips(rex.visual):
		rex.visual.action("attack", 0.8)
		check(rex.visual.current_state == "attack", "Mini Rex attack animation can trigger")
		rex.visual.set_dead(true)
		check(rex.visual.dead and rex.visual.current_state == "death", "Mini Rex death animation can trigger")
		rex.visual.set_dead(false)
		check(not rex.visual.dead and rex.visual.current_state == "idle", "Mini Rex can return to idle without affecting enemy state")

	var alpha_collision := find_collision(alpha)
	var alpha_capsule: CapsuleShape3D = null
	if alpha_collision != null:
		alpha_capsule = alpha_collision.shape as CapsuleShape3D
	check(alpha.boss and alpha.max_health == 145.0, "Original Alpha boss stats are unchanged")
	check(alpha_capsule != null and is_equal_approx(alpha_capsule.radius, 0.75) and is_equal_approx(alpha_capsule.height, 2.4), "Original Alpha collision remains full size")
	check(is_instance_valid(alpha.visual) and is_equal_approx(alpha.visual.scale.x, 1.0) and has_combat_clips(alpha.visual), "Original Alpha T. rex model and animations are unchanged")

	# M35 asynchronous model streaming must preserve the parent ActorVisual scale.
	M35AssetStreamer.enabled = true
	var streamed := packed.instantiate() as MiniRexEnemy
	streamed.instance_enemy_id = "mini_rex_streamed_smoke"
	add_child(streamed)
	for _i in range(360):
		if is_instance_valid(streamed.visual) and is_instance_valid(streamed.visual.animator):
			break
		await get_tree().process_frame
	check(is_instance_valid(streamed.visual) and is_equal_approx(streamed.visual.scale.x, EXPECTED_SIZE), "Streamed Mini Rex keeps its 40% size")
	check(has_combat_clips(streamed.visual), "Streamed Mini Rex swaps its fallback for the animated T. rex model")
	check(streamed.enemy_id != rex.enemy_id, "Separate Mini Rex placements can have distinct defeat IDs")

	M35AssetStreamer.enabled = original_streaming
	alpha.queue_free()
	rex.queue_free()
	streamed.queue_free()
	await get_tree().process_frame
	if failures.is_empty():
		print("[Primalbound World] MINI REX PASS: %d checks / direct and streamed rig, combat clips, collision, Alpha regression" % checks)
		get_tree().quit(0)
	else:
		printerr("[Primalbound World] MINI REX FAIL: %d of %d checks" % [failures.size(), checks])
		get_tree().quit(1)

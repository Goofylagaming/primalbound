extends Node

var checks := 0
var failures: Array[String] = []
var world: M35World

func check(ok: bool, message: String) -> void:
	checks += 1
	if not ok:
		failures.append(message)
		push_error("FAIL: " + message)

func _ready() -> void:
	call_deferred("run")

func run() -> void:
	var startup_started := Time.get_ticks_msec()
	check(M35Preferences.set_graphics_preset("low"), "the performance smoke applies Low before creating the world")
	check(M35Preferences.settings.graphics_preset == "low", "the saved runtime preset is Low")
	check(M35Preferences.settings.fps_cap == 30 and Engine.max_fps == 30, "Low applies its 30 FPS cap")
	check(M35Preferences.settings.shadow_quality == "low" and M35Preferences.settings.effect_quality == "low" and M35Preferences.settings.model_quality == "low", "Low applies the reduced shadow, effect and model settings")
	var scale_value: Variant = get_tree().root.get("scaling_3d_scale")
	check((scale_value is int or scale_value is float) and is_equal_approx(float(scale_value), 0.72), "Low applies the 72 percent 3D render scale")
	world = load("res://scenes/m35.tscn").instantiate() as M35World
	add_child(world)
	for _index in 900:
		await get_tree().physics_frame
		if world.ready_for_play:
			break
	var startup_ms := Time.get_ticks_msec() - startup_started
	check(world.ready_for_play and world.fstate is M33State and world.hud is M35HUD, "the schema-330 Mosswatch scene becomes ready under the Low preset")
	check(startup_ms < 10000, "Low-preset world startup stays under the 10-second guard")
	if not world.ready_for_play:
		get_tree().quit(1)
		return
	var memory_bytes := OS.get_static_memory_usage()
	if memory_bytes > 0:
		check(memory_bytes < 512 * 1024 * 1024, "reported Godot static memory stays inside the 512 MiB budget")
	else:
		print("[Primalbound World] M36.2 Godot static-memory counter unavailable; the verifier will measure the Windows process working set")
	check(world.snapshot().version == M33Save.M33_VERSION, "the performance smoke leaves campaign schema 330 unchanged")
	print("[Primalbound World] M36.2 PERFORMANCE HOLD: preset=low / scene readiness=%d ms / Godot static memory=%d bytes" % [startup_ms, memory_bytes])
	var hold_until_ms := Time.get_ticks_msec() + 6000
	while Time.get_ticks_msec() < hold_until_ms:
		await get_tree().process_frame
	for _index in 2:
		await get_tree().physics_frame
	M24Music.stop_for_exit()
	world.queue_free()
	for _index in 2:
		await get_tree().physics_frame
	print("[Primalbound World] M36.2 PERFORMANCE TEST PASS: %d checks / Low preset and loaded-scene smoke" % checks if failures.is_empty() else "FAIL: M36.2 performance / %d failures" % failures.size())
	get_tree().quit(1 if not failures.is_empty() else 0)

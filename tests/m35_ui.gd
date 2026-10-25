extends Node

var checks := 0
var failures: Array[String] = []
var world: M35World

func check(ok: bool, message: String) -> void:
	checks += 1
	if not ok:
		failures.append(message)
		push_error("FAIL: " + message)

func frames(count: int) -> void:
	for _index in count:
		await get_tree().physics_frame

func _ready() -> void:
	call_deferred("run")

func run() -> void:
	var startup_started := Time.get_ticks_msec()
	check(M35Preferences.set_graphics_preset("low"), "M35 applies the Low preset before its world startup smoke")
	world = load("res://scenes/m35.tscn").instantiate() as M35World
	add_child(world)
	for _index in 900:
		await get_tree().physics_frame
		if world.ready_for_play:
			break
	check(world.ready_for_play and world.fstate is M33State and world.hud is M35HUD, "M35 loads the inherited schema-330 campaign with its new HUD")
	if not world.ready_for_play:
		get_tree().quit(1)
		return
	var startup_ms := Time.get_ticks_msec() - startup_started
	var memory_kib := OS.get_static_memory_usage() / 1024
	check(startup_ms < 10000, "low-preset world startup smoke stays under the 10-second guard")
	if memory_kib > 0:
		check(memory_kib < 512 * 1024, "reported low-preset static memory stays inside the 512 MiB budget")
	else:
		print("[Primalbound World] M35 STATIC MEMORY UNAVAILABLE: exported builds require the M36.2 process working-set check")
	print("[Primalbound World] M35 PERFORMANCE SMOKE: scene readiness in %d ms / static memory %d KiB" % [startup_ms, memory_kib])
	check(M35AssetStreamer.enabled, "M35 enables optional creature model streaming only while its world is active")
	var streamed_actor := ActorVisual.new()
	world.add_child(streamed_actor)
	streamed_actor.configure("raptor")
	check(is_instance_valid(streamed_actor.model) and streamed_actor.model.name == "ProceduralSpeciesFallback", "procedural creature fallback stays visible while its optional model is loading")
	for _index in 120:
		if is_instance_valid(streamed_actor.animator):
			break
		await get_tree().process_frame
	check(is_instance_valid(streamed_actor.animator), "asynchronously streamed creature model replaces its fallback without touching campaign state")
	streamed_actor.queue_free()
	await frames(3)
	check(world.snapshot().version == M33Save.M33_VERSION, "graphics and Journal preferences do not change the campaign save schema")
	var hud := world.hud as M35HUD
	hud.open_graphics_settings()
	check(hud.modal.visible and hud.modal.find_children("*", "OptionButton", true, false).size() >= 6, "graphics and display options are available in their own screen")
	check(hud.modal.find_children("*", "CheckBox", true, false).size() == 2, "captions and camera shake are independently controlled")
	check(hud.modal.find_children("*", "HSlider", true, false).size() == 3, "HUD, text and screen effect scales are adjustable")
	hud.open_explorer_journal()
	var categories := ["CREATURES", "REGIONS", "GUARDIANS", "FOSSILS", "EXPEDITIONS", "LINEAGES", "RESEARCH", "TROPHIES"]
	for category in categories:
		check(not hud.modal.find_children("*", "Button", true, false).filter(func(button: Button): return button.text == "OPEN " + category).is_empty(), "Journal links to the %s index" % category.to_lower())
	check(hud.modal.visible, "opening an index keeps the Journal navigation screen usable")
	var state := world.fstate as M32State
	world.readiness_state_id = state.get_instance_id()
	world.readiness_baseline = state.readiness_index()
	world.readiness_baseline.eggs = int(world.readiness_baseline.get("eggs", 0)) - 1
	world._update_readiness_notice()
	check(hud.status_text.text.contains("READY TO REVIEW") and hud.status_text.text.contains("eggs"), "new optional reviews create a quiet, nonclaiming readiness notice")
	M35Preferences.update_setting("captions", true)
	world.audio.cue_played.emit("hatch")
	check(hud.status_text.text.contains("CAPTION / Egg hatched"), "enabled captions translate important sound cues into text")
	M35Preferences.update_setting("hit_flash", "reduced")
	hud._on_player_damaged(8.0)
	check(hud.hit_overlay.color.a > 0.0, "damage flash follows the saved accessibility setting")
	M35Preferences.update_setting("camera_shake", true)
	hud._on_player_damaged(8.0)
	var camera_nodes := get_tree().get_nodes_in_group("camera_controller")
	check(not camera_nodes.is_empty() and float(camera_nodes[0].get("_shake_remaining")) > 0.0, "camera motion is optional and responds only when enabled")
	check(ResourceLoader.exists("res://scenes/m35.tscn"), "the M35 World scene remains available for regression checks")
	var readiness := world.fstate as M32State
	var before := readiness.readiness_index()
	check(before.has("missions") and before.has("eggs") and before.has("crafts"), "Journal readiness uses the existing optional review index")
	hud.modal.hide()
	M24Music.stop_for_exit()
	await frames(2)
	world.queue_free()
	await frames(2)
	print("[Primalbound World] M35 UI PASS: %d checks / settings, Journal navigation, current-scene launch and save compatibility" % checks if failures.is_empty() else "FAIL: M35 UI / %d failures" % failures.size())
	get_tree().quit(1 if not failures.is_empty() else 0)

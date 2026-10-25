extends Node

var checks := 0
var failures: Array[String] = []

func check(ok: bool, message: String) -> void:
	checks += 1
	if not ok:
		failures.append(message)
		push_error("FAIL: " + message)

func _ready() -> void:
	call_deferred("run")

func run() -> void:
	var world := load("res://scenes/m36_world.tscn").instantiate() as M36World
	world.testing = true
	add_child(world)
	for _frame in 900:
		await get_tree().physics_frame
		if world.ready_for_play:
			break
	check(world.ready_for_play and world.fstate is GrowthState, "M36.1 loads the existing schema-330 campaign and growth state")
	if not world.ready_for_play:
		print("[Primalbound World] M36.1 UI FAIL: world did not become ready")
		get_tree().quit(1)
		return

	var state := world.fstate as GrowthState
	state.creatures = CompanionPartyState.legacy_records(["ember", "cinder"], {})
	state.active_party = ["ember"]
	state._sync_legacy_mirrors()
	var ember: Dictionary = state.creatures["ember"].duplicate(true)
	ember.growth = 42
	state.creatures["ember"] = ember
	var cinder: Dictionary = state.creatures["cinder"].duplicate(true)
	cinder.growth = 75
	cinder.prime = true
	state.creatures["cinder"] = cinder
	state.growth_training_xp["ember"] = 40
	var companions_before := state.creatures.duplicate(true)
	var training_before := state.growth_training_xp.duplicate(true)
	var hud := world.hud as M36HUD
	var current_release := str(ProjectSettings.get_setting("application/config/version")).trim_prefix("0.")
	var has_point_release_title := false
	for label in hud.root_control.find_children("*", "Label", true, false):
		if str((label as Label).text) == "PRIMALBOUND / M" + current_release:
			has_point_release_title = true
	check(has_point_release_title, "the active World scene identifies the current point release")
	hud.open_field_guide()
	var guide_text: Array[String] = []
	for label in hud.modal.find_children("*", "Label", true, false):
		guide_text.append(str((label as Label).text))
	var ember_line := false
	for line in guide_text:
		if line.contains("Ember") and line.contains("42%") and line.contains("Vital Endurance (45%)") and line.contains("training 40/940 XP"):
			ember_line = true
	check(ember_line, "Field Guide shows a companion's growth, next milestone and earned training XP")
	check(state.creatures == companions_before and state.growth_training_xp == training_before, "opening the Field Guide leaves companion growth and training progress unchanged")
	hud.open_species("tyrannosaurus")
	var species_text: Array[String] = []
	for label in hud.modal.find_children("*", "Label", true, false):
		species_text.append(str((label as Label).text))
	var cinder_line := false
	for line in species_text:
		if line.contains("Cinder") and line.contains("Apex Reflexes (85%)") and line.contains("Prime: awakened"):
			cinder_line = true
	check(cinder_line, "species research shows the matching companion's next milestone and Prime state")

	state.frontier = 1
	state.mission_lodge.completed_total = 4
	state.mission_lodge.route_completions["fernwood"] = 4
	world._refresh_facility_visuals()
	await get_tree().process_frame
	var fernwood_index := world.lodge_art.trophy_route_ids.find("fernwood")
	check(fernwood_index < 0 or not world.lodge_art.trophy_displays[fernwood_index].visible, "ordinary completions do not create a Lodge mastery trophy")
	world.player.global_position = world.lodge_point.global_position
	var quote := state.quote_mission("fernwood", ["cinder"])
	check(bool(quote.get("ok", false)), "a reserve crew can dispatch the first Lodge route")
	if bool(quote.get("ok", false)):
		var dispatched := world.lodge_action("dispatch", "fernwood", ["cinder"], str(quote.token))
		check(bool(dispatched.get("ok", false)), "Lodge accepts the reviewed mission dispatch")
		if bool(dispatched.get("ok", false)):
			var job: Dictionary = dispatched.job
			state.mission_lodge.last_clock_ms = float(job.ready_at)
			var collect_token := state.mission_job_token(job)
			var collected := world.lodge_action("collect", str(job.id), [], collect_token)
			check(bool(collected.get("ok", false)) and int(state.mission_mastery("fernwood").rank) == 1, "collection at the fifth completion awards rank I mastery")
			await get_tree().process_frame
			fernwood_index = world.lodge_art.trophy_route_ids.find("fernwood")
			check(fernwood_index >= 0 and world.lodge_art.trophy_displays[fernwood_index].visible and str(world.lodge_art.trophy_labels[fernwood_index].text).ends_with("RANK I"), "successful collection refreshes the physical Lodge display immediately")

	print("[Primalbound World] M36.1 UI PASS: %d checks / Field Guide progress and live Lodge mastery" % checks if failures.is_empty() else "FAIL: M36.1 UI / %d failures" % failures.size())
	M24Music.stop_for_exit()
	world.queue_free()
	await get_tree().process_frame
	get_tree().quit(1 if not failures.is_empty() else 0)

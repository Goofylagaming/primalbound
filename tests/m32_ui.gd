extends Node

var checks := 0
var failures: Array[String] = []
var world: M32World

func check(ok: bool, message: String) -> void:
	checks += 1
	if not ok:
		failures.append(message)
		push_error("FAIL: " + message)

func frames(count: int) -> void:
	for _index in count:
		await get_tree().physics_frame

func modal_copy() -> String:
	var copy := ""
	for node in world.hud.modal.find_children("*", "Label", true, false):
		copy += (node as Label).text + "\n"
	for node in world.hud.modal.find_children("*", "Button", true, false):
		copy += (node as Button).text + "\n"
	return copy

func _ready() -> void:
	call_deferred("run")

func run() -> void:
	world = load("res://scenes/m32.tscn").instantiate() as M32World
	add_child(world)
	for _index in 900:
		await get_tree().physics_frame
		if world.ready_for_play:
			break
	check(world.ready_for_play and world.fstate is M32State and world.hud is M32HUD, "M32 scene reaches Mosswatch with its new state and HUD")
	if not world.ready_for_play:
		get_tree().quit(1)
		return
	check(M32Save.valid(world.snapshot()), "M32 world snapshot validates schema 320")
	check(is_instance_valid(world.event_point) and world.event_point.event_map_id == 0, "visited Mosswatch map shows its deterministic regional-event marker")
	world.hud.open_regional_event(0)
	check(world.hud.modal.visible and modal_copy().contains(str(M32Catalog.event_for_map(0).name)) and modal_copy().contains("REWARD PREVIEW"), "regional event screen shows its identity and reward before resolution")
	world.hud.open_readiness_journal()
	check(world.hud.modal.visible and modal_copy().contains("READY TO REVIEW") and modal_copy().contains("VISITED MAP EVENTS"), "Journal opens an indexed readiness and event view from anywhere")
	world.player.global_position = world.lodge_point.global_position
	await frames(2)
	world.hud.open_mission_lodge()
	check(modal_copy().contains("40 Bones") and modal_copy().contains("reserve companions") and modal_copy().contains("APPLY TEAM"), "Lodge explains the first Bones route and how to free a reserve companion")
	world.player.global_position = world.armoury_point.global_position
	await frames(2)
	world.hud.open_companion_party()
	check(modal_copy().contains("reserve for Bones missions") and modal_copy().contains("APPLY TEAM"), "party screen explains how an off-team companion becomes a mission reserve")
	world.player.global_position = world.lodge_point.global_position
	await frames(2)
	world.hud.open_operation_board()
	check(world.hud.modal.visible and modal_copy().contains("EXPEDITION OPERATIONS / MOSSWATCH") and modal_copy().contains("SEEDED ROUTE") and modal_copy().contains("DISPATCH ACTIVE OPERATION"), "physical Lodge screen reviews destination, operation and frozen rewards")
	var quote := world.m32_state().operation_quote(0, "survey", -1, "none", false)
	var started := world.start_operation(0, "survey", -1, "none", false, str(quote.token))
	check(bool(started.get("ok", false)) and is_instance_valid(world.operation_point), "dispatch creates an active operation marker at its saved destination")
	if bool(started.get("ok", false)):
		world.player.global_position = world.operation_point.global_position
		await frames(2)
		world.hud.open_operation_node()
		var first_objective: String = str(world.m32_state().m32_meta.active_operation.nodes[0].name)
		check(world.hud.modal.visible and modal_copy().contains(first_objective) and modal_copy().contains("COMPLETE FIELD OBJECTIVE"), "field marker shows the current active objective")
		check(bool(world.operation_advance().get("ok", false)), "field objective can be resolved only at its physical marker")
		world.player.global_position = world.operation_point.global_position
		await frames(2)
		check(world.begin_operation_encounter(), "operation encounter spawns a local threat instead of resolving as a timer")
		await frames(3)
		var enemy: M32OperationEnemy
		for candidate in world.enemies:
			if candidate is M32OperationEnemy and not candidate.dead:
				enemy = candidate
				break
		check(is_instance_valid(enemy), "operation threat is present in the map combat scene")
		if is_instance_valid(enemy):
			enemy.take_damage(10000.0, true)
			await frames(2)
			check(int(world.m32_state().m32_meta.active_operation.step) == 2, "only defeating the operation threat advances its combat node")
		world.player.global_position = world.operation_point.global_position
		await frames(2)
		check(bool(world.operation_advance().get("ok", false)), "recovery objective advances at its new field marker")
		var active: Dictionary = world.m32_state().m32_meta.active_operation
		world.player.global_position = world.operation_point.global_position
		await frames(2)
		check(int(active.step) == 3 and bool(world.continue_operation(str(active.id), 3).get("ok", false)), "the route presents an explicit, saved continue choice after three objectives")
		world.player.global_position = world.operation_point.global_position
		await frames(2)
		check(bool(world.operation_advance().get("ok", false)), "deep route's additional recovery node is active play")
		world.player.global_position = world.operation_point.global_position
		await frames(2)
		check(world.begin_operation_encounter(), "deep route has a final encounter node")
		await frames(3)
		var final_enemy: M32OperationEnemy
		for candidate in world.enemies:
			if candidate is M32OperationEnemy and not candidate.dead:
				final_enemy = candidate
				break
		check(is_instance_valid(final_enemy), "deep-route threat is staged in the physical region")
		if is_instance_valid(final_enemy):
			final_enemy.take_damage(10000.0, true)
			await frames(2)
			active = world.m32_state().m32_meta.active_operation
			check(int(active.step) == 5, "final encounter completes all five operation objectives")
			world.player.global_position = world.operation_point.global_position
			await frames(2)
			var extracted := world.extract_operation(str(active.id), 5)
			check(bool(extracted.get("ok", false)) and world.m32_state().m32_meta.active_operation.is_empty(), "physical extraction grants the reviewed operation reward")
	world.hud.open_readiness_journal()
	check(modal_copy().contains("OPEN OPERATIONS BOARD"), "the status index links back to Lodge dispatch when nearby")
	M24Music.stop_for_exit()
	await frames(2)
	var soundtrack_stopped := true
	for player in M24Music.players:
		soundtrack_stopped = soundtrack_stopped and not player.playing and player.stream == null
	check(soundtrack_stopped, "music releases its streams before a clean M32 UI-test shutdown")
	print("[Primalbound World] M32 UI PASS: %d checks / Lodge dispatch, regional events, physical operation nodes and readiness journal" % checks if failures.is_empty() else "FAIL: M32 UI / %d failures" % failures.size())
	get_tree().quit(1 if not failures.is_empty() else 0)

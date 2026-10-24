extends Node

var checks := 0
var failures: Array[String] = []
var world: M31World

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
	M31Controls.reset_defaults()
	call_deferred("run")

func run() -> void:
	world = load("res://scenes/m31.tscn").instantiate() as M31World
	add_child(world)
	for _index in 900:
		await get_tree().physics_frame
		if world.ready_for_play:
			break
	check(world.ready_for_play, "M31 scene reaches Mosswatch")
	if not world.ready_for_play:
		get_tree().quit(1)
		return
	check(world.fstate is M31State and world.hud is M31HUD, "M31 state and milestone UI are active")
	check(M31Save.valid(world.snapshot()), "M31 snapshot validates schema 310")
	check(is_instance_valid(world.hud.pause_panel), "pause menu is available")
	var profile := world.m31_state().profile()
	profile.name = "UI Explorer"
	profile.hair = "swept"
	profile.hair_color = "blond"
	var saved := world.save_explorer_profile(profile)
	check(bool(saved.get("ok", false)) and world.m31_state().profile().name == "UI Explorer", "profile editor saves the explorer name and appearance")
	var visual := world.player._visual_root as GearVisual
	check(is_instance_valid(visual) and str(visual.explorer_profile.get("hair", "")) == "swept", "appearance choices reach the visible explorer model")
	var state := world.m31_state()
	var gear_before := state.gear.duplicate(true)
	var ranged_review := state.class_loadout_quote("ranged")
	var ranged_apply := world.apply_class_loadout("ranged", str(ranged_review.get("token", "")))
	check(bool(ranged_apply.get("ok", false)) and state.actual_class() == "ranged" and state.gear == gear_before, "applying an owned class preset changes the equipped class without moving or creating gear")
	var reed_count := state.owned("r01_reed")
	state.gear.erase("r01_reed")
	var missing_review := state.class_loadout_quote("ranged")
	var missing_apply := world.apply_class_loadout("ranged", str(missing_review.get("token", "")))
	check(not bool(missing_review.get("ok", false)) and not bool(missing_apply.get("ok", false)) and state.actual_class() == "ranged", "a missing preset item prevents application without replacing current equipment")
	state.gear["r01_reed"] = reed_count
	world.hud.open_identity()
	check(world.hud.modal.visible and modal_copy().contains("EXPLORER PROFILE & CLASS LOADOUTS") and modal_copy().contains("APPLY MELEE"), "pause-menu identity screen presents profile and class presets")
	world.hud._close_modal_to_pause()
	world.hud.open_controls()
	check(world.hud.modal.visible and modal_copy().contains("KEYBOARD CONTROLS") and modal_copy().contains("Move forward"), "pause-menu controls screen exposes remappable actions")
	world.hud._close_controls()
	if is_instance_valid(world.armoury_point):
		world.player.global_position = world.armoury_point.global_position
		await frames(2)
	world.hud.open_companion_party()
	await frames(1)
	var roster := world.hud.modal.find_child("CompanionRoster", true, false) as VBoxContainer
	check(world.hud.modal.visible and is_instance_valid(roster) and roster.get_child_count() > 0, "companion roster opens with its filtering controls")
	M24Music.stop_for_exit()
	await frames(2)
	var soundtrack_stopped := true
	for player in M24Music.players:
		soundtrack_stopped = soundtrack_stopped and not player.playing and player.stream == null
	check(soundtrack_stopped, "soundtrack players release their streams before a clean quit")
	print("[Primalbound World] M31 UI PASS: %d checks / profile, controls, companion roster and soundtrack shutdown" % checks if failures.is_empty() else "FAIL: M31 UI / %d failures" % failures.size())
	get_tree().quit(1 if not failures.is_empty() else 0)

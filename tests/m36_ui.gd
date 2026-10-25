extends Node

var checks := 0
var failures: Array[String] = []

func check(ok: bool, message: String) -> void:
	checks += 1
	if not ok:
		failures.append(message)
		push_error("FAIL: " + message)

func _ready() -> void:
	var entry := load("res://scenes/m36.tscn").instantiate() as Control
	add_child(entry)
	await get_tree().process_frame
	check(entry.find_child("M36ProfilePicker", true, false) is OptionButton, "the profile gate exposes one clear local profile selector")
	var buttons := entry.find_children("*", "Button", true, false)
	check(buttons.filter(func(button: Button): return button.text == "PLAY OFFLINE").size() == 1, "offline play is available without an account")
	check(buttons.filter(func(button: Button): return button.text == "EXPORT BACKUP").size() == 1 and buttons.filter(func(button: Button): return button.text == "IMPORT BACKUP").size() == 1, "the profile gate exposes standalone backup export and import")
	check(buttons.filter(func(button: Button): return button.text == "SIGN IN / CREATE ACCOUNT").size() == 1, "cloud accounts remain optional at the profile gate")
	check(entry.find_children("*", "LineEdit", true, false).size() >= 3, "profile and account details have separate fields")
	var launcher := load("res://scripts/launcher/launcher.gd").new() as PrimalboundLauncher
	var current_scene := launcher.current_game_scene()
	check(current_scene != null and current_scene.resource_path == "res://scenes/m36.tscn", "Play Current Version starts the M36 profile gate")
	launcher.free()
	var selected_profile_id := M36Profiles.active_profile_id
	M36CloudClient.user_id = "test-cloud-user"
	M36CloudClient.username = "TestAccount"
	check(entry._link_empty_cloud_profile(selected_profile_id), "a new cloud account can link to an empty local profile without creating a remote save")
	var linked_profile := M36Profiles.active_profile()
	check(str(linked_profile.get("cloud_user_id", "")) == "test-cloud-user" and int(linked_profile.get("cloud_revision", -1)) == 0, "the empty cloud link starts at revision zero for the first explicit sync")
	M36Profiles.unlink_account(selected_profile_id)
	M36CloudClient.clear_session()
	entry.queue_free()
	await get_tree().process_frame
	var world := load("res://scenes/m36_world.tscn").instantiate() as M36World
	world.testing = true
	add_child(world)
	for _frame in 900:
		await get_tree().physics_frame
		if world.ready_for_play:
			break
	check(world.ready_for_play and world.hud is M36HUD, "M36 gameplay starts with the account and recovery controls")
	if world.ready_for_play:
		var hud := world.hud as M36HUD
		check(hud.pause_menu.find_children("*", "Button", true, false).filter(func(button: Button): return button.text == "ACCOUNT & SAVE RECOVERY").size() == 1, "the pause menu can reopen profile status and local recovery tools")
		hud.open_account_recovery()
		check(hud.modal.visible and hud.modal.find_children("*", "Button", true, false).filter(func(button: Button): return button.text == "EXPORT JSON BACKUP").size() == 1, "local backup export is available from in-game recovery")
		check(hud.modal.find_children("*", "Button", true, false).filter(func(button: Button): return button.text == "SYNC LOCAL SAVE TO CLOUD").is_empty(), "cloud sync stays hidden while signed out")
		check(world.snapshot().version == M33Save.M33_VERSION, "M36 UI does not alter the inherited M33 campaign save schema")
		M24Music.stop_for_exit()
		world.queue_free()
	await get_tree().process_frame
	print("[Primalbound World] M36 UI %s: %d checks / offline profile selection, backup and account recovery" % ["PASS" if failures.is_empty() else "FAIL", checks])
	get_tree().quit(1 if not failures.is_empty() else 0)

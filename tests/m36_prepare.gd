extends Node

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
	if not world.ready_for_play:
		push_error("FAIL: M36 reload fixture world did not become ready")
		get_tree().quit(1)
		return
	M36Profiles.profiles = [M36Profiles._record("local-main", "Local Profile"), M36Profiles._record("m36-reload-profile", "Reload Test")]
	M36Profiles.active_profile_id = "m36-reload-profile"
	if not M36Profiles._save_catalog():
		push_error("FAIL: M36 profile catalog fixture could not be saved")
		get_tree().quit(1)
		return
	var store := M36Save.new()
	if not store.write_profile("m36-reload-profile", world.snapshot(), M36Profiles.profile_path("m36-reload-profile")):
		push_error("FAIL: M36 reload fixture save could not be written: " + store.last_error)
		get_tree().quit(1)
		return
	print("[Primalbound World] M36 SEPARATE-PROCESS PREPARE PASS")
	M24Music.stop_for_exit()
	get_tree().quit(0)

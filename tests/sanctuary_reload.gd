extends Node

func _ready() -> void:
	call_deferred("run")

func run() -> void:
	var path := "user://m5_roundtrip_test.json"
	var store := SanctuarySave.new()
	var data := store.load_save(path)
	if data.is_empty():
		push_error("SANCTUARY PERSISTENCE FAIL: checkpoint missing")
		get_tree().quit(1)
		return
	var world: Node = load("res://scenes/frontier.tscn").instantiate()
	add_child(world)
	while not world.ready_for_play:
		await get_tree().physics_frame
	var ok: bool = world.apply_snapshot(data)
	while world.transitioning:
		await get_tree().physics_frame
	for _i in range(5):
		await get_tree().physics_frame
	ok = (
		ok
		and world.region == 2
		and world.fstate is SanctuaryState
		and world.fstate.active_companion == "cinder"
		and world.fstate.unlocked_companions.size() == 3
		and int(world.fstate.companion_xp.cinder) > 0
		and world.companion is RosterCompanionController
		and world.companion.companion_id == "cinder"
		and world.companion._visual_root.kind == "alpha"
	)
	for suffix in ["", ".bak", ".tmp"]:
		if FileAccess.file_exists(path + suffix):
			DirAccess.remove_absolute(ProjectSettings.globalize_path(path + suffix))
	if ok:
		print("[Primalbound World] SANCTUARY PERSISTENCE PASS: roster, active model and companion XP survive a new process")
	else:
		push_error("SANCTUARY PERSISTENCE FAIL: state mismatch")
	get_tree().quit(0 if ok else 1)

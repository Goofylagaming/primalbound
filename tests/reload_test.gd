extends Node
func _ready() -> void:
	call_deferred("run")
func run() -> void:
	var store := SaveStore.new()
	var path := "user://m2_roundtrip_test.json"
	var data := store.load_save(path)
	if data.is_empty():
		push_error("PERSISTENCE FAIL: first process checkpoint missing")
		get_tree().quit(1)
		return
	var world: Node = load("res://scenes/main.tscn").instantiate()
	add_child(world)
	await get_tree().physics_frame
	var ok: bool = world.apply_snapshot(data) and world.state.quest == 5 and world.state.spear and world.state.count("Amber Seal") == 1 and world.state.bond_xp == 112 and world.enemies[2].dead
	for suffix in ["",".bak",".tmp"]:
		if FileAccess.file_exists(path+suffix):
			DirAccess.remove_absolute(ProjectSettings.globalize_path(path+suffix))
	if ok:
		print("[Primalbound World] PERSISTENCE PASS: completed adventure reloaded in a second process")
	else:
		push_error("PERSISTENCE FAIL: checkpoint did not restore expected completed adventure")
	get_tree().quit(0 if ok else 1)

extends Node
func _ready() -> void: call_deferred("run")
func run() -> void:
	var path:="user://m8_roundtrip_test.json"
	var store:=SquadSave.new()
	var data:=store.load_save(path)
	if not SquadSave.valid(data):
		push_error("FAIL: M8 reload fixture absent or invalid");get_tree().quit(1);return
	var world: Node=load("res://scenes/squad.tscn").instantiate();add_child(world)
	for _i in range(700):
		await get_tree().physics_frame
		if world.ready_for_play: break
	var ok: bool=world.ready_for_play and world.testing and world.apply_snapshot(data)
	for _i in range(700):
		await get_tree().physics_frame
		if not world.transitioning: break
	ok=ok and world.tier==10 and world.region==19 and world.fstate.frontier==2
	ok=ok and world.fstate.companion_mode=="passive" and world.fstate.favourites==["scout_spear"]
	ok=ok and float(world.fstate.skill_cooldowns.ember)>8 and float(world.fstate.skill_cooldowns.ember)<=float(data.state.skill_cooldowns.ember)
	ok=ok and world.fstate.loadout==data.state.loadout and world.companion.companion_id=="ember"
	world.free()
	for suffix in ["",".bak",".tmp"]:
		if FileAccess.file_exists(path+suffix): DirAccess.remove_absolute(ProjectSettings.globalize_path(path+suffix))
	if ok: print("[Primalbound World] SQUAD PERSISTENCE PASS: commands, cooldowns, favourite gear and Tier 10 survive a new process")
	else: push_error("FAIL: M8 separate-process checkpoint mismatch")
	get_tree().quit(0 if ok else 1)

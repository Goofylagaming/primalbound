extends Node
func _ready() -> void: call_deferred("run")
func run() -> void:
	var store:=RidingSave.new()
	var path:="user://m9_roundtrip_test.json"
	var data:=store.load_save(path)
	if not RidingSave.valid(data): push_error("FAIL: M9 reload fixture absent or invalid");get_tree().quit(1);return
	var world: Node=load("res://scenes/riding.tscn").instantiate();add_child(world)
	for _i in range(700):
		await get_tree().physics_frame
		if world.ready_for_play: break
	var ok: bool=world.ready_for_play and world.testing and world.apply_snapshot(data)
	for _i in range(700):
		await get_tree().physics_frame
		if not world.transitioning: break
	ok=ok and world.tier==10 and world.region==19 and world.fstate.frontier==1
	ok=ok and not world.is_riding() and world.player.collision_layer==4
	ok=ok and world.fstate.loose_saddles==0 and world.fstate.saddled_companions==["ember"]
	ok=ok and world.companion.saddle_root.visible and world.fstate.loadout==data.state.loadout
	ok=ok and world.fstate.companion_mode==data.state.companion_mode and float(world.fstate.skill_cooldowns.ember)>0
	world.free()
	for suffix in ["",".bak",".tmp"]:
		if FileAccess.file_exists(path+suffix): DirAccess.remove_absolute(ProjectSettings.globalize_path(path+suffix))
	if ok: print("[Primalbound World] RIDING PERSISTENCE PASS: saddles, gear, stance, cooldown and Tier 10 survive a new process; explorer loads safely on foot")
	else: push_error("FAIL: M9 separate-process checkpoint mismatch")
	get_tree().quit(0 if ok else 1)

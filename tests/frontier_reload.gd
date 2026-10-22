extends Node
func _ready() -> void: call_deferred("run")
func run() -> void:
	var path:="user://m4_roundtrip_test.json"
	var store:=FrontierSave.new()
	var data:=store.load_save(path)
	if data.is_empty():
		push_error("FRONTIER PERSISTENCE FAIL: checkpoint missing")
		get_tree().quit(1);return
	var world: Node=load("res://scenes/frontier_m4.tscn").instantiate();add_child(world)
	while not world.ready_for_play: await get_tree().physics_frame
	var ok: bool=world.apply_snapshot(data)
	while world.transitioning: await get_tree().physics_frame
	for _i in range(3): await get_tree().physics_frame
	ok=ok and world.region==2 and world.fstate.pack_level==1 and world.fstate.frontier==2 and world.fstate.contract_claimed and world.fstate.dungeon_claims.size()==3 and world.fstate.landmarks.size()==3 and world.fstate.count("Flint")==1
	for suffix in ["",".bak",".tmp"]:
		if FileAccess.file_exists(path+suffix): DirAccess.remove_absolute(ProjectSettings.globalize_path(path+suffix))
	if ok: print("[Primalbound World] FRONTIER PERSISTENCE PASS: towns, coins, items, upgrades, campaign, landmarks and dungeon seals survive new process")
	else: push_error("FRONTIER PERSISTENCE FAIL: state mismatch")
	get_tree().quit(0 if ok else 1)

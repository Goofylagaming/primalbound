extends Node
func _ready() -> void: call_deferred("run")
func run() -> void:
	var path:="user://m6_roundtrip_test.json"
	var data:=ExpeditionSave.new().load_save(path)
	if data.is_empty():
		push_error("EXPEDITION PERSISTENCE FAIL: missing checkpoint")
		get_tree().quit(1);return
	var world: Node=load("res://scenes/expedition.tscn").instantiate();add_child(world)
	for i in range(1200):
		await get_tree().physics_frame
		if world.ready_for_play:break
	var ok: bool=world.ready_for_play and world.apply_snapshot(data)
	for i in range(1200):
		await get_tree().physics_frame
		if not world.transitioning:break
	ok=ok and not world.transitioning and world.tier==10 and world.region==19 and world.fstate.frontier==2 and world.fstate.count("Flint")==1 and world.fstate.map_visits.size()==200 and world.companion.companion_id=="ember" and is_equal_approx(world.companion.attack_power,world.fstate.active_profile().damage)
	for suffix in ["", ".bak", ".tmp"]:
		if FileAccess.file_exists(path+suffix):DirAccess.remove_absolute(ProjectSettings.globalize_path(path+suffix))
	world.queue_free()
	for i in range(5):await get_tree().physics_frame
	if ok: print("[Primalbound World] EXPEDITION PERSISTENCE PASS: Tier 10, final biome, 200 visits, items and companion XP survive new process")
	else:push_error("EXPEDITION PERSISTENCE FAIL: state mismatch")
	get_tree().quit(0 if ok else 1)

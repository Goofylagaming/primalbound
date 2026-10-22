extends Node
func _ready() -> void: call_deferred("run")
func run() -> void:
	var path:="user://m7_roundtrip_test.json"
	var data:=GearSave.new().load_save(path)
	if data.is_empty(): push_error("GEAR PERSISTENCE FAIL: missing checkpoint");get_tree().quit(1);return
	var world: Node=load("res://scenes/equipment.tscn").instantiate();add_child(world)
	for _i in range(600):
		await get_tree().physics_frame
		if world.ready_for_play: break
	var ok: bool=world.ready_for_play and world.apply_snapshot(data)
	for _i in range(600):
		await get_tree().physics_frame
		if not world.transitioning: break
	for _i in range(8): await get_tree().physics_frame
	ok=ok and world.tier==10 and world.region==19 and world.fstate.frontier==2 and world.fstate.loadout==data.state.loadout and world.player._visual_root.shown_loadout==data.state.loadout
	world.hud.toggle_gear()
	ok=ok and world.hud.preview.actor.shown_loadout==data.state.loadout
	world.free()
	for _i in range(3): await get_tree().physics_frame
	if ok:
		print("[Primalbound World] GEAR PERSISTENCE PASS: tier, campaign, equipped models, ownership and preview survive a new process")
		for suffix in ["",".bak",".tmp"]:
			if FileAccess.file_exists(path+suffix): DirAccess.remove_absolute(ProjectSettings.globalize_path(path+suffix))
	else: push_error("GEAR PERSISTENCE FAIL: restored state mismatch")
	get_tree().quit(0 if ok else 1)

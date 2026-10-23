extends Node

func _ready() -> void: call_deferred("run")

func run() -> void:
	var data := FrontierHomesteadSave.new().load_save("user://m12_roundtrip_test.json")
	if not FrontierHomesteadSave.valid(data):
		push_error("FAIL: missing valid M12 test checkpoint");get_tree().quit(1);return
	var world: Node=load("res://scenes/frontier_home.tscn").instantiate();add_child(world)
	for _i in range(600):
		await get_tree().physics_frame
		if world.ready_for_play: break
	if not world.ready_for_play or not world.apply_snapshot(data):
		push_error("FAIL: M12 restore failed");get_tree().quit(1);return
	for _i in range(600):
		await get_tree().physics_frame
		if not world.transitioning: break
	var s:=world.fstate as FrontierHomesteadState
	var restored199: Dictionary = s.homestead_record(199)
	var saved199: Dictionary = data.state.homesteads["199"]
	var ok: bool=(
		not world.transitioning and world.tier==10 and world.region==19 and s.active_map_id()==199 and
		s.homestead_ids()==[0,199] and restored199.villagers.has("Toren") and restored199.villagers.Toren.job=="foraging" and
		int(restored199.buildings[0].level)==1 and restored199.buildings==saved199.buildings and restored199.stock==saved199.stock and
		s.homestead_record(0).stock==HomesteadCatalog.STARTER_STOCK
	)
	world.free()
	if not ok:
		push_error("FAIL: M12 reload mismatch");get_tree().quit(1);return
	print("[Primalbound World] FRONTIER HOME PERSISTENCE PASS: per-map houses, workers, stocks and Tier 10 active homestead restored in a fresh process")
	get_tree().quit()

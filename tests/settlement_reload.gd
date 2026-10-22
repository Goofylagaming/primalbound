extends Node
func _ready() -> void: call_deferred("run")
func run() -> void:
	var data:=SettlementSave.new().load_save("user://m11_roundtrip_test.json")
	if not SettlementSave.valid(data): push_error("FAIL: missing valid M11 test checkpoint");get_tree().quit(1);return
	var world: Node=load("res://scenes/settlement.tscn").instantiate();add_child(world)
	for _i in range(500):
		await get_tree().physics_frame
		if world.ready_for_play: break
	if not world.ready_for_play or not world.apply_snapshot(data): push_error("FAIL: M11 restore failed");get_tree().quit(1);return
	for _i in range(500):
		await get_tree().physics_frame
		if not world.transitioning: break
	var s:=world.fstate as SettlementState
	var ok: bool=not world.transitioning and int(s.building_at(0).level)==2 and int(s.building_at(1).level)==2 and s.villagers.has("Aven") and s.villagers.Aven.job=="logging" and s.removed_plots==[9] and s.village_stock==data.state.village_stock and s.loadout==data.state.loadout and s.loot_seed==data.state.loot_seed and not world.hud.command_panel.visible
	world.free()
	if not ok: push_error("FAIL: M11 reload mismatch");get_tree().quit(1);return
	print("[Primalbound World] SETTLEMENT PERSISTENCE PASS: upgraded buildings, extra residents, removed plots, stock, gear and loot restored in a fresh process")
	get_tree().quit()

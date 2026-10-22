extends Node
func _ready() -> void:
	call_deferred("run")
func run() -> void:
	var data:=HomesteadSave.new().load_save("user://m10_roundtrip_test.json")
	if not HomesteadSave.valid(data): push_error("FAIL: missing M10 reload fixture");get_tree().quit(1);return
	var s:=HomesteadState.new();s.restore(data.state)
	var ok: bool=s.buildings.size()==2 and s.villagers.has("Rowan") and s.villagers.Rowan.job=="logging" and float(s.villagers.Rowan.progress)==12.5
	ok=ok and s.loot_materials.get("Mosswood")==7 and s.loot_coins==13 and s.saddled_companions==["ember"] and s.favourites.has("scout_sword")
	var next:=HomesteadCatalog.roll(s.loot_seed,s.loot_rolls,1,0,false,false,s.frontier)
	var world: Node=load("res://scenes/homestead.tscn").instantiate();add_child(world)
	for _i in range(900):
		await get_tree().physics_frame
		if world.ready_for_play: break
	if not world.ready_for_play or not world.apply_snapshot(data): push_error("FAIL: M10 reload scene");get_tree().quit(1);return
	for _i in range(900):
		await get_tree().physics_frame
		if not world.transitioning: break
	ok=ok and not world.transitioning and not world.is_riding() and world.fstate.buildings==data.state.buildings
	ok=ok and HomesteadCatalog.roll(world.fstate.loot_seed,world.fstate.loot_rolls,1,0,false,false,world.fstate.frontier)==next
	ok=ok and world.zone_root.find_children("ResidentRowan","Node3D",true,false).size()==1
	if ok: print("[Primalbound World] HOMESTEAD PERSISTENCE PASS: village, work, pending loot, next roll, gear and saddles restored in a second process")
	else: push_error("FAIL: M10 persisted state or physical settlement mismatch")
	get_tree().quit(0 if ok else 1)

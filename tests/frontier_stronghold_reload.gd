extends Node
func _ready()->void:
 var s:=FrontierStrongholdState.new();s.coins=10000;s.bank={"Mosswood":100,"Mosswood Fibre":100,"Flint":100,"Ash Ore":50};s.build(0,"home");s.build(1,"store");s.village_stock={"Mosswood":180,"Mosswood Fibre":100,"Flint":150,"Ash Ore":70};s.build_wall(0);s.build_wall(1);s.build_tower(0);s.build_guard_post();s.recruit("Rowan");s.assign_repairer("Rowan",true);s.obtain("t01_mace");s.equip("t01_mace")
 var data={"version":15,"tier":1,"region":0,"dungeon":false,"health":90,"position":[-48,0.1,45],"state":s.snapshot()};var path:="user://m15_reload_test.json";var store:=FrontierStrongholdSave.new()
 if not store.write_save(data,path):get_tree().quit(1);return
 var loaded:=store.load_save(path);var t:=FrontierStrongholdState.new();t.restore(loaded.state)
 var ok:bool=FrontierStrongholdSave.valid(loaded) and t.wall_count()==2 and t.tower_count()==1 and t.guard_posts()==1 and t.repairers().has("Rowan") and t.loadout.main=="t01_mace"
 print("[Primalbound World] FRONTIER STRONGHOLD PERSISTENCE PASS: walls, towers, repair crew and tiered gear restored in a fresh state" if ok else "[Primalbound World] FRONTIER STRONGHOLD PERSISTENCE FAIL:");get_tree().quit(0 if ok else 1)

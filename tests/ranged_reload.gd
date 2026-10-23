extends Node
func _ready()->void:
 var store:=RangedSave.new();var data:=store.load_save("user://m16_separate_process.json")
 var ok:=not data.is_empty()
 if ok:
  var s:=RangedState.new();s.restore(data.state)
  ok=s.ranged_xp==88 and s.ammunition.get("01_arrow",0)==90 and s.wall_count()==2 and s.tower_count()==1 and s.repairers().has("Rowan") and s.map_visits.size()==200 and s.owned("r01_reed")==1 and s.loadout.main=="scout_sword"
 print("[Primalbound World] RANGED PERSISTENCE PASS: separate process restored ranged and all-map M15 progress" if ok else "[Primalbound World] RANGED PERSISTENCE FAIL:")
 get_tree().quit(0 if ok else 1)

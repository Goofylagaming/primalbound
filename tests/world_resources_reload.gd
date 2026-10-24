extends Node
func _ready()->void:
 var data:=WorldResourcesSave.new().load_save("user://m20_2_separate_process.json")
 var ok:=WorldResourcesSave.valid(data)
 if ok:
  var s:=WorldResourcesState.new();s.restore(data.state)
  ok=s.companion_summoned() and s.codex_entry("allosaurus").tracks and s.ready_at("1","relic_a")>WorldResourcesState.now_ms() and "ancient-fragment" in s.world_resources.discovered_resources.get("1",[]) and "fossil-bed-0" in s.world_resources.discovered_hotspots.get("1",[])
 print("[Primalbound World] M20.2 PERSISTENCE PASS: depletion, discoveries and inherited progression" if ok else "FAIL: M20.2 persistence")
 get_tree().quit(0 if ok else 1)

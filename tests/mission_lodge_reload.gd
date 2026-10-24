extends Node
func _ready()->void:
 var store:=MissionLodgeSave.new();var data:=store.load_save("user://m21_separate_process.json")
 var ok:=MissionLodgeSave.valid(data)
 if ok:
  var s:=MissionLodgeState.new();s.restore(data.state)
  var job:Dictionary=s.mission_lodge.jobs[0]
  ok=s.collect_mission(job.id,job.ready_at).ok and s.wallet_count("bones")>0 and s.mission_lodge.jobs.is_empty()
  data.state=s.snapshot();ok=store.write_save(data,"user://m21_clock_process.json") and ok
 print("[Primalbound World] M21 PERSISTENCE PASS: offline completion across processes" if ok else "FAIL: M21 persistence")
 get_tree().quit(0 if ok else 1)

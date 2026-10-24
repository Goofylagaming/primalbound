extends Node
func _ready()->void:
 var store:=MissionLodgeSave.new();var data:=store.load_save("user://m21_separate_process.json")
 var ok:=MissionLodgeSave.valid(data)
 if ok:
  var s:=MissionLodgeState.new();s.restore(data.state)
  var job:Dictionary=s.mission_lodge.jobs[0]
  ok=s.collect_mission(job.id,job.ready_at).ok and s.wallet_count("bones")>0 and s.mission_lodge.jobs.is_empty()
  data.state=s.snapshot();ok=store.write_save(data,"user://m21_clock_process.json") and ok
 var offline:=store.load_save("user://m21_offline_process.json")
 var offline_ok:=MissionLodgeSave.valid(offline)
 if offline_ok:
  var s:=MissionLodgeState.new();s.restore(offline.state)
  var before:=int(s.shared_stockpile.get("Mosswood",0))
  var result:=s.apply_offline_homestead_production(float(s.mission_lodge.last_clock_ms)+60000.0)
  offline_ok=result.seconds==60.0 and result.produced and int(s.shared_stockpile.get("Mosswood",0))==before+4
  var repeated:=s.apply_offline_homestead_production(float(s.mission_lodge.last_clock_ms))
  offline_ok=offline_ok and repeated.seconds==0.0 and int(s.shared_stockpile.get("Mosswood",0))==before+4
  offline.state=s.snapshot();offline_ok=store.write_save(offline,"user://m21_offline_clock_process.json") and offline_ok
 ok=ok and offline_ok
 print("[Primalbound World] M21 PERSISTENCE PASS: offline completion and production across processes" if ok else "FAIL: M21 persistence")
 get_tree().quit(0 if ok else 1)

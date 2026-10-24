extends Node
func _ready()->void:
 var data:=MissionLodgeSave.new().load_save("user://m21_clock_process.json")
 var ok:=MissionLodgeSave.valid(data)
 if ok:
  var s:=MissionLodgeState.new();s.restore(data.state)
  var clock:=float(s.mission_lodge.last_clock_ms)
  ok=s.effective_now(clock-3600000)==clock and s.effective_now(INF)==clock and s.effective_now(NAN)==clock and s.mission_lodge.jobs.is_empty() and not s.collect_mission("mission-1",clock-3600000).ok
 var ready:=MissionLodgeSave.new().load_save("user://m21_ready_process.json")
 ok=ok and MissionLodgeSave.valid(ready)
 if not ready.is_empty():
  var s:=MissionLodgeState.new();s.restore(ready.state)
  var job:Dictionary=s.mission_lodge.jobs[0]
  ok=not s.recall_mission(job.id,s.mission_job_token(job),job.started_at).ok and ok
  ok=s.collect_mission(job.id,job.started_at).ok and ok
 print("[Primalbound World] M21 CLOCK PASS: persisted floor, nonfinite rejection and no duplicate rewards" if ok else "FAIL: M21 clock")
 get_tree().quit(0 if ok else 1)

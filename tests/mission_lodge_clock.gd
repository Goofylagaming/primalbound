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
 var offline:=MissionLodgeSave.new().load_save("user://m21_offline_clock_process.json")
 var offline_ok:=MissionLodgeSave.valid(offline)
 if offline_ok:
  var offline_state:=MissionLodgeState.new();offline_state.restore(offline.state)
  var stock_before:=offline_state.shared_stockpile.duplicate(true);var saved_clock:=float(offline_state.mission_lodge.last_clock_ms)
  var backwards:=offline_state.apply_offline_homestead_production(saved_clock-30000.0)
  offline_ok=backwards.seconds==0.0 and offline_state.shared_stockpile==stock_before and float(offline_state.mission_lodge.last_clock_ms)==saved_clock
 print("[Primalbound World] M21 CLOCK PASS: persisted floor, nonfinite rejection, no duplicate rewards and offline production" if ok and offline_ok else "FAIL: M21 clock")
 get_tree().quit(0 if ok and offline_ok else 1)

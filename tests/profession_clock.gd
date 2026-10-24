extends Node

func _ready()->void:
	var state:=ProfessionState.new()
	var start:=1000000000.0
	state.mission_lodge.last_clock_ms=start
	var backward:float=state.effective_now(start-3600000.0)
	var frozen:Dictionary=state.apply_offline_homestead_production(start-7200000.0)
	var capped:Dictionary=state.apply_offline_homestead_production(start+24.0*60.0*60.0*1000.0)
	var ok:=backward==start and float(frozen.seconds)==0.0
	ok=ok and float(state.mission_lodge.last_clock_ms)==start+24.0*60.0*60.0*1000.0
	ok=ok and float(capped.seconds)==8.0*60.0*60.0
	ok=ok and is_equal_approx(state.offline_production_cap_seconds(),28800.0)
	ok=ok and state.action_count("Foraging")==0
	print("[Primalbound World] M28 CLOCK PASS: backwards-clock protection and eight-hour offline cap" if ok else "FAIL: M28 offline clock safeguards")
	get_tree().quit(0 if ok else 1)

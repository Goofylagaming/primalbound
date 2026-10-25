extends Node

const M301_TEST_PATH := "user://m30_1_test_m30_1_progress.json"

func _ready()->void:
	var data:=M301Save.new().load_save(M301_TEST_PATH)
	var ok:=M301Save.valid(data)
	if ok:
		var state:=M301State.new()
		state.restore(data.state)
		var now:=maxf(float(state.mission_lodge.last_clock_ms),1900000000000.0)
		var first:=state.effective_now(now)
		var backwards:=state.effective_now(now-86400000.0)
		ok=first==now and backwards==first
		ok=ok and int(state.herbal_meta.plant_research)==3 and int(state.herbal_meta.prime_tonics)==1
	print("[Primalbound World] M30.1 CLOCK PASS: backwards time cannot roll back plant research or tonic stock" if ok else "FAIL: M30.1 clock protection")
	get_tree().quit(0 if ok else 1)

extends Node

const M301_TEST_PATH := "user://m30_1_test_m30_1_progress.json"

func _ready()->void:
	var data:=M301Save.new().load_save(M301_TEST_PATH)
	var ok:=M301Save.valid(data) and int(data.version)==M301Save.M301_VERSION
	if ok:
		var state:=M301State.new()
		state.restore(data.state)
		ok=int(state.herbal_meta.plant_research)==3
		ok=ok and int(state.herbal_meta.refined_tonics)==9 and int(state.herbal_meta.prime_tonics)==1
		ok=ok and state.facility_level("herbalist")==3 and state.facility_level("nursery")==0
		ok=ok and FileAccess.file_exists("user://m30_1_test_m30_progress.json")
	print("[Primalbound World] M30.1 PERSISTENCE PASS: separate process restored plant research and tonic grades without altering M30" if ok else "FAIL: M30.1 separate-process reload")
	get_tree().quit(0 if ok else 1)

extends Node

const M30_TEST_PATH := "user://m30_test_m30_progress.json"

func _ready() -> void:
	var data := M30Save.new().load_save(M30_TEST_PATH)
	var ok := M30Save.valid(data)
	if ok:
		var state := M30State.new()
		state.restore(data.state)
		var now := maxf(float(state.mission_lodge.last_clock_ms), 1900000000000.0)
		var first := state.effective_now(now)
		var backwards := state.effective_now(now - 86400000.0)
		ok = first == now and backwards == first
		ok = ok and int(state.facility_meta.tonics) == 0 and state.facility_level("nursery") == 2
	print("[Primalbound World] M30 CLOCK PASS: backwards time cannot roll back saved facility state or protected mission time" if ok else "FAIL: M30 clock protection")
	get_tree().quit(0 if ok else 1)

extends Node

const M30_TEST_PATH := "user://m30_test_m30_progress.json"

func _ready() -> void:
	var data := M30Save.new().load_save(M30_TEST_PATH)
	var ok := M30Save.valid(data) and int(data.version) == M30Save.M30_VERSION
	if ok:
		var state := M30State.new()
		state.restore(data.state)
		ok = state.facility_level("nursery") == 2 and state.egg_capacity() == 3
		ok = ok and state.facility_level("archive") == 1 and state.facility_meta.archive_research == 1
		ok = ok and state.facility_level("herbalist") == 1 and state.facility_meta.tonics == 0
		ok = ok and state.nursery.eggs.size() == 3
		ok = ok and state.growth_xp("tide") > 0
	print("[Primalbound World] M30 PERSISTENCE PASS: separate process restored three eggs, facility levels, research, consumables and Growth XP" if ok else "FAIL: M30 separate-process reload")
	get_tree().quit(0 if ok else 1)

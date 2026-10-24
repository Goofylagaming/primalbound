extends Node

const RELOAD_PATH := "user://m29_separate_process.json"
const CLOCK_PATH := "user://m29_clock_process.json"

func _ready() -> void:
	var store := ContractSave.new()
	var data := store.load_save(RELOAD_PATH)
	var ok := ContractSave.valid(data) and int(data.version) == ContractSave.CONTRACT_VERSION
	if ok:
		var state := ContractState.new()
		state.restore(data.state)
		ok = state.contract_meta.events.size() == 2
		ok = ok and state.contract_meta.events.all(func(event: Dictionary): return event.kind == "gather" and event.week_id == state.contract_meta.week_id)
		ok = ok and "first_victory" in state.contract_meta.journey.claimed
		ok = ok and state.effective_now(float(state.mission_lodge.last_clock_ms) - 86400000.0) == float(state.mission_lodge.last_clock_ms)
		ok = ok and ContractSave.new().write_save(data, CLOCK_PATH)
	print("[Primalbound World] M29 PERSISTENCE PASS: separate process reload retained events, Journey claim and protected clock" if ok else "FAIL: M29 separate-process reload")
	get_tree().quit(0 if ok else 1)

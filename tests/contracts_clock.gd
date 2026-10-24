extends Node

const CLOCK_PATH := "user://m29_clock_process.json"
const ONE_WEEK_MS := ContractCatalog.WEEK_SECONDS * 1000.0

func _ready() -> void:
	var store := ContractSave.new()
	var data := store.load_save(CLOCK_PATH)
	var ok := ContractSave.valid(data)
	if ok:
		var state := ContractState.new()
		state.restore(data.state)
		var floor_before := float(state.mission_lodge.last_clock_ms)
		var week_before := int(state.contract_meta.week_id)
		var events_before: Array = state.contract_meta.events.duplicate(true)
		state.contract_meta.claimed = ["campaign_wins"]
		var backwards := state.effective_now(floor_before - 20.0 * ONE_WEEK_MS)
		state.sync_contract_week(floor_before - 20.0 * ONE_WEEK_MS)
		ok = backwards == floor_before and int(state.contract_meta.week_id) == week_before
		ok = ok and state.contract_meta.events == events_before and "campaign_wins" in state.contract_meta.claimed
		var forward := state.sync_contract_week(floor_before + ONE_WEEK_MS)
		ok = ok and forward and int(state.contract_meta.week_id) == week_before + 1
		ok = ok and state.contract_meta.events.is_empty() and state.contract_meta.claimed.is_empty()
		state.sync_contract_week(floor_before)
		ok = ok and int(state.contract_meta.week_id) == week_before + 1
		data.state = state.snapshot()
		ok = ok and store.write_save(data, CLOCK_PATH)
	print("[Primalbound World] M29 CLOCK PASS: backwards time cannot reopen or erase a protected week; forward week advances once" if ok else "FAIL: M29 protected weekly clock")
	get_tree().quit(0 if ok else 1)

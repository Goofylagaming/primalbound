extends Node

const PROCESS_PATH:="user://m22_party_process.json"

func _ready()->void:
	var data:=CompanionPartySave.new().load_save(PROCESS_PATH)
	var state:=CompanionPartyState.new()
	if not CompanionPartySave.valid(data):
		print("FAIL: M22 separate-process clock fixture / "+CompanionPartySave.new().last_error)
		get_tree().quit(1);return
	state.restore(data.state)
	var floor_before:=float(state.mission_lodge.last_clock_ms)
	var stamina_before:=state.stamina_value(WorldResourcesState.now_ms())
	var backwards:=state.stamina_value(WorldResourcesState.now_ms()-3600000.0)
	var ok:=floor_before>=1800000000000.0 and stamina_before==83 and backwards==stamina_before and float(state.mission_lodge.last_clock_ms)==floor_before
	print("[Primalbound World] M22 CLOCK PASS: separate process retained the persisted floor and prevented backward-clock stamina gain" if ok else "FAIL: M22 separate-process clock floor")
	get_tree().quit(0 if ok else 1)

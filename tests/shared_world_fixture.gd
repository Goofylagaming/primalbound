extends "res://scripts/m36/m36_world.gd"
## Real World services; only the save result can be deliberately failed by the test.
var reject_growth_save: bool = false

func save_progress(manual: bool = true) -> bool:
	if reject_growth_save:
		return false
	return super.save_progress(manual)

func growth_action(action: String, id: String, amount: int, token: String) -> Dictionary:
	var result: Dictionary = super.growth_action(action, id, amount, token)
	var state := fstate as GrowthState
	print("SC_TRANSACTION_DIAGNOSTIC " + JSON.stringify({"result": result, "growth": state.creature(id).get("growth", -1), "xp": state.growth_xp(id), "bones": state.wallet_count("bones"), "paused": get_tree().paused, "testing": testing, "pending_spawn": pending_spawn, "reject_save": reject_growth_save}))
	return result

func snapshot() -> Dictionary:
	var payload: Dictionary = super.snapshot()
	if ready_for_play and not M33Save.valid(payload):
		var fresh: Dictionary = payload.duplicate(true)
		fresh.state = M33State.new().snapshot()
		print("SC_SNAPSHOT_DIAGNOSTIC " + JSON.stringify({"fresh_state_valid": M33Save.valid(fresh), "payload": payload}))
	return payload

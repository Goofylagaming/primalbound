extends Node

func _ready() -> void:
	var state := M32State.new()
	state.map_visits = [0]
	var quote := state.operation_quote(0, "survey", -1, "none", false)
	var started := state.start_operation(quote, str(quote.token))
	var future := 2000000000000.0
	var floor_before := state.effective_now(future)
	var backward := state.effective_now(future - 86400000.0)
	var pending_before := state.pending_event_map_ids()
	var pending_after := state.pending_event_map_ids()
	var ok := bool(started.get("ok", false)) and floor_before == future and backward == future
	ok = ok and state.m32_meta.active_operation.id == "operation-1" and pending_before == pending_after and pending_after == [0]
	print("[Primalbound World] M32 CLOCK PASS: backward clock changes neither saved operation nor unexpired event availability" if ok else "FAIL: M32 protected clock and no-expiry events")
	get_tree().quit(0 if ok else 1)

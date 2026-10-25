extends Node

func _ready() -> void:
	var state := M32State.new()
	state.map_visits = [0]
	var quote := state.operation_quote(0, "recover", -1, "none", false)
	var started := state.start_operation(quote, str(quote.token))
	var advanced := state.advance_operation_step("operation-1", 0) if bool(started.get("ok", false)) else {"ok": false}
	var data := {"version": M32Save.M32_VERSION, "tier": 1, "region": 0, "dungeon": false, "health": 100.0, "position": [-49.0, 0.2, 45.0], "state": state.snapshot()}
	var store := M32Save.new()
	var ok := bool(advanced.get("ok", false)) and store.write_save(data, "user://m32_process_reload.json")
	print("[Primalbound World] M32 RELOAD PREPARE PASS: active operation snapshot written" if ok else "FAIL: M32 separate-process prepare / " + store.last_error)
	get_tree().quit(0 if ok else 1)

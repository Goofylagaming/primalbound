extends Node

func _ready() -> void:
	var data := M32Save.new().load_save("user://m32_process_reload.json")
	var ok := M32Save.valid(data) and int(data.get("version", -1)) == M32Save.M32_VERSION
	if ok:
		var state := M32State.new()
		state.restore(data.state)
		var operation: Dictionary = state.m32_meta.active_operation
		ok = str(operation.get("id", "")) == "operation-1" and int(operation.get("map_id", -1)) == 0
		ok = ok and int(operation.get("step", -1)) == 1 and str(operation.get("type", "")) == "recover"
		ok = ok and operation.get("nodes", []).size() == 5 and state.map_visits.has(0)
	print("[Primalbound World] M32 PERSISTENCE PASS: active operation and objective restored in a separate process" if ok else "FAIL: M32 separate-process reload")
	get_tree().quit(0 if ok else 1)

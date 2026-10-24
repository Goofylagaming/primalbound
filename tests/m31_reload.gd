extends Node

func _ready() -> void:
	var source_bytes := FileAccess.get_file_as_bytes(M301Save.M301_PATH) if FileAccess.file_exists(M301Save.M301_PATH) else PackedByteArray()
	var data := M31Save.new().load_save()
	var ok := M31Save.valid(data) and int(data.get("version", -1)) == M31Save.M31_VERSION
	if ok:
		var state := M31State.new()
		state.restore(data.state)
		ok = state.profile().name == "Field Tester" and state.profile().body == "broad"
		ok = ok and state.profile().hair == "tied" and state.profile().skin == "tan" and state.profile().hair_color == "silver"
		ok = ok and int(state.herbal_meta.plant_research) == 2 and state.effective_now(1900000000000.0) >= 2000000000000.0
		ok = ok and not source_bytes.is_empty() and FileAccess.get_file_as_bytes(M301Save.M301_PATH) == source_bytes
	print("[Primalbound World] M31 PERSISTENCE PASS: separate process restored profile and M30.1 progress" if ok else "FAIL: M31 separate-process reload")
	get_tree().quit(0 if ok else 1)

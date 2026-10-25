extends Node

func _ready() -> void:
	var data := M32Save.new().load_save("user://m36_4_event_reload.json")
	var ok := M32Save.valid(data) and int(data.get("version", -1)) == M32Save.M32_VERSION
	var map_id := -1
	var bones_before := 0
	if ok:
		var state := M32State.new()
		state.restore(data.state)
		bones_before = state.wallet_count("bones")
		for candidate in state.map_visits:
			if str(M32Catalog.event_for_map(int(candidate)).get("id", "")) == "nest_track_chain" and state.event_completed(int(candidate)):
				map_id = int(candidate)
				break
		var duplicate := state.claim_regional_event(map_id, state.event_token(map_id)) if map_id >= 0 else {"ok": true}
		ok = map_id >= 0 and bones_before > 0 and state.event_completed(map_id) and not bool(duplicate.get("ok", false)) and state.wallet_count("bones") == bones_before
		if not ok:
			print("M36.4 reload diagnostics: save_valid=", M32Save.valid(data), " map_visits=", state.map_visits, " completions=", state.m32_meta.get("event_completions", []), " bones=", bones_before, " map_id=", map_id, " completed=", state.event_completed(map_id) if map_id >= 0 else false, " duplicate=", duplicate)
	print("[Primalbound World] M36.4 PERSISTENCE %s: claimed event and no-replay state survive a separate process" % ["PASS" if ok else "FAIL"])
	get_tree().quit(0 if ok else 1)

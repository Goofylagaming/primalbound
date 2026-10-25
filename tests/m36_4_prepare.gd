extends Node

func _ready() -> void:
	var map_id := -1
	for candidate in range(M32Catalog.MAX_MAP_ID + 1):
		if str(M32Catalog.event_for_map(candidate).get("id", "")) == "nest_track_chain":
			map_id = candidate
			break
	var state := M32State.new()
	if map_id >= 0:
		state.map_visits = [0, map_id]
	var claim := state.claim_regional_event(map_id, state.event_token(map_id)) if map_id >= 0 else {"ok": false}
	var tier := 1 + int(map_id / ExpeditionCatalog.REGIONS) if map_id >= 0 else 1
	var region := map_id % ExpeditionCatalog.REGIONS if map_id >= 0 else 0
	var data := {"version": M32Save.M32_VERSION, "tier": tier, "region": region, "dungeon": false, "health": 100.0, "position": [-49.0, 0.2, 45.0], "state": state.snapshot()}
	var store := M32Save.new()
	var ok := map_id >= 0 and bool(claim.get("ok", false)) and store.write_save(data, "user://m36_4_event_reload.json")
	print("[Primalbound World] M36.4 SEPARATE-PROCESS PREPARE PASS: claimed nest event and saved its map record" if ok else "FAIL: M36.4 separate-process prepare / " + store.last_error)
	get_tree().quit(0 if ok else 1)

extends Node

func _ready()->void:
	var store:=M33Save.new();var data:=store.load_save("user://m33_process_reload.json")
	var ok:=M33Save.valid(data) and int(data.get("version",-1))==M33Save.M33_VERSION
	if ok:
		var state:=M33State.new();state.restore(data.state)
		var species_id:=M33Catalog.specimen_for_excavation("fossil-quarry-0",0,"m28_fossil_quarry_0")
		ok=state.researched(species_id) and state.specimen_count(species_id)==1
		ok=ok and state.m33_meta.site_visits.get("1",[]).has("fossil-quarry-0") and state.facility_level("archive")==1
	print("[Primalbound World] M33 PERSISTENCE PASS: studied species, one saved display specimen, dig record and Archive level reloaded in a separate process" if ok else "FAIL: M33 separate-process collection reload")
	get_tree().quit(0 if ok else 1)

extends Node

func _ready()->void:
	var state:=M33State.new();state.map_visits=[0];state.facility_meta.levels.archive=1
	var species_id:=M33Catalog.specimen_for_excavation("fossil-quarry-0",0,"m28_fossil_quarry_0")
	for _index in 3:state.record_fossil_sample("fossil-quarry-0","1","m28_fossil_quarry_0")
	var quote:=state.fossil_research_quote(species_id,1)
	var result:=state.research_fossil_species(species_id,str(quote.get("token","")),1)
	var data:Dictionary={"version":M33Save.M33_VERSION,"tier":1,"region":0,"dungeon":false,"health":100.0,"position":[-49.0,0.2,45.0],"state":state.snapshot()}
	var store:=M33Save.new();var ok:=bool(result.get("ok",false)) and M33Save.valid(data) and store.write_save(data,"user://m33_process_reload.json")
	print("[Primalbound World] M33 RELOAD PREPARE PASS: Fossil Archive research and collection were written for a fresh process" if ok else "FAIL: M33 separate-process reload preparation / "+store.last_error)
	get_tree().quit(0 if ok else 1)

extends Node

func _ready()->void:
	var state:=M33State.new()
	var species_id:=M33Catalog.specimen_for_excavation("fossil-quarry-0",0,"m28_fossil_quarry_0")
	for _index in 3:state.record_fossil_sample("fossil-quarry-0","1","m28_fossil_quarry_0")
	var meta_before:=JSON.stringify(state.m33_meta)
	var token_before:=state.research_token(species_id,1)
	var future:=2000000000000.0
	state.effective_now(future)
	var forward_snapshot:Dictionary=state.snapshot().m33_meta
	state.effective_now(future-86400000.0)
	var backward_snapshot:Dictionary=state.snapshot().m33_meta
	var ok:=meta_before==JSON.stringify(forward_snapshot) and meta_before==JSON.stringify(backward_snapshot)
	ok=ok and token_before==state.research_token(species_id,1) and state.specimen_count(species_id)==3
	print("[Primalbound World] M33 CLOCK PASS: collection count and review token do not use wall-clock time; forward/backward clock changes leave specimens intact" if ok else "FAIL: M33 clock-independent collection")
	get_tree().quit(0 if ok else 1)

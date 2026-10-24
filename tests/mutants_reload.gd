extends Node
func _ready()->void:
	var data:=MutantSave.new().load_save("user://m25_separate_process.json")
	var ok:=MutantSave.valid(data)
	if ok:
		var state:=MutantState.new();state.restore(data.state)
		ok=state.dna_count("twin-rex")==0 and state.dna_claimed("twin-rex") and state.owns_hybrid_species("hybrid-twin-rex") and state.wallet_count("prime_essence")==1 and state.gear_used()==2
	print("[Primalbound World] M25 PERSISTENCE PASS: separate process restored DNA ledger, forge, gear and rewards" if ok else "FAIL: M25 separate-process restoration")
	get_tree().quit(0 if ok else 1)

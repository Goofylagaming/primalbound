extends Node

func _ready()->void:
	var data:=GrowthSave.new().load_save("user://m26_separate_process.json")
	var ok:=GrowthSave.valid(data)
	if ok:
		var state:=GrowthState.new();state.restore(data.state)
		ok=state.creatures.has("ember") and bool(state.creatures.ember.prime) and int(state.creatures.ember.growth)==75 and state.growth_training_xp.has("ember")
	var source:=MutantSave.new().load_save("user://m25_progress.json")
	ok=ok and MutantSave.valid(source) and int(source.version)==MutantSave.MUTANT_VERSION
	print("[Primalbound World] M26 PERSISTENCE PASS: separate process restored creature growth and preserved M25 source" if ok else "FAIL: M26 separate-process persistence")
	get_tree().quit(0 if ok else 1)

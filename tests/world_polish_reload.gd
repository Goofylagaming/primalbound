extends Node

func _ready()->void:
	var store:=WorldPolishSave.new()
	var data:=store.load_save("user://m20_1_separate_process.json")
	var ok:=not data.is_empty() and WorldPolishSave.valid(data)
	if ok:
		var s:=WorldPolishState.new();s.restore(data.state)
		ok=s.companion_summoned() and s.workshop_level()>=1 and not s.codex.is_empty()
	print("[Primalbound World] M20.1 PERSISTENCE PASS: summon preference and inherited progression restored" if ok else "[Primalbound World] M20.1 PERSISTENCE FAIL")
	get_tree().quit(0 if ok else 1)

extends Node
func _ready()->void:
	var data:=MutantSave.new().load_save("user://m25_separate_process.json");var ok:=MutantSave.valid(data)
	if ok:
		var state:=MutantState.new();state.restore(data.state)
		var floor_ms:=float(state.mission_lodge.last_clock_ms)
		state.effective_now(floor_ms-86400000.0)
		ok=float(state.mission_lodge.last_clock_ms)>=floor_ms
		var bounded:=MutantSave.valid({"version":250,"tier":1,"region":0,"dungeon":false,"health":100.0,"position":[-49,0.2,45],"state":state.snapshot()})
		ok=ok and bounded
	print("[Primalbound World] M25 CLOCK PASS: effective clock floor and backwards-time persistence" if ok else "FAIL: M25 backwards clock protection")
	get_tree().quit(0 if ok else 1)

extends Node
var failures:Array[String]=[]
var checks:=0
func check(ok:bool,message:String)->void:
	checks+=1
	if not ok:failures.append(message);push_error("FAIL: "+message)
func _ready()->void:
	var data:=GeneticsSave.new().load_save();var state:=GeneticsState.new();state.restore(data.state)
	var saved_floor:=float(state.mission_lodge.last_clock_ms)
	check(saved_floor==1800003600000.0,"future effective clock floor was restored from the separate process save")
	check(state.effective_now(saved_floor-86400000.0)==saved_floor,"backwards system time cannot reopen or delay a saved timer")
	check(state.effective_now(saved_floor+1000.0)==saved_floor+1000.0,"effective clock advances normally beyond its persisted floor")
	check(state.effective_now(saved_floor-1000.0)==saved_floor+1000.0,"backwards time after an advance remains clamped to the new floor")
	if failures.is_empty():print("[Primalbound World] M24 CLOCK PASS: separate process retained the effective clock floor")
	get_tree().quit(1 if not failures.is_empty() else 0)


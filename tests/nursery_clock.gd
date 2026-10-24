extends Node

var failures:Array[String]=[]
var checks:=0

func check(ok:bool,message:String)->void:
	checks+=1
	if not ok:failures.append(message);push_error("FAIL: "+message)

func _ready()->void:
	var data:=NurserySave.new().load_save("user://m23_reload_fixture.json");var state:=NurseryState.new();state.restore(data.state)
	var egg_id:=str(state.nursery.eggs[0].egg_id);var ready_at:=float(state.nursery.eggs[0].ready_at)
	var before:=state.egg_status(egg_id,ready_at-1.0)
	check(not before.ready and before.remaining_ms==1.0,"one millisecond before the frozen time the egg stays incubating")
	var backward:=state.egg_status(egg_id,ready_at-3600000.0)
	check(not backward.ready and float(state.effective_now(ready_at-3600000.0))==ready_at-1.0,"backwards time cannot move the effective clock floor")
	check(state.availability_reason("ember","mission",ready_at-3600000.0).find("Resting after breeding")>=0,"backwards time cannot finish parent recovery")
	check(state.egg_status(egg_id,ready_at).ready,"the egg becomes ready exactly at its saved timestamp")
	if failures.is_empty():print("[Primalbound World] M23 CLOCK PASS: separate process retained the saved clock floor and frozen recovery/egg timers")
	get_tree().quit(1 if not failures.is_empty() else 0)

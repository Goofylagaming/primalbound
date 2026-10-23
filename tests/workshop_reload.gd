extends Node

func _ready()->void:
 var store:=WorkshopSave.new();var data:=store.load_save("user://m18_separate_process.json")
 var ok:=not data.is_empty() and WorkshopSave.valid(data)
 if ok:
  var s:=WorkshopState.new();s.restore(data.state)
  ok=s.workshop_level()==2 and s.workshop_jobs().size()==1 and float((s.workshop_jobs()[0] as Dictionary).progress)>0 and s.workshop_completed().is_empty()
 print("[Primalbound World] WORKSHOP PERSISTENCE PASS: reserved queued job and active progress restored in a fresh process" if ok else "[Primalbound World] WORKSHOP PERSISTENCE FAIL:")
 get_tree().quit(0 if ok else 1)

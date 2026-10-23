extends Node

func _ready()->void:
 var store:=FieldGuideSave.new();var data:=store.load_save("user://m19_separate_process.json")
 var ok:=not data.is_empty() and FieldGuideSave.valid(data)
 if ok:
  var s:=FieldGuideState.new();s.restore(data.state)
  var allosaurus:=s.codex_entry("allosaurus")
  ok=bool(allosaurus.mastered) and s.owned_species().has("tyrannosaurus") and s.unmapped_companions().size()==2 and s.workshop_level()>=1
 print("[Primalbound World] FIELD GUIDE PERSISTENCE PASS: Web IDs, mastery, companion research and Workshop progress restored in a fresh process" if ok else "[Primalbound World] FIELD GUIDE PERSISTENCE FAIL:")
 get_tree().quit(0 if ok else 1)

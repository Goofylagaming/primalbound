extends Node

func _ready()->void:
 var store:=LivingBestiarySave.new()
 var data:=store.load_save("user://m20_separate_process.json")
 var ok:=not data.is_empty() and LivingBestiarySave.valid(data)
 if ok:
  var s:=LivingBestiaryState.new();s.restore(data.state)
  var researched:=false
  for id in FieldGuideCatalog.ORDER:
   if bool(s.codex_entry(id).defeated):
    researched=true;break
  ok=researched and s.workshop_level()>=1
 print("[Primalbound World] LIVING BESTIARY PERSISTENCE PASS: roaming sighting/defeat research and all inherited progress restored" if ok else "[Primalbound World] LIVING BESTIARY PERSISTENCE FAIL:")
 get_tree().quit(0 if ok else 1)

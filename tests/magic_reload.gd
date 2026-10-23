extends Node

func _ready()->void:
 var store:=MagicSave.new()
 var data:=store.load_save("user://m17_separate_process.json")
 var ok:=not data.is_empty() and MagicSave.valid(data)
 if ok:
  var s:=MagicState.new()
  s.restore(data.state)
  ok=s.magic_xp>=1 and s.spell_slots.size()==4 and s.spell_mastery.has("s01_0") and s.arcane_components().get("Aetherglass",0)>=1 and s.owned("m01_wand")>=1
 print("[Primalbound World] MAGIC PERSISTENCE PASS: separate process restored Aether, spellbook, mastery, arcane components and M16 progress" if ok else "[Primalbound World] MAGIC PERSISTENCE FAIL:")
 get_tree().quit(0 if ok else 1)

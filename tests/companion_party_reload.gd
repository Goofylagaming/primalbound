extends Node

func _ready()->void:
	var store:=CompanionPartySave.new();var data:=store.load_save("user://m22_party_process.json")
	var ok:bool=CompanionPartySave.valid(data) and data.state.active_party.size()==3 and data.state.creatures.has("ember") and data.state.companion_gear.items.size()==1 and int(data.state.stamina.value)==83
	print("[Primalbound World] M22 PERSISTENCE PASS: separate process loaded party, creature records and UID gear" if ok else "FAIL: M22 separate-process reload / "+store.last_error)
	get_tree().quit(0 if ok else 1)

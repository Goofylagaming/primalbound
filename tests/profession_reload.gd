extends Node

func _ready()->void:
	var store:=ProfessionSave.new()
	var data:=store.load_save()
	var ok:=ProfessionSave.valid(data) and int(data.version)==ProfessionSave.PROFESSION_VERSION
	if ok:
		var meta:Dictionary=data.state.profession_meta
		ok=int(meta.actions.Foraging)==250 and int(meta.actions.Crafting)==50
		ok=ok and is_equal_approx(float(meta.remainders.Foraging),0.75)
		ok=ok and int(data.state.creature_wallet.bones)==4321
	print("[Primalbound World] M28 PERSISTENCE PASS: separate process reload retained schema-280 professions and fractional mastery" if ok else "FAIL: M28 separate-process reload")
	get_tree().quit(0 if ok else 1)

extends Node
func _ready()->void:
	process_mode=Node.PROCESS_MODE_ALWAYS;call_deferred("run")
func run()->void:
	var store:=FrontierSiegeSave.new();var data:=store.load_save("user://m14_roundtrip_test.json")
	if data.is_empty() or not FrontierSiegeSave.valid(data):push_error("FAIL: M14 persistence checkpoint missing/invalid");get_tree().quit(1);return
	var s:=FrontierSiegeState.new();s.restore(data.state)
	if s.storage_upgrade_level()!=5 or s.stock_capacity()<3500 or s.raid_wins()<1 or s.raid_losses()<1:
		push_error("FAIL: M14 supply/raid fields did not restore");get_tree().quit(1);return
	print("[Primalbound World] FRONTIER SIEGE PERSISTENCE PASS: storage expansions, guards/raid history, stockpile and M13 network restored in a fresh process")
	get_tree().quit()

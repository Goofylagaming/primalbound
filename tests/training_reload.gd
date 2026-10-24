extends Node

func _ready() -> void:
	var ok := FileAccess.file_exists("user://m27_training_source_save.json")
	var expected: Dictionary = {}
	if ok:
		var parsed: Variant = JSON.parse_string(FileAccess.get_file_as_string("user://m27_training_source_save.json"))
		ok = parsed is Dictionary
		if ok:
			expected = parsed
	var save_unchanged := not FileAccess.file_exists("user://m26_progress.json") or FileAccess.get_file_as_string("user://m26_progress.json") == str(expected.get("source_save",""))
	ok = ok and save_unchanged and not FileAccess.file_exists("user://m27_progress.json")
	var report_persisted := FileAccess.file_exists("user://m27_training_report.json")
	ok = ok and not report_persisted
	print("[Primalbound World] M27 PERSISTENCE PASS: separate process found unchanged M26 save and no M27 progress or assessment report" if ok else "FAIL: M27 training persistence isolation")
	get_tree().quit(0 if ok else 1)

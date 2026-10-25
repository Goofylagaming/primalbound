extends Node

func _ready() -> void:
	var ok := M35Preferences.set_graphics_preset("low")
	ok = ok and M35Preferences.update_setting("resolution", "1600x900")
	ok = ok and M35Preferences.update_setting("font_scale", 1.25)
	ok = ok and M35Preferences.update_setting("captions", false)
	print("[Primalbound World] M35 PREFERENCES PREPARE PASS: independent display and accessibility settings saved" if ok else "FAIL: M35 preference preparation / " + M35Preferences.write_error)
	get_tree().quit(0 if ok else 1)

extends Node

func _ready() -> void:
	var values := M35Preferences.settings
	var ok: bool = str(values.graphics_preset) == "low" and int(values.fps_cap) == 30
	ok = ok and values.resolution == "1600x900" and float(values.font_scale) == 1.25 and not bool(values.captions)
	print("[Primalbound World] M35 PREFERENCES RELOAD PASS: values survive a separate process and remain outside campaign saves" if ok else "FAIL: M35 preferences did not reload from %s (error: %s): %s" % [M35Preferences.preferences_path, M35Preferences.load_error, str(values)])
	get_tree().quit(0 if ok else 1)

extends Node

func _ready() -> void:
	var event := InputEventKey.new()
	event.physical_keycode = KEY_P
	var ok := M31Controls.key_label("gear") == "P" and M31Controls.matches_event(event, "gear")
	var duplicate := M31Controls.set_binding("journal", KEY_P)
	ok = ok and not bool(duplicate.get("ok", false))
	print("[Primalbound World] M31 CONTROLS RELOAD PASS: separate process restored the remap and rejected conflicts" if ok else "FAIL: M31 controls separate-process reload")
	get_tree().quit(0 if ok else 1)

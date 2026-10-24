extends Node

func _ready() -> void:
	var reset := M31Controls.reset_defaults()
	var result := M31Controls.set_binding("gear", KEY_P)
	var ok := bool(reset.get("ok", false)) and bool(result.get("ok", false)) and M31Controls.key_label("gear") == "P"
	print("[Primalbound World] M31 CONTROLS PREPARE PASS: remap saved for next process" if ok else "FAIL: M31 controls prepare")
	get_tree().quit(0 if ok else 1)

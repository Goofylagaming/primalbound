extends Node

func _ready() -> void:
	var data := M31Save.new().load_save()
	var ok := M31Save.valid(data)
	if ok:
		var state := M31State.new()
		state.restore(data.state)
		var previous := state.effective_now()
		var forward := state.effective_now(previous + 300000.0)
		var backwards := state.effective_now(previous - 86400000.0)
		ok = forward == previous + 300000.0 and backwards == forward
		ok = ok and M31State.valid_m31_meta(state.m31_meta)
	print("[Primalbound World] M31 CLOCK PASS: backwards time cannot reduce the persisted effective clock" if ok else "FAIL: M31 clock protection")
	get_tree().quit(0 if ok else 1)

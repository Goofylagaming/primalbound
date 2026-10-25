extends Node

func _ready()->void:
	var ok:=M24Music.music_volume==41 and M24Music.effects_volume==73 and M24Music.master_volume==88 and M24Music.ambience_volume==57 and M24Music.ui_volume==46
	ok=ok and M24Music.music_muted and not M24Music.effects_muted
	print("[Primalbound World] M34 PREFERENCE RELOAD PASS: all five independent category levels persist across a fresh process" if ok else "FAIL: M34 preferences did not persist across a fresh process")
	get_tree().quit(0 if ok else 1)

extends Node

func _ready()->void:
	var ok:=M24Music.music_volume==41 and M24Music.effects_volume==73 and M24Music.sfx_volume==73 and M24Music.music_muted and not M24Music.effects_muted
	if ok:
		M24Music.set_master_volume(88);M24Music.set_ambience_volume(57);M24Music.set_ui_volume(46)
		ok=M24Music.master_volume==88 and M24Music.ambience_volume==57 and M24Music.ui_volume==46
	print("[Primalbound World] M34 PREFERENCE MIGRATION PASS: old M24 music/SFX values migrated and new controls saved" if ok else "FAIL: M34 legacy preferences did not migrate")
	get_tree().quit(0 if ok else 1)

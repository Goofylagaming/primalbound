extends Node

func _ready()->void:
	var cfg:=ConfigFile.new()
	cfg.set_value("audio","music_volume",41);cfg.set_value("audio","sfx_volume",73)
	cfg.set_value("audio","music_muted",true);cfg.set_value("audio","sfx_muted",false)
	var path:=M24Music.SETTINGS_PATH
	var ok:=cfg.save(path)==OK
	print("[Primalbound World] M34 PREFERENCE MIGRATION PREPARE PASS: wrote original M24 music/SFX preferences" if ok else "FAIL: M34 legacy preferences could not be saved")
	get_tree().quit(0 if ok else 1)

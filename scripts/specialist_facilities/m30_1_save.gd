class_name M301Save
extends M30Save
## M30.1 writes its extension separately so M30 saves remain untouched.

const M301_PATH := "user://m30_1_progress.json"
const M301_VERSION := 301
const M301_MAX_SAVE_BYTES := 20971520

static func migrate_m30(data:Dictionary) -> Dictionary:
	if not M30Save.valid(data):
		return {}
	var out := data.duplicate(true)
	out.version = M301_VERSION
	out.state.m301_meta = M301State.empty_herbal_meta()
	return out if valid(out) else {}

static func _m30_projection(data:Dictionary) -> Dictionary:
	var base := data.duplicate(true)
	base.version = M30Save.M30_VERSION
	base.state.erase("m301_meta")
	return base

static func valid(data:Variant) -> bool:
	if not data is Dictionary or data.get("version") != M301_VERSION or not data.get("state") is Dictionary:
		return false
	if not M301State.valid_herbal_meta(data.state.get("m301_meta")):
		return false
	return M30Save.valid(_m30_projection(data))

func _read_m301(path:String) -> Dictionary:
	var file := FileAccess.open(path,FileAccess.READ)
	if file == null:
		return {}
	if file.get_length() > M301_MAX_SAVE_BYTES:
		file.close()
		return {}
	var json := JSON.new()
	var error := json.parse(file.get_as_text())
	file.close()
	return json.data if error == OK and valid(json.data) else {}

func load_save(path:String=M301_PATH) -> Dictionary:
	return load_save_with_m30_source(path, M30_PATH)

func load_save_with_m30_source(path:String, source_path:String) -> Dictionary:
	recovered_backup = false
	migrated_legacy = false
	last_error = ""
	var data := _read_m301(path)
	if not data.is_empty():
		return data
	if FileAccess.file_exists(path):
		data = _read_m301(path+".bak")
		recovered_backup = not data.is_empty()
		if not data.is_empty():
			return data
		last_error = "M30.1 save and backup are invalid; no progress was overwritten."
		return {}
	data = _read_m301(path+".bak")
	if not data.is_empty():
		recovered_backup = true
		return data
	if path != M301_PATH and source_path == M30_PATH:
		last_error = "No valid M30.1 save found; no progress was overwritten."
		return {}
	var source := M30Save.new().load_save(source_path)
	if source.is_empty():
		last_error = "No valid M30 source save found; no progress was overwritten."
		return {}
	data = migrate_m30(source)
	migrated_legacy = not data.is_empty()
	if data.is_empty():
		last_error = "M30.1 migration rejected; the M30 source save remains unchanged."
	return data

func write_save(data:Dictionary,path:String=M301_PATH) -> bool:
	last_error = ""
	if not valid(data):
		last_error = "Invalid M30.1 save rejected."
		return false
	var temp := path+".tmp"
	var file := FileAccess.open(temp,FileAccess.WRITE)
	if file == null:
		last_error = "Cannot write M30.1 save."
		return false
	file.store_string(JSON.stringify(data,"",true,true))
	file.flush()
	var error := file.get_error()
	file.close()
	if error != OK or _read_m301(temp).is_empty():
		last_error = "M30.1 save verification failed; the previous save was retained."
		return false
	if FileAccess.file_exists(path):
		if not _read_m301(path).is_empty():
			if DirAccess.copy_absolute(ProjectSettings.globalize_path(path),ProjectSettings.globalize_path(path+".bak")) != OK:
				last_error = "Cannot preserve the M30.1 backup."
				return false
		elif _read_m301(path+".bak").is_empty():
			last_error = "Existing M30.1 save is invalid; it was left untouched."
			return false
	if DirAccess.rename_absolute(ProjectSettings.globalize_path(temp),ProjectSettings.globalize_path(path)) != OK:
		last_error = "Cannot replace M30.1 save; the previous save was retained."
		return false
	return true

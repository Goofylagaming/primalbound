class_name M31Save
extends M301Save
## M31 keeps identity/loadout data in a separate save and never edits M30.1.

const M31_PATH := "user://m31_progress.json"
const M31_VERSION := 310
const M31_MAX_SAVE_BYTES := 20971520

static func migrate_m301(data: Dictionary) -> Dictionary:
	if not M301Save.valid(data):
		return {}
	var out := data.duplicate(true)
	out.version = M31_VERSION
	out.state.m31_meta = M31State.empty_m31_meta()
	return out if valid(out) else {}

static func _m301_projection(data: Dictionary) -> Dictionary:
	var base := data.duplicate(true)
	base.version = M301Save.M301_VERSION
	base.state.erase("m31_meta")
	return base

static func valid(data: Variant) -> bool:
	if not data is Dictionary or data.get("version") != M31_VERSION or not data.get("state") is Dictionary:
		return false
	if not M31State.valid_m31_meta(data.state.get("m31_meta")):
		return false
	return M301Save.valid(_m301_projection(data))

func _read_m31(path: String) -> Dictionary:
	var file := FileAccess.open(path, FileAccess.READ)
	if file == null:
		return {}
	if file.get_length() > M31_MAX_SAVE_BYTES:
		file.close()
		return {}
	var json := JSON.new()
	var error := json.parse(file.get_as_text())
	file.close()
	return json.data if error == OK and valid(json.data) else {}

func load_save(path: String = M31_PATH) -> Dictionary:
	recovered_backup = false
	migrated_legacy = false
	last_error = ""
	var data := _read_m31(path)
	if not data.is_empty():
		return data
	if FileAccess.file_exists(path):
		data = _read_m31(path + ".bak")
		recovered_backup = not data.is_empty()
		if not data.is_empty():
			return data
		last_error = "M31 save and backup are invalid; no progress was overwritten."
		return {}
	data = _read_m31(path + ".bak")
	if not data.is_empty():
		recovered_backup = true
		return data
	if path != M31_PATH:
		last_error = "No valid M31 save found; no progress was overwritten."
		return {}
	var source := M301Save.new().load_save(M301Save.M301_PATH)
	if source.is_empty():
		last_error = "No valid M30.1 source save found; no progress was overwritten."
		return {}
	data = migrate_m301(source)
	migrated_legacy = not data.is_empty()
	if data.is_empty():
		last_error = "M30.1 migration rejected; the source save remains unchanged."
	return data

func write_save(data: Dictionary, path: String = M31_PATH) -> bool:
	last_error = ""
	if not valid(data):
		last_error = "Invalid M31 save rejected."
		return false
	var temp := path + ".tmp"
	var file := FileAccess.open(temp, FileAccess.WRITE)
	if file == null:
		last_error = "Cannot write M31 save."
		return false
	file.store_string(JSON.stringify(data, "", true, true))
	file.flush()
	var error := file.get_error()
	file.close()
	if error != OK or _read_m31(temp).is_empty():
		last_error = "M31 save verification failed; the previous save was retained."
		return false
	if FileAccess.file_exists(path):
		if not _read_m31(path).is_empty():
			if DirAccess.copy_absolute(ProjectSettings.globalize_path(path), ProjectSettings.globalize_path(path + ".bak")) != OK:
				last_error = "Cannot preserve the M31 backup."
				return false
		elif _read_m31(path + ".bak").is_empty():
			last_error = "Existing M31 save is invalid; it was left untouched."
			return false
	if DirAccess.rename_absolute(ProjectSettings.globalize_path(temp), ProjectSettings.globalize_path(path)) != OK:
		last_error = "Cannot replace M31 save; the previous save was retained."
		return false
	return true

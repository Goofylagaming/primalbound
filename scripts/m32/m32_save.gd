class_name M32Save
extends M31Save
## M32 imports a validated M31 checkpoint into a separate, source-preserving save.

const M32_PATH := "user://m32_progress.json"
const M32_VERSION := 320
const M32_MAX_SAVE_BYTES := 20971520

static func migrate_m31(data: Dictionary) -> Dictionary:
	if not M31Save.valid(data):
		return {}
	var out := data.duplicate(true)
	out.version = M32_VERSION
	out.state.m32_meta = M32State.empty_m32_meta()
	return out if valid(out) else {}

static func _m31_projection(data: Dictionary) -> Dictionary:
	var base := data.duplicate(true)
	base.version = M31Save.M31_VERSION
	base.state.erase("m32_meta")
	return base

static func valid(data: Variant) -> bool:
	if not data is Dictionary or data.get("version") != M32_VERSION or not data.get("state") is Dictionary:
		return false
	if not M32State.valid_m32_meta(data.state.get("m32_meta")):
		return false
	return M31Save.valid(_m31_projection(data))

func _read_m32(path: String) -> Dictionary:
	var file := FileAccess.open(path, FileAccess.READ)
	if file == null:
		return {}
	if file.get_length() > M32_MAX_SAVE_BYTES:
		file.close()
		return {}
	var json := JSON.new()
	var error := json.parse(file.get_as_text())
	file.close()
	return json.data if error == OK and valid(json.data) else {}

func load_save(path: String = M32_PATH) -> Dictionary:
	recovered_backup = false
	migrated_legacy = false
	last_error = ""
	var data := _read_m32(path)
	if not data.is_empty():
		return data
	if FileAccess.file_exists(path):
		data = _read_m32(path + ".bak")
		recovered_backup = not data.is_empty()
		if not data.is_empty():
			return data
		last_error = "M32 save and backup are invalid; no progress was overwritten."
		return {}
	data = _read_m32(path + ".bak")
	if not data.is_empty():
		recovered_backup = true
		return data
	if path != M32_PATH:
		last_error = "No valid M32 save found; no progress was overwritten."
		return {}
	var source := M31Save.new().load_save(M31Save.M31_PATH)
	if source.is_empty():
		last_error = "No valid M31 source save found; no progress was overwritten."
		return {}
	data = migrate_m31(source)
	migrated_legacy = not data.is_empty()
	if data.is_empty():
		last_error = "M31 migration rejected; the source save remains unchanged."
	return data

func write_save(data: Dictionary, path: String = M32_PATH) -> bool:
	last_error = ""
	if not valid(data):
		last_error = "Invalid M32 save rejected."
		return false
	var temp := path + ".tmp"
	var file := FileAccess.open(temp, FileAccess.WRITE)
	if file == null:
		last_error = "Cannot write M32 save."
		return false
	file.store_string(JSON.stringify(data, "", true, true))
	file.flush()
	var error := file.get_error()
	file.close()
	if error != OK or _read_m32(temp).is_empty():
		last_error = "M32 save verification failed; the previous save was retained."
		return false
	if FileAccess.file_exists(path):
		if not _read_m32(path).is_empty():
			if DirAccess.copy_absolute(ProjectSettings.globalize_path(path), ProjectSettings.globalize_path(path + ".bak")) != OK:
				last_error = "Cannot preserve the M32 backup."
				return false
		elif _read_m32(path + ".bak").is_empty():
			last_error = "Existing M32 save is invalid; it was left untouched."
			return false
	if DirAccess.rename_absolute(ProjectSettings.globalize_path(temp), ProjectSettings.globalize_path(path)) != OK:
		last_error = "Cannot replace M32 save; the previous save was retained."
		return false
	return true

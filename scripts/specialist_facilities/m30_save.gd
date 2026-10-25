class_name M30Save
extends ContractSave

const M30_PATH := "user://m30_progress.json"
const M30_VERSION := 300
const M30_MAX_SAVE_BYTES := 20971520
static func migrate_m29(data:Dictionary) -> Dictionary:
	if not ContractSave.valid(data):
		return {}
	var out := data.duplicate(true)
	out.version = M30_VERSION
	var nursery:Dictionary = out.state.get("nursery", {})
	out.state.facility_meta = M30State.empty_facility_meta(int(nursery.get("level", 0)))
	return out if valid(out) else {}

static func _base_m29_valid(data:Variant) -> bool:
	if not data is Dictionary or not data.get("state") is Dictionary:
		return false
	var base:Dictionary = data.duplicate(true)
	base.version = ContractSave.CONTRACT_VERSION
	# Keep facility_meta in this compatibility projection. NurserySave uses the
	# M30 Nursery level to validate legitimate extra incubator slots.
	return ContractSave.valid(base)

static func valid(data:Variant) -> bool:
	if not data is Dictionary or data.get("version") != M30_VERSION or not data.get("state") is Dictionary:
		return false
	if not _base_m29_valid(data):
		return false
	var nursery:Dictionary = data.state.get("nursery", {})
	return M30State.valid_facility_meta(data.state.get("facility_meta"), int(nursery.get("level", -1)))

func _read_m30(path:String) -> Dictionary:
	var file := FileAccess.open(path, FileAccess.READ)
	if file == null:
		return {}
	if file.get_length() > M30_MAX_SAVE_BYTES:
		file.close()
		return {}
	var json := JSON.new()
	var error := json.parse(file.get_as_text())
	file.close()
	return json.data if error == OK and valid(json.data) else {}

func load_save(path:String=M30_PATH) -> Dictionary:
	return load_save_with_m29_source(path, ContractSave.CONTRACT_PATH)

func load_save_with_m29_source(path:String, source_path:String) -> Dictionary:
	recovered_backup = false
	migrated_legacy = false
	last_error = ""
	var data := _read_m30(path)
	if not data.is_empty():
		return data
	if FileAccess.file_exists(path):
		data = _read_m30(path + ".bak")
		recovered_backup = not data.is_empty()
		if not data.is_empty():
			return data
		last_error = "M30 save and backup are invalid; no progress was overwritten."
		return {}
	data = _read_m30(path + ".bak")
	if not data.is_empty():
		recovered_backup = true
		return data
	if path != M30_PATH and source_path == ContractSave.CONTRACT_PATH:
		last_error = "No valid M30 save found; no progress was overwritten."
		return {}
	var source_store := ContractSave.new()
	var source := source_store.load_save(source_path)
	if source.is_empty():
		last_error = "No valid M29 or earlier source save found; no progress was overwritten."
		return {}
	data = migrate_m29(source)
	migrated_legacy = not data.is_empty()
	if data.is_empty():
		last_error = "M29 migration rejected; the source save remains unchanged."
	return data

func write_save(data:Dictionary, path:String=M30_PATH) -> bool:
	last_error = ""
	if not valid(data):
		last_error = "Invalid M30 save rejected."
		return false
	var temp := path + ".tmp"
	var file := FileAccess.open(temp, FileAccess.WRITE)
	if file == null:
		last_error = "Cannot write M30 save."
		return false
	file.store_string(JSON.stringify(data, "", true, true))
	file.flush()
	var error := file.get_error()
	file.close()
	if error != OK or _read_m30(temp).is_empty():
		last_error = "M30 save verification failed; the previous save was retained."
		return false
	if FileAccess.file_exists(path):
		if not _read_m30(path).is_empty():
			if DirAccess.copy_absolute(ProjectSettings.globalize_path(path), ProjectSettings.globalize_path(path + ".bak")) != OK:
				last_error = "Cannot preserve the M30 backup."
				return false
		elif _read_m30(path + ".bak").is_empty():
			last_error = "Existing M30 save is invalid; it was left untouched."
			return false
	if DirAccess.rename_absolute(ProjectSettings.globalize_path(temp), ProjectSettings.globalize_path(path)) != OK:
		last_error = "Cannot replace M30 save; the previous save was retained."
		return false
	return true

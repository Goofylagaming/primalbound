class_name ContractSave
extends ProfessionSave
## M29 uses schema 290 and imports a validated M28 profile into its own file.

const CONTRACT_PATH := "user://m29_progress.json"
const CONTRACT_VERSION := 290
const CONTRACT_MAX_SAVE_BYTES := 16777216

static func migrate_m28(data: Dictionary) -> Dictionary:
	if not ProfessionSave.valid(data):
		return {}
	var out := data.duplicate(true)
	out.version = CONTRACT_VERSION
	out.state.contract_meta = ContractState.empty_contract_meta()
	return out if valid(out) else {}

static func _base_m28_valid(data: Dictionary) -> bool:
	if not data is Dictionary or not data.get("state") is Dictionary:
		return false
	var base := data.duplicate(true)
	base.version = ProfessionSave.PROFESSION_VERSION
	base.state.erase("contract_meta")
	return ProfessionSave.valid(base)

static func valid(data: Variant) -> bool:
	if not data is Dictionary or data.get("version") != CONTRACT_VERSION or not data.get("state") is Dictionary:
		return false
	if not _base_m28_valid(data):
		return false
	return ContractState.valid_contract_meta(data.state.get("contract_meta"))

func _read_contract(path: String) -> Dictionary:
	var file := FileAccess.open(path, FileAccess.READ)
	if file == null:
		return {}
	if file.get_length() > CONTRACT_MAX_SAVE_BYTES:
		file.close()
		return {}
	var json := JSON.new()
	var error := json.parse(file.get_as_text())
	file.close()
	return json.data if error == OK and valid(json.data) else {}

func load_save(path: String = CONTRACT_PATH) -> Dictionary:
	return load_save_with_legacy_source(path, ProfessionSave.PROFESSION_PATH)

func load_save_with_legacy_source(path: String, source_path: String) -> Dictionary:
	recovered_backup = false
	migrated_legacy = false
	last_error = ""
	var data := _read_contract(path)
	if not data.is_empty():
		return data
	if FileAccess.file_exists(path):
		data = _read_contract(path + ".bak")
		recovered_backup = not data.is_empty()
		if not data.is_empty():
			return data
		last_error = "M29 save and backup are invalid; no progress was overwritten."
		return {}
	data = _read_contract(path + ".bak")
	if not data.is_empty():
		recovered_backup = true
		return data
	if path != CONTRACT_PATH and source_path == ProfessionSave.PROFESSION_PATH:
		last_error = "No valid M29 save found; no progress was overwritten."
		return {}
	var source := ProfessionSave.new().load_save(source_path)
	if source.is_empty():
		last_error = "No valid M28 source save found; no progress was overwritten."
		return {}
	data = migrate_m28(source)
	migrated_legacy = not data.is_empty()
	if data.is_empty():
		last_error = "M28 migration rejected; the source save remains unchanged."
	return data

func write_save(data: Dictionary, path: String = CONTRACT_PATH) -> bool:
	last_error = ""
	if not valid(data):
		last_error = "Invalid M29 save rejected."
		return false
	var temp := path + ".tmp"
	var file := FileAccess.open(temp, FileAccess.WRITE)
	if file == null:
		last_error = "Cannot write M29 save."
		return false
	file.store_string(JSON.stringify(data, "", true, true))
	file.flush()
	var error := file.get_error()
	file.close()
	if error != OK or _read_contract(temp).is_empty():
		last_error = "M29 save verification failed; the previous save was retained."
		return false
	if FileAccess.file_exists(path):
		if not _read_contract(path).is_empty():
			if DirAccess.copy_absolute(ProjectSettings.globalize_path(path), ProjectSettings.globalize_path(path + ".bak")) != OK:
				last_error = "Cannot preserve the M29 backup."
				return false
		elif _read_contract(path + ".bak").is_empty():
			last_error = "Existing M29 save is invalid; it was left untouched."
			return false
	if DirAccess.rename_absolute(ProjectSettings.globalize_path(temp), ProjectSettings.globalize_path(path)) != OK:
		last_error = "Cannot replace M29 save; the previous save was retained."
		return false
	return true

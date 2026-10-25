extends Node
## Local profile directory. Credentials and cloud session tokens are never written here.

const STORE_PATH := "user://m36_profiles.json"
const TEST_STORE_PATH := "user://m36_test_profiles.json"
const TEST_SAVE_ROOT := "user://m36_test_profiles"
const TEST_LEGACY_PATH := "user://m36_test_legacy.json"
const STORE_SCHEMA := 360
const MAX_PROFILES := 8

var profiles: Array[Dictionary] = []
var active_profile_id := ""
var last_error := ""
var store_path := STORE_PATH
var test_mode := false
var legacy_path := M33Save.M33_PATH

func _ready() -> void:
	for arg in OS.get_cmdline_user_args():
		if str(arg).begins_with("--m36-"):
			test_mode = true
			store_path = TEST_STORE_PATH
			legacy_path = TEST_LEGACY_PATH
			break
	_load_catalog()
	if profiles.is_empty():
		profiles.append(_record("local-main", "Local Profile"))
		active_profile_id = "local-main"
		_save_catalog()
	elif _find(active_profile_id).is_empty():
		active_profile_id = str(profiles[0].id)
		_save_catalog()

func profile_path(profile_id: String = "") -> String:
	var resolved := profile_id if not profile_id.is_empty() else active_profile_id
	if not M36Save.profile_id_valid(resolved):
		return ""
	var folder := TEST_SAVE_ROOT if test_mode else "user://m36_profiles"
	return "%s/%s/world.json" % [folder, resolved]

func legacy_save_paths() -> Array[String]:
	if test_mode:
		return [legacy_path, legacy_path + ".bak"]
	return [M33Save.M33_PATH, M33Save.M33_PATH + ".bak", M32Save.M32_PATH, M32Save.M32_PATH + ".bak", M31Save.M31_PATH, M31Save.M31_PATH + ".bak", M301Save.M301_PATH, M301Save.M301_PATH + ".bak", MissionLodgeSave.LODGE_PATH, MissionLodgeSave.LODGE_PATH + ".bak"]

func active_profile() -> Dictionary:
	return _find(active_profile_id).duplicate(true)

func list_profiles() -> Array[Dictionary]:
	var result: Array[Dictionary] = []
	for profile in profiles:
		result.append(profile.duplicate(true))
	return result

func set_active(profile_id: String) -> bool:
	if _find(profile_id).is_empty():
		last_error = "That local profile no longer exists."
		return false
	active_profile_id = profile_id
	return _save_catalog()

func create_local_profile(display_name: String) -> String:
	var clean := display_name.strip_edges()
	if profiles.size() >= MAX_PROFILES:
		last_error = "This device already has the maximum of %d profiles." % MAX_PROFILES
		return ""
	if clean.is_empty() or clean.length() > 32:
		last_error = "Profile names must be between 1 and 32 characters."
		return ""
	for profile in profiles:
		if str(profile.name).to_lower() == clean.to_lower():
			last_error = "A profile with that name already exists."
			return ""
	var id := Crypto.new().generate_random_bytes(16).hex_encode()
	profiles.append(_record(id, clean))
	if not _save_catalog():
		profiles.pop_back()
		return ""
	return id

func create_profile_from_payload(display_name: String, payload: Dictionary, cloud_user_id: String = "", cloud_username: String = "", cloud_revision: int = 0, cloud_updated_at: String = "") -> String:
	var clean := display_name.strip_edges()
	if profiles.size() >= MAX_PROFILES or clean.is_empty() or clean.length() > 32:
		last_error = "A new local profile could not be created. Check the profile limit and name length."
		return ""
	for profile in profiles:
		if str(profile.name).to_lower() == clean.to_lower():
			last_error = "A profile with that name already exists."
			return ""
	if not M33Save.valid(payload):
		last_error = "The selected campaign data failed validation."
		return ""
	var id := Crypto.new().generate_random_bytes(16).hex_encode()
	var store := M36Save.new()
	if not store.write_profile(id, payload, profile_path(id)):
		last_error = store.last_error
		return ""
	var record := _record(id, clean)
	if not cloud_user_id.is_empty():
		record.cloud_user_id = cloud_user_id
		record.cloud_username = cloud_username
		record.cloud_profile_id = "main"
		record.cloud_revision = cloud_revision
		record.cloud_updated_at = cloud_updated_at
		record.cloud_checksum = M36Save.payload_checksum(payload)
	profiles.append(record)
	if not _save_catalog():
		profiles.pop_back()
		DirAccess.remove_absolute(ProjectSettings.globalize_path(profile_path(id)))
		return ""
	return id

func link_account(profile_id: String, user_id: String, username: String, cloud_profile_id: String) -> bool:
	if not M36Save.profile_id_valid(profile_id) or not str(cloud_profile_id).is_valid_identifier() or user_id.is_empty() or username.is_empty():
		last_error = "The cloud account details could not be linked to this profile."
		return false
	var index := _index(profile_id)
	if index < 0:
		last_error = "That local profile no longer exists."
		return false
	profiles[index].cloud_user_id = user_id
	profiles[index].cloud_username = username
	profiles[index].cloud_profile_id = cloud_profile_id
	return _save_catalog()

func record_cloud_revision(profile_id: String, revision: int, updated_at: String, checksum: String) -> bool:
	var index := _index(profile_id)
	if index < 0 or revision < 0 or checksum.length() > 64:
		last_error = "Invalid cloud revision metadata."
		return false
	profiles[index].cloud_revision = revision
	profiles[index].cloud_updated_at = updated_at
	profiles[index].cloud_checksum = checksum
	return _save_catalog()

func unlink_account(profile_id: String) -> bool:
	var index := _index(profile_id)
	if index < 0:
		return false
	profiles[index].cloud_user_id = ""
	profiles[index].cloud_username = ""
	profiles[index].cloud_profile_id = ""
	profiles[index].cloud_revision = 0
	profiles[index].cloud_updated_at = ""
	profiles[index].cloud_checksum = ""
	return _save_catalog()

func _record(id: String, display_name: String) -> Dictionary:
	return {"id": id, "name": display_name, "cloud_user_id": "", "cloud_username": "", "cloud_profile_id": "", "cloud_revision": 0, "cloud_updated_at": "", "cloud_checksum": ""}

func _find(profile_id: String) -> Dictionary:
	var index := _index(profile_id)
	return profiles[index] if index >= 0 else {}

func _index(profile_id: String) -> int:
	for index in range(profiles.size()):
		if str(profiles[index].get("id", "")) == profile_id:
			return index
	return -1

func _load_catalog() -> void:
	last_error = ""
	var data := _read_catalog(store_path)
	if data.is_empty():
		data = _read_catalog(store_path + ".bak")
	if data.is_empty():
		if FileAccess.file_exists(store_path):
			last_error = "The profile list is damaged; the default local profile will be used."
		return
	profiles.clear()
	for item in data.get("profiles", []):
		if item is Dictionary and _valid_record(item):
			profiles.append(_normalize_record(item))
	if profiles.size() > MAX_PROFILES:
		profiles.resize(MAX_PROFILES)
	active_profile_id = str(data.get("active_profile_id", ""))

func _read_catalog(path: String) -> Dictionary:
	if not FileAccess.file_exists(path):
		return {}
	var file := FileAccess.open(path, FileAccess.READ)
	if file == null or file.get_length() > 262144:
		if file != null:
			file.close()
		return {}
	var json := JSON.new()
	var error := json.parse(file.get_as_text())
	file.close()
	if error != OK or not json.data is Dictionary or int(json.data.get("schema_version", 0)) != STORE_SCHEMA or not json.data.get("profiles") is Array:
		return {}
	return json.data

func _valid_record(value: Dictionary) -> bool:
	return M36Save.profile_id_valid(str(value.get("id", ""))) and str(value.get("name", "")).length() <= 32

func _normalize_record(value: Dictionary) -> Dictionary:
	var record := _record(str(value.id), str(value.name))
	for key in ["cloud_user_id", "cloud_username", "cloud_profile_id", "cloud_updated_at", "cloud_checksum"]:
		record[key] = str(value.get(key, ""))
	record.cloud_revision = maxi(0, int(value.get("cloud_revision", 0)))
	return record

func _save_catalog() -> bool:
	var data := {"schema_version": STORE_SCHEMA, "active_profile_id": active_profile_id, "profiles": profiles.duplicate(true)}
	var temp := store_path + ".tmp"
	if not _write_catalog(temp, data) or _read_catalog(temp).is_empty():
		last_error = "Could not verify the local profile list; the previous list was retained."
		return false
	if FileAccess.file_exists(store_path):
		var old := _read_catalog(store_path)
		if old.is_empty():
			if _read_catalog(store_path + ".bak").is_empty():
				last_error = "The existing profile list is invalid and was left untouched."
				return false
		else:
			var backup_temp := store_path + ".bak.next"
			if not _write_catalog(backup_temp, old):
				last_error = "Could not preserve the previous profile list."
				return false
			var backup_path := ProjectSettings.globalize_path(store_path + ".bak")
			if FileAccess.file_exists(store_path + ".bak"):
				DirAccess.remove_absolute(backup_path)
			if DirAccess.rename_absolute(ProjectSettings.globalize_path(backup_temp), backup_path) != OK:
				last_error = "Could not install the profile list backup."
				return false
	if DirAccess.rename_absolute(ProjectSettings.globalize_path(temp), ProjectSettings.globalize_path(store_path)) != OK:
		last_error = "Could not save the local profile list."
		return false
	return true

func _write_catalog(path: String, data: Dictionary) -> bool:
	var file := FileAccess.open(path, FileAccess.WRITE)
	if file == null:
		return false
	file.store_string(JSON.stringify(data, "", true, true))
	file.flush()
	var error := file.get_error()
	file.close()
	return error == OK

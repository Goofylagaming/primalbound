class_name M36Save
extends M33Save
## M36 wraps the verified M33 World payload in a checksummed, per-profile save envelope.

const M36_SCHEMA := 360
const MAX_ENVELOPE_BYTES := M33Save.M33_MAX_SAVE_BYTES + 65536
const HISTORY_LIMIT := 10

var recovered_history := false
var loaded_revision := 0

static func profile_id_valid(profile_id: String) -> bool:
	if profile_id.is_empty() or profile_id.length() > 48:
		return false
	var expression := RegEx.new()
	expression.compile("^[A-Za-z0-9_-]{1,48}$")
	return expression.search(profile_id) != null

static func payload_checksum(payload: Dictionary) -> String:
	return payload_json(payload).sha256_text()

static func legacy_payload_checksum(payload: Dictionary) -> String:
	# M36.0-M36.5 envelopes used this pre-roundtrip canonical hash.
	# Read compatibility must retain it for existing verified player backups.
	return JSON.stringify(_canonical_value(payload), "", true, true).sha256_text()

static func payload_json(payload: Dictionary) -> String:
	# JSON converts all dictionary keys to strings and may normalize numeric
	# representations. Hash the *serialized* payload that will be reloaded,
	# not an in-memory variant that can stringify differently on disk.
	var parsed: Variant = JSON.parse_string(JSON.stringify(payload, "", true, true))
	if not parsed is Dictionary:
		return ""
	return JSON.stringify(_canonical_value(parsed), "", true, true)

static func _canonical_value(value: Variant) -> Variant:
	if value is Dictionary:
		var normalized: Dictionary = {}
		for key in value:
			normalized[key] = _canonical_value(value[key])
		return normalized
	if value is Array:
		var normalized: Array = []
		for item in value:
			normalized.append(_canonical_value(item))
		return normalized
	if value is float and is_equal_approx(value, roundf(value)):
		return roundi(value)
	return value

static func envelope(profile_id: String, revision: int, payload: Dictionary) -> Dictionary:
	return {
		"schema_version": M36_SCHEMA,
		"profile_id": profile_id,
		"revision": revision,
		"updated_at": Time.get_datetime_string_from_system(true, true),
		"payload_sha256": payload_checksum(payload),
		"payload": payload.duplicate(true)
	}

static func valid_envelope(value: Variant, expected_profile_id: String = "") -> bool:
	if not value is Dictionary or int(value.get("schema_version", 0)) != M36_SCHEMA:
		return false
	var profile_id := str(value.get("profile_id", ""))
	if not profile_id_valid(profile_id) or (not expected_profile_id.is_empty() and profile_id != expected_profile_id):
		return false
	if int(value.get("revision", 0)) < 1 or not value.get("payload") is Dictionary:
		return false
	var payload: Dictionary = value.payload
	if not M33Save.valid(payload):
		return false
	var expected := str(value.get("payload_sha256", ""))
	return expected == payload_checksum(payload) or expected == legacy_payload_checksum(payload)

static func payload_from_envelope(value: Dictionary, expected_profile_id: String = "") -> Dictionary:
	return value.payload.duplicate(true) if valid_envelope(value, expected_profile_id) else {}

func read_envelope(path: String, expected_profile_id: String = "") -> Dictionary:
	if not FileAccess.file_exists(path):
		return {}
	var file := FileAccess.open(path, FileAccess.READ)
	if file == null:
		return {}
	if file.get_length() > MAX_ENVELOPE_BYTES:
		file.close()
		return {}
	var json := JSON.new()
	var error := json.parse(file.get_as_text())
	file.close()
	return json.data if error == OK and valid_envelope(json.data, expected_profile_id) else {}

func load_profile(profile_id: String, path: String, legacy_path: String = M33Save.M33_PATH) -> Dictionary:
	last_error = ""
	recovered_backup = false
	recovered_history = false
	migrated_legacy = false
	loaded_revision = 0
	if not profile_id_valid(profile_id):
		last_error = "Invalid local profile; no save was opened."
		return {}
	var data := read_envelope(path, profile_id)
	if not data.is_empty():
		loaded_revision = int(data.revision)
		return data.payload.duplicate(true)
	if FileAccess.file_exists(path):
		data = read_envelope(path + ".bak", profile_id)
		if not data.is_empty():
			recovered_backup = true
			loaded_revision = int(data.revision)
			return data.payload.duplicate(true)
		data = _newest_history(path, profile_id)
		if not data.is_empty():
			recovered_history = true
			loaded_revision = int(data.revision)
			return data.payload.duplicate(true)
		last_error = "This profile save is damaged and no valid recovery copy exists. It was left untouched."
		return {}
	data = read_envelope(path + ".bak", profile_id)
	if not data.is_empty():
		recovered_backup = true
		loaded_revision = int(data.revision)
		return data.payload.duplicate(true)
	data = _newest_history(path, profile_id)
	if not data.is_empty():
		recovered_history = true
		loaded_revision = int(data.revision)
		return data.payload.duplicate(true)
	# Migrate by reading the legacy M33/M32 chain and writing only the new profile file.
	var legacy := M33Save.new()
	var payload: Dictionary = legacy.load_save(legacy_path)
	if not payload.is_empty() and M33Save.valid(payload):
		migrated_legacy = true
		return payload
	last_error = legacy.last_error if not legacy.last_error.is_empty() else "No save exists for this profile yet."
	return {}

func write_profile(profile_id: String, payload: Dictionary, path: String) -> bool:
	last_error = ""
	if not profile_id_valid(profile_id) or not M33Save.valid(payload):
		last_error = "Invalid M36 profile save rejected."
		return false
	if DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path(path.get_base_dir())) != OK:
		last_error = "Could not prepare this profile's local save folder."
		return false
	var current := read_envelope(path, profile_id)
	if FileAccess.file_exists(path) and current.is_empty():
		var backup := read_envelope(path + ".bak", profile_id)
		if backup.is_empty():
			backup = _newest_history(path, profile_id)
		if backup.is_empty():
			last_error = "The existing save is invalid and has no valid recovery copy; it was not replaced."
			return false
		current = backup
	var next_revision := int(current.get("revision", 0)) + 1
	var next := envelope(profile_id, next_revision, payload)
	var temp := path + ".tmp"
	if not _write_json(temp, next) or read_envelope(temp, profile_id).is_empty():
		last_error = "M36 save verification failed; the previous save was retained."
		return false
	if FileAccess.file_exists(path) and not current.is_empty():
		if not _archive_envelope(path, current):
			DirAccess.remove_absolute(ProjectSettings.globalize_path(temp))
			last_error = "Could not preserve the previous save; no new save was installed."
			return false
	if DirAccess.rename_absolute(ProjectSettings.globalize_path(temp), ProjectSettings.globalize_path(path)) != OK:
		last_error = "Could not install the new M36 save; the previous save was retained."
		return false
	loaded_revision = next_revision
	migrated_legacy = false
	return true

func export_profile(profile_id: String, path: String, export_path: String) -> bool:
	var source := read_envelope(path, profile_id)
	if source.is_empty():
		last_error = "There is no valid save to export for this profile."
		return false
	if not _write_json(export_path, source):
		last_error = "Could not write the exported recovery file."
		return false
	return true

func import_profile(export_path: String) -> Dictionary:
	var file := FileAccess.open(export_path, FileAccess.READ)
	if file == null or file.get_length() > MAX_ENVELOPE_BYTES:
		if file != null:
			file.close()
		last_error = "The selected recovery file could not be read."
		return {}
	var json := JSON.new()
	var error := json.parse(file.get_as_text())
	file.close()
	if error != OK or not valid_envelope(json.data):
		last_error = "The selected recovery file failed validation; no profile was changed."
		return {}
	return json.data.duplicate(true)

func history(profile_id: String, path: String) -> Array[Dictionary]:
	var out: Array[Dictionary] = []
	var folder := _history_dir(path)
	var dir := DirAccess.open(folder)
	if dir == null:
		return out
	dir.list_dir_begin()
	var file_name := dir.get_next()
	while not file_name.is_empty():
		if not dir.current_is_dir() and file_name.ends_with(".json"):
			var data := read_envelope(folder.path_join(file_name), profile_id)
			if not data.is_empty():
				out.append({"revision": int(data.revision), "updated_at": str(data.updated_at), "path": folder.path_join(file_name)})
		file_name = dir.get_next()
	dir.list_dir_end()
	out.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return int(a.revision) > int(b.revision))
	return out

func restore_history(profile_id: String, path: String, history_path: String) -> bool:
	var selected := read_envelope(history_path, profile_id)
	if selected.is_empty():
		last_error = "That recovery point is no longer valid."
		return false
	return write_profile(profile_id, selected.payload, path)

func _newest_history(path: String, profile_id: String) -> Dictionary:
	var entries := history(profile_id, path)
	for entry in entries:
		var value := read_envelope(str(entry.path), profile_id)
		if not value.is_empty():
			return value
	return {}

func _archive_envelope(path: String, value: Dictionary) -> bool:
	var global_path := ProjectSettings.globalize_path(path)
	var folder := _history_dir(path)
	var global_folder := ProjectSettings.globalize_path(folder)
	if DirAccess.make_dir_recursive_absolute(global_folder) != OK:
		return false
	var history_path := folder.path_join("revision-%010d.json" % int(value.revision))
	if not _write_json(history_path, value):
		return false
	var backup_temp := path + ".bak.next"
	if not _write_json(backup_temp, value):
		return false
	var backup_global := ProjectSettings.globalize_path(path + ".bak")
	if FileAccess.file_exists(path + ".bak") and DirAccess.remove_absolute(backup_global) != OK:
		return false
	if DirAccess.rename_absolute(ProjectSettings.globalize_path(backup_temp), backup_global) != OK:
		return false
	_prune_history(path, value)
	return true

func _prune_history(path: String, newest: Dictionary) -> void:
	var entries := history(str(newest.profile_id), path)
	var keep := HISTORY_LIMIT
	for i in range(entries.size()):
		if i >= keep:
			DirAccess.remove_absolute(ProjectSettings.globalize_path(str(entries[i].path)))

func _history_dir(path: String) -> String:
	return path + ".history"

func _write_json(path: String, value: Dictionary) -> bool:
	var file := FileAccess.open(path, FileAccess.WRITE)
	if file == null:
		return false
	file.store_string(JSON.stringify(value, "", true, true))
	file.flush()
	var error := file.get_error()
	file.close()
	return error == OK

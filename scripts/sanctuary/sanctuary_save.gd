class_name SanctuarySave
extends FrontierSave
## M5 remains type-compatible with the frontier runtime but uses distinct names
## for its path and version so no inherited M4 constant is shadowed.

const SAVE_PATH := "user://m5_progress.json"
const SAVE_VERSION := 5

static func valid(data: Variant) -> bool:
	if not data is Dictionary or data.get("version") != SAVE_VERSION:
		return false

	# Reuse M4's rigorously tested frontier validation against a detached copy,
	# then validate the companion fields introduced by M5. M4's real save and
	# constants are never changed or read by this operation.
	var frontier_copy: Dictionary = data.duplicate(true)
	frontier_copy["version"] = FrontierSave.VERSION
	if not FrontierSave.valid(frontier_copy):
		return false

	var state: Variant = data.get("state")
	if not state is Dictionary:
		return false
	var unlocked: Variant = state.get("unlocked_companions")
	var active: Variant = state.get("active_companion")
	var xp_values: Variant = state.get("companion_xp")
	if not unlocked is Array or unlocked.is_empty() or unlocked.size() > CompanionCatalog.ORDER.size():
		return false
	if not active is String or not xp_values is Dictionary:
		return false

	var seen: Array[String] = []
	for value in unlocked:
		if not value is String:
			return false
		var id := str(value)
		if not CompanionCatalog.valid_id(id) or seen.has(id):
			return false
		seen.append(id)
	if not seen.has("ember") or not seen.has(str(active)):
		return false
	if xp_values.size() != seen.size():
		return false
	for id in xp_values:
		if not id is String or not seen.has(str(id)):
			return false
		if not SaveStore._integer(xp_values[id], 0, CompanionCatalog.MAX_XP):
			return false

	# A manually edited save cannot claim a companion before its authored gate.
	if seen.has("cinder") and int(state.get("frontier", 1)) <= 10:
		return false
	var landmarks: Array = state.get("landmarks", [])
	var dungeon_claims: Array = state.get("dungeon_claims", [])
	if seen.has("tide") and (landmarks.size() < 3 or dungeon_claims.size() < 1):
		return false
	return true

func _read(path: String) -> Dictionary:
	var file := FileAccess.open(path, FileAccess.READ)
	if file == null:
		return {}
	if file.get_length() > 262144:
		file.close()
		return {}
	var json := JSON.new()
	var error := json.parse(file.get_as_text())
	file.close()
	if error != OK or not SanctuarySave.valid(json.data):
		return {}
	var normalized: Dictionary = json.data
	for key in ["coins", "pack_level", "weapon_level", "armour_level", "frontier", "bond_xp", "quest"]:
		normalized.state[key] = int(normalized.state[key])
	for key in ["inventory", "bank", "xp", "companion_xp"]:
		for item in normalized.state[key]:
			normalized.state[key][item] = int(normalized.state[key][item])
	normalized.version = int(normalized.version)
	normalized.region = int(normalized.region)
	return normalized

func load_save(path: String = SAVE_PATH) -> Dictionary:
	recovered_backup = false
	last_error = ""
	var data := _read(path)
	if data.is_empty():
		data = _read(path + ".bak")
		recovered_backup = not data.is_empty()
	if data.is_empty():
		last_error = "No valid M5 save found; no progress was overwritten."
	return data

func write_save(data: Dictionary, path: String = SAVE_PATH) -> bool:
	last_error = ""
	if not SanctuarySave.valid(data):
		last_error = "Invalid M5 save rejected."
		return false
	var temporary_path := path + ".tmp"
	var file := FileAccess.open(temporary_path, FileAccess.WRITE)
	if file == null:
		last_error = "Cannot write save. Check disk space and permissions."
		return false
	file.store_string(JSON.stringify(data, "", true, true))
	file.flush()
	var error := file.get_error()
	file.close()
	if error != OK or _read(temporary_path).is_empty():
		last_error = "Save verification failed; previous save retained."
		return false
	if not _read(path).is_empty():
		if DirAccess.copy_absolute(
			ProjectSettings.globalize_path(path),
			ProjectSettings.globalize_path(path + ".bak")
		) != OK:
			last_error = "Cannot preserve save backup."
			return false
	if DirAccess.rename_absolute(
		ProjectSettings.globalize_path(temporary_path),
		ProjectSettings.globalize_path(path)
	) != OK:
		last_error = "Cannot replace save; previous save retained."
		return false
	return true

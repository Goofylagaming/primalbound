class_name SanctuarySave
extends FrontierSave
## M5 uses a new file and schema. M4 progress remains untouched and loadable on M4.

const PATH := "user://m5_progress.json"
const VERSION := 5

static func valid(data: Variant) -> bool:
	if not data is Dictionary or data.get("version") != VERSION:
		return false
	var base: Dictionary = data.duplicate(true)
	base["version"] = FrontierSave.VERSION
	if not FrontierSave.valid(base):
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
		if not integer(xp_values[id], 0, CompanionCatalog.MAX_XP):
			return false
	if seen.has("cinder") and int(state.frontier) <= 10:
		return false
	if seen.has("tide") and (state.landmarks.size() < 3 or state.dungeon_claims.size() < 1):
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
	var err := json.parse(file.get_as_text())
	file.close()
	if err != OK or not SanctuarySave.valid(json.data):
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

func load_save(path: String = PATH) -> Dictionary:
	recovered_backup = false
	last_error = ""
	var data := _read(path)
	if data.is_empty():
		data = _read(path + ".bak")
		recovered_backup = not data.is_empty()
	if data.is_empty():
		last_error = "No valid M5 save found; no progress was overwritten."
	return data

func write_save(data: Dictionary, path: String = PATH) -> bool:
	last_error = ""
	if not SanctuarySave.valid(data):
		last_error = "Invalid M5 save rejected."
		return false
	var temp := path + ".tmp"
	var file := FileAccess.open(temp, FileAccess.WRITE)
	if file == null:
		last_error = "Cannot write save. Check disk space and permissions."
		return false
	file.store_string(JSON.stringify(data, "", true, true))
	file.flush()
	var err := file.get_error()
	file.close()
	if err != OK or _read(temp).is_empty():
		last_error = "Save verification failed; previous save retained."
		return false
	if not _read(path).is_empty():
		if DirAccess.copy_absolute(ProjectSettings.globalize_path(path), ProjectSettings.globalize_path(path + ".bak")) != OK:
			last_error = "Cannot preserve save backup."
			return false
	if DirAccess.rename_absolute(ProjectSettings.globalize_path(temp), ProjectSettings.globalize_path(path)) != OK:
		last_error = "Cannot replace save; previous save retained."
		return false
	return true

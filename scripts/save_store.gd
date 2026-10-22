class_name SaveStore
extends RefCounted

const DEFAULT_PATH := "user://m3_progress.json"
const VERSION := 2
var last_error := ""
var recovered_backup := false

static func _integer(value: Variant, lo: int, hi: int) -> bool:
	return (value is int or value is float) and is_finite(float(value)) and float(value) == floor(float(value)) and float(value) >= lo and float(value) <= hi

static func valid(data: Variant) -> bool:
	if not data is Dictionary or data.get("version") != VERSION:
		return false
	var state: Variant = data.get("state")
	if not state is Dictionary:
		return false
	if not state.get("inventory") is Dictionary or not state.get("xp") is Dictionary or not state.get("spear") is bool:
		return false
	var total := 0
	for key in state["inventory"]:
		if not AdventureState.ITEMS.has(key) or not _integer(state["inventory"][key], 0, AdventureState.CAPACITY):
			return false
		total += int(state["inventory"][key])
	if total > AdventureState.CAPACITY:
		return false
	for key in state["xp"]:
		if not AdventureState.SKILLS.has(key) or not _integer(state["xp"][key], 0, 100000):
			return false
	if not _integer(state.get("quest"),0,5) or not _integer(state.get("bond_xp"),0,100000):
		return false
	if not state.get("defeated") is Array or state["defeated"].size() > 3:
		return false
	var seen: Array = []
	for id in state["defeated"]:
		if not ["stalker_a", "stalker_b", "alpha"].has(id) or seen.has(id):
			return false
		seen.append(id)
	if int(state["quest"]) >= 2 and not state["spear"]:
		return false
	if int(state["quest"]) >= 4 and not seen.has("alpha"):
		return false
	var pos: Variant = data.get("position")
	if not pos is Array or pos.size() != 3:
		return false
	for n in pos:
		if not (n is int or n is float) or not is_finite(float(n)) or absf(float(n)) > 29.0:
			return false
	if float(pos[1]) < -1.0 or float(pos[1]) > 4.0:
		return false
	var hp: Variant = data.get("health")
	if not (hp is int or hp is float) or not is_finite(float(hp)) or float(hp) < 1 or float(hp) > 100:
		return false
	if not data.get("cooldowns") is Dictionary:
		return false
	for key in data["cooldowns"]:
		var value: Variant = data["cooldowns"][key]
		if not key is String or key.length() > 40 or not (value is int or value is float) or not is_finite(float(value)) or float(value) < 0 or float(value) > 60:
			return false
	return true

func _read(path: String) -> Dictionary:
	if not FileAccess.file_exists(path):
		return {}
	var file := FileAccess.open(path, FileAccess.READ)
	if file == null or file.get_length() > 262144:
		return {}
	var parser := JSON.new()
	var error := parser.parse(file.get_as_text())
	file.close()
	if error != OK or not valid(parser.data):
		return {}
	var normalized: Dictionary = parser.data
	normalized["version"] = int(normalized["version"])
	for field in ["quest", "bond_xp"]:
		normalized["state"][field] = int(normalized["state"][field])
	for field in ["inventory", "xp"]:
		for key in normalized["state"][field]:
			normalized["state"][field][key] = int(normalized["state"][field][key])
	return normalized

func load_save(path: String = DEFAULT_PATH) -> Dictionary:
	last_error = ""
	recovered_backup = false
	var data := _read(path)
	if data.is_empty():
		data = _read(path + ".bak")
		recovered_backup = not data.is_empty()
	if data.is_empty():
		last_error = "No valid local save found. Current progress was not changed."
	return data

func write_save(data: Dictionary, path: String = DEFAULT_PATH) -> bool:
	last_error = ""
	if not valid(data):
		last_error = "Save rejected: invalid prototype state."
		return false
	var temp := path + ".tmp"
	var file := FileAccess.open(temp, FileAccess.WRITE)
	if file == null:
		last_error = "Cannot write local save. Check folder permissions and free space."
		return false
	file.store_string(JSON.stringify(data, "", true, true))
	file.flush()
	var error := file.get_error()
	file.close()
	if error != OK or _read(temp).is_empty():
		last_error = "Save write could not be verified. Previous save retained."
		return false
	# Preserve a known-good backup, never replace it with a corrupt primary.
	if not _read(path).is_empty():
		if DirAccess.copy_absolute(path, path + ".bak") != OK:
			last_error = "Could not preserve save backup. Previous save retained."
			return false
	var absolute := ProjectSettings.globalize_path(path)
	if DirAccess.rename_absolute(ProjectSettings.globalize_path(temp), absolute) != OK:
		last_error = "Could not replace save. Previous save retained."
		return false
	return true

class_name ExpeditionSave
extends FrontierSave
const EXPEDITION_PATH := "user://m6_progress.json"
const EXPEDITION_VERSION := 6

static func unique_ids(values: Variant, lo: int, hi: int) -> bool:
	if not values is Array or values.size() > hi - lo + 1: return false
	var seen := {}
	for value in values:
		if not SaveStore._integer(value, lo, hi) or seen.has(int(value)): return false
		seen[int(value)] = true
	return true

static func contains_id(values: Array, id: int) -> bool:
	# JSON numbers are floats; Array.has is type-sensitive in Godot.
	for value in values:
		if SaveStore._integer(value, 0, 199) and int(value) == id: return true
	return false

static func valid(data: Variant) -> bool:
	if not data is Dictionary or data.get("version") != EXPEDITION_VERSION: return false
	if not SaveStore._integer(data.get("tier"), 1, 10) or not SaveStore._integer(data.get("region"), 0, 19): return false
	var s: Variant = data.get("state")
	if not s is Dictionary or not SaveStore._integer(s.get("frontier"), 1, 10001): return false
	for key in ["map_visits", "map_landmarks", "map_dungeons"]:
		if not unique_ids(s.get(key), 0, 199): return false
	if not unique_ids(s.get("tier_claims"), 1, 10): return false
	var id := ExpeditionCatalog.map_id(int(data.tier), int(data.region))
	if not contains_id(s.map_visits, id) or not contains_id(s.map_visits, 0): return false
	for key in ["map_landmarks", "map_dungeons"]:
		for discovered in s[key]:
			if not contains_id(s.map_visits, int(discovered)): return false
	for claim in s.tier_claims:
		if int(s.frontier) <= int(claim) * 1000: return false
	for clear in s.map_dungeons:
		if int(clear) / 20 + 1 > mini(10, 1 + (int(s.frontier) - 1) / 1000): return false
	# Legacy fields must agree with the corresponding Tier 1 map records.
	for pair in [["visited", "map_visits"], ["landmarks", "map_landmarks"], ["dungeon_claims", "map_dungeons"]]:
		if not s.get(pair[0]) is Array: return false
		for i in range(3):
			if contains_id(s[pair[0]],i) != contains_id(s[pair[1]],i): return false
	# Validate the retained inventory, gear, money, health, position and roster
	# using a detached compatible M5 envelope. No M5 file is read or modified.
	var base: Dictionary = data.duplicate(true)
	base.version = SanctuarySave.SAVE_VERSION
	base.region = 0
	base.state.frontier = mini(151, int(s.frontier))
	return SanctuarySave.valid(base)

static func migrate_m5(data: Dictionary) -> Dictionary:
	if not SanctuarySave.valid(data): return {}
	var result := data.duplicate(true)
	result.version = EXPEDITION_VERSION
	result.tier = 1
	result.state.map_visits = result.state.visited.duplicate()
	result.state.map_landmarks = result.state.landmarks.duplicate()
	result.state.map_dungeons = result.state.dungeon_claims.duplicate()
	result.state.tier_claims = []
	return result if valid(result) else {}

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
	if error != OK or not ExpeditionSave.valid(json.data):
		return {}
	var normalized: Dictionary = json.data
	for key in ["coins", "pack_level", "weapon_level", "armour_level", "frontier", "bond_xp", "quest"]:
		normalized.state[key] = int(normalized.state[key])
	for key in ["inventory", "bank", "xp", "companion_xp"]:
		for item in normalized.state[key]:
			normalized.state[key][item] = int(normalized.state[key][item])
	for key in ["visited", "landmarks", "dungeon_claims", "map_visits", "map_landmarks", "map_dungeons", "tier_claims"]:
		for i in range(normalized.state[key].size()): normalized.state[key][i] = int(normalized.state[key][i])
	normalized.version = int(normalized.version)
	normalized.region = int(normalized.region)
	normalized.tier = int(normalized.tier)
	return normalized

func load_save(path: String = EXPEDITION_PATH) -> Dictionary:
	recovered_backup = false
	last_error = ""
	var data := _read(path)
	if data.is_empty():
		data = _read(path + ".bak")
		recovered_backup = not data.is_empty()
	if data.is_empty():
		last_error = "No valid M6 save found; no progress was overwritten."
	return data

func write_save(data: Dictionary, path: String = EXPEDITION_PATH) -> bool:
	last_error = ""
	if not ExpeditionSave.valid(data):
		last_error = "Invalid M6 save rejected."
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

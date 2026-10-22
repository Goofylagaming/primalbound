class_name RidingSave
extends SquadSave
const RIDING_PATH := "user://m9_progress.json"
const RIDING_VERSION := 9

static func valid(data: Variant) -> bool:
	if not data is Dictionary or data.get("version")!=RIDING_VERSION: return false
	var base: Dictionary=data.duplicate(true)
	base.version=SquadSave.SQUAD_VERSION
	if not SquadSave.valid(base): return false
	var state: Dictionary=data.state
	if not FrontierSave.integer(state.get("loose_saddles"),0,RidingState.SADDLE_LIMIT): return false
	var saddled: Variant=state.get("saddled_companions")
	if not saddled is Array or saddled.size()>3: return false
	var total: int=int(state.loose_saddles)+saddled.size()
	if total<1 or total>RidingState.SADDLE_LIMIT: return false
	var seen: Array[String]=[]
	for id in saddled:
		if not id is String or not CompanionCatalog.valid_id(id) or not state.unlocked_companions.has(id) or seen.has(id): return false
		seen.append(id)
	return true

static func migrate_m8(data: Dictionary) -> Dictionary:
	if not SquadSave.valid(data): return {}
	var result:=data.duplicate(true)
	result.version=RIDING_VERSION
	result.state.loose_saddles=1
	result.state.saddled_companions=[]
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
	if error != OK or not RidingSave.valid(json.data):
		return {}
	var normalized: Dictionary = json.data
	for key in ["loose_saddles", "coins", "pack_level", "weapon_level", "armour_level", "frontier", "bond_xp", "quest"]:
		normalized.state[key] = int(normalized.state[key])
	for key in ["inventory", "bank", "xp", "companion_xp", "gear", "gear_mail"]:
		for item in normalized.state[key]:
			normalized.state[key][item] = int(normalized.state[key][item])
	for key in ["visited", "landmarks", "dungeon_claims", "map_visits", "map_landmarks", "map_dungeons", "tier_claims"]:
		for i in range(normalized.state[key].size()): normalized.state[key][i] = int(normalized.state[key][i])
	normalized.version = int(normalized.version)
	normalized.region = int(normalized.region)
	normalized.tier = int(normalized.tier)
	return normalized

func load_save(path: String = RIDING_PATH) -> Dictionary:
	recovered_backup = false
	last_error = ""
	var data := _read(path)
	if data.is_empty():
		data = _read(path + ".bak")
		recovered_backup = not data.is_empty()
	if data.is_empty():
		last_error = "No valid M9 save found; no progress was overwritten."
	return data

func write_save(data: Dictionary, path: String = RIDING_PATH) -> bool:
	last_error = ""
	if not RidingSave.valid(data):
		last_error = "Invalid M9 save rejected."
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

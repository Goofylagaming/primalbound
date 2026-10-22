class_name SquadSave
extends GearSave
const SQUAD_PATH := "user://m8_progress.json"
const SQUAD_VERSION := 8

static func valid(data: Variant) -> bool:
	if not data is Dictionary or data.get("version")!=SQUAD_VERSION: return false
	var base: Dictionary=data.duplicate(true)
	base.version=GearSave.GEAR_VERSION
	if not GearSave.valid(base): return false
	var s: Dictionary=data.state
	if not s.get("companion_mode") is String or not SquadCatalog.MODES.has(s.companion_mode): return false
	var values: Variant=s.get("skill_cooldowns")
	if not values is Dictionary or values.size()!=SquadCatalog.ORDER.size(): return false
	for id in SquadCatalog.ORDER:
		if not finite_range(values.get(id),0,float(SquadCatalog.skill(id).cooldown)): return false
		if float(values[id])>0 and not s.unlocked_companions.has(id): return false
	if not finite_range(s.get("rally_remaining"),0,SquadCatalog.RALLY_DURATION): return false
	if float(s.rally_remaining)>float(values.ember): return false
	var stars: Variant=s.get("favourites")
	if not stars is Array or stars.size()>24: return false
	var seen: Array[String]=[]
	for id in stars:
		if not id is String or not s.gear.has(id) or seen.has(id): return false
		seen.append(id)
	return true

static func finite_range(value: Variant, low: float, high: float) -> bool:
	return (value is int or value is float) and is_finite(float(value)) and float(value)>=low and float(value)<=high

static func migrate_m7(data: Dictionary) -> Dictionary:
	if not GearSave.valid(data): return {}
	var result := data.duplicate(true)
	result.version=SQUAD_VERSION
	result.state.companion_mode="assist"
	result.state.skill_cooldowns={"ember":0.0,"cinder":0.0,"tide":0.0}
	result.state.rally_remaining=0.0
	result.state.favourites=[]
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
	if error != OK or not SquadSave.valid(json.data):
		return {}
	var normalized: Dictionary = json.data
	for key in ["coins", "pack_level", "weapon_level", "armour_level", "frontier", "bond_xp", "quest"]:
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

func load_save(path: String = SQUAD_PATH) -> Dictionary:
	recovered_backup = false
	last_error = ""
	var data := _read(path)
	if data.is_empty():
		data = _read(path + ".bak")
		recovered_backup = not data.is_empty()
	if data.is_empty():
		last_error = "No valid M8 save found; no progress was overwritten."
	return data

func write_save(data: Dictionary, path: String = SQUAD_PATH) -> bool:
	last_error = ""
	if not SquadSave.valid(data):
		last_error = "Invalid M8 save rejected."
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

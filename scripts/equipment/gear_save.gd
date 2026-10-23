class_name GearSave
extends ExpeditionSave
const GEAR_PATH := "user://m7_progress.json"
const GEAR_VERSION := 7

static func valid(data: Variant) -> bool:
	if not data is Dictionary or data.get("version")!=GEAR_VERSION: return false
	var base: Dictionary=data.duplicate(true)
	base.version=ExpeditionSave.EXPEDITION_VERSION
	if not ExpeditionSave.valid(base): return false
	var s: Dictionary=data.state
	for key in ["gear","gear_mail","loadout"]:
		if not s.get(key) is Dictionary: return false
	var total:=0
	for key in ["gear","gear_mail"]:
		if s[key].size()>256: return false
		var subtotal:=0
		for id in s[key]:
			if not id is String or GearCatalog.item(id).is_empty(): return false
			if not SaveStore._integer(s[key][id],1,10000): return false
			subtotal+=int(s[key][id])
		if subtotal>(60 if key=="gear" else 10000): return false
		if key=="gear": total=subtotal
	if total>GearCatalog.BAG_CAPACITY or s.loadout.size()!=GearCatalog.SLOTS.size(): return false
	for slot in GearCatalog.SLOTS:
		if not s.loadout.get(slot) is String: return false
		var id: String=s.loadout[slot]
		if id.is_empty(): continue
		var item:=GearCatalog.item(id)
		if item.is_empty() or item.slot!=slot or not s.gear.has(id): return false
	var main:=GearCatalog.item(s.loadout.main)
	if bool(main.get("two_handed",false)) and not s.loadout.off.is_empty(): return false
	return true

static func migrate_m6(data: Dictionary) -> Dictionary:
	if not ExpeditionSave.valid(data): return {}
	var result:=data.duplicate(true)
	result.version=GEAR_VERSION
	var fresh:=GearState.new()
	result.state.gear=fresh.gear.duplicate(true)
	result.state.gear_mail={}
	result.state.loadout=fresh.loadout.duplicate(true)
	# Existing paid ranks are grandfathered into matching items, without charging again.
	var weapon_id: String=GearCatalog.PREFIX[int(data.state.weapon_level)]+"_spear"
	result.state.gear[weapon_id]=1
	result.state.loadout.main=weapon_id
	result.state.loadout.off=""
	for slot in ["head","chest","hands","legs","boots"]:
		var id: String=GearCatalog.PREFIX[int(data.state.armour_level)]+"_"+slot
		result.state.gear[id]=1
		result.state.loadout[slot]=id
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
	if error != OK or not GearSave.valid(json.data):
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

func load_save(path: String = GEAR_PATH) -> Dictionary:
	recovered_backup = false
	last_error = ""
	var data := _read(path)
	if data.is_empty():
		data = _read(path + ".bak")
		recovered_backup = not data.is_empty()
	if data.is_empty():
		last_error = "No valid M7 save found; no progress was overwritten."
	return data

func write_save(data: Dictionary, path: String = GEAR_PATH) -> bool:
	last_error = ""
	if not GearSave.valid(data):
		last_error = "Invalid M7 save rejected."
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

class_name HomesteadSave
extends RidingSave
const HOMESTEAD_PATH := "user://m10_progress.json"
const HOMESTEAD_VERSION := 10

static func valid(data: Variant) -> bool:
	if not data is Dictionary or data.get("version")!=HOMESTEAD_VERSION: return false
	var base: Dictionary=data.duplicate(true)
	base.version=RidingSave.RIDING_VERSION
	if not RidingSave.valid(base): return false
	var s: Dictionary=data.state
	if not FrontierSave.integer(s.get("loot_seed"),1,2000000000) or not FrontierSave.integer(s.get("loot_rolls"),0,100000000): return false
	if not FrontierSave.integer(s.get("loot_coins"),0,1000000000000): return false
	for field in ["village_stock","loot_materials","loot_equipment"]:
		var bag: Variant=s.get(field)
		if not bag is Dictionary or bag.size()>(24 if field=="loot_equipment" else HomesteadCatalog.GOODS.size()): return false
		for key in bag:
			if not key is String: return false
			if field=="loot_equipment":
				if GearCatalog.item(key).is_empty(): return false
			elif not HomesteadCatalog.GOODS.has(key): return false
			if not FrontierSave.integer(bag[key],1,1000000000000): return false
	if not s.get("buildings") is Array or s.buildings.size()>HomesteadCatalog.PLOTS: return false
	var plots:=[]
	var counts: Dictionary={}
	for b in s.buildings:
		if not b is Dictionary or b.size()!=2 or not b.get("kind") is String or not HomesteadCatalog.BUILDINGS.has(b.kind): return false
		if not FrontierSave.integer(b.get("plot"),0,HomesteadCatalog.PLOTS-1) or plots.has(int(b.plot)): return false
		plots.append(int(b.plot))
		counts[b.kind]=int(counts.get(b.kind,0))+1
		if int(counts[b.kind])>int(HomesteadCatalog.BUILDINGS[b.kind].limit): return false
	if s.buildings.size()>0 and int(counts.get("home",0))!=1: return false
	var stock_total:=0
	for n in s.village_stock.values(): stock_total+=int(n)
	if stock_total>400+600*int(counts.get("store",0)): return false
	if not s.get("villagers") is Dictionary or s.villagers.size()>mini(6,2*(int(counts.get("home",0))+int(counts.get("cottage",0)))): return false
	var jobs: Dictionary={}
	for id in s.villagers:
		if not id is String or not HomesteadCatalog.PEOPLE.has(id): return false
		var v: Variant=s.villagers[id]
		if not v is Dictionary or v.size()!=2 or not v.get("job") is String or not HomesteadCatalog.JOBS.has(v.job): return false
		if not SquadSave.finite_range(v.get("progress"),0,HomesteadCatalog.WORK_SECONDS) or float(v.progress)>=HomesteadCatalog.WORK_SECONDS: return false
		if v.job=="idle" and float(v.progress)!=0: return false
		jobs[v.job]=int(jobs.get(v.job,0))+1
	for job in jobs:
		if job!="idle" and int(jobs[job])>2*int(counts.get(HomesteadCatalog.JOBS[job].building,0)): return false
	if not s.get("loot_history") is Array or s.loot_history.size()>8: return false
	for line in s.loot_history:
		if not line is String or line.length()>300: return false
	return true

static func migrate_m9(data: Dictionary) -> Dictionary:
	if not RidingSave.valid(data): return {}
	var result:=data.duplicate(true)
	result.version=HOMESTEAD_VERSION
	var fresh:=HomesteadState.new().snapshot()
	for key in ["buildings","villagers","village_stock","loot_materials","loot_equipment","loot_coins","loot_seed","loot_rolls","loot_history"]:
		result.state[key]=fresh[key]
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
	if error != OK or not HomesteadSave.valid(json.data):
		return {}
	var normalized: Dictionary = json.data
	for key in ["loot_seed", "loot_rolls", "loot_coins", "loose_saddles", "coins", "pack_level", "weapon_level", "armour_level", "frontier", "bond_xp", "quest"]:
		normalized.state[key] = int(normalized.state[key])
	for key in ["village_stock", "loot_materials", "loot_equipment", "inventory", "bank", "xp", "companion_xp", "gear", "gear_mail"]:
		for item in normalized.state[key]:
			normalized.state[key][item] = int(normalized.state[key][item])
	for key in ["visited", "landmarks", "dungeon_claims", "map_visits", "map_landmarks", "map_dungeons", "tier_claims"]:
		for i in range(normalized.state[key].size()): normalized.state[key][i] = int(normalized.state[key][i])
	for building in normalized.state.buildings: building.plot=int(building.plot)
	for resident in normalized.state.villagers.values(): resident.progress=float(resident.progress)
	normalized.version = int(normalized.version)
	normalized.region = int(normalized.region)
	normalized.tier = int(normalized.tier)
	return normalized

func load_save(path: String = HOMESTEAD_PATH) -> Dictionary:
	recovered_backup = false
	last_error = ""
	var data := _read(path)
	if data.is_empty():
		data = _read(path + ".bak")
		recovered_backup = not data.is_empty()
	if data.is_empty():
		last_error = "No valid M10 save found; no progress was overwritten."
	return data

func write_save(data: Dictionary, path: String = HOMESTEAD_PATH) -> bool:
	last_error = ""
	if not HomesteadSave.valid(data):
		last_error = "Invalid M10 save rejected."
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

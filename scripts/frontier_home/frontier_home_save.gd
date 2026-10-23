class_name FrontierHomesteadSave
extends SettlementSave

const FRONTIER_HOME_PATH := "user://m12_progress.json"
const FRONTIER_HOME_VERSION := 12
const MAX_SAVE_BYTES := 2097152

static func _record_valid(record: Variant) -> bool:
	if not record is Dictionary or record.size() != 4: return false
	if not record.get("buildings") is Array or record.buildings.size() > HomesteadCatalog.PLOTS: return false
	if not record.get("removed_plots") is Array or record.removed_plots.size() > HomesteadCatalog.PLOTS: return false
	if not record.get("villagers") is Dictionary or not record.get("stock") is Dictionary: return false
	var plots: Array[int] = []
	var counts: Dictionary = {}
	var levels: Dictionary = {}
	for building in record.buildings:
		if not building is Dictionary or building.size() != 3 or not building.get("kind") is String or not HomesteadCatalog.BUILDINGS.has(building.kind): return false
		if not FrontierSave.integer(building.get("plot"), 0, HomesteadCatalog.PLOTS - 1) or plots.has(int(building.plot)): return false
		if not FrontierSave.integer(building.get("level"), 1, SettlementCatalog.MAX_LEVEL): return false
		plots.append(int(building.plot))
		counts[building.kind] = int(counts.get(building.kind, 0)) + 1
		levels[building.kind] = int(levels.get(building.kind, 0)) + int(building.level)
		if int(counts[building.kind]) > int(HomesteadCatalog.BUILDINGS[building.kind].limit): return false
	if not record.buildings.is_empty() and int(counts.get("home", 0)) != 1: return false
	var removed: Array[int] = []
	for plot in record.removed_plots:
		if not FrontierSave.integer(plot, 0, HomesteadCatalog.PLOTS - 1) or removed.has(int(plot)) or plots.has(int(plot)): return false
		removed.append(int(plot))
	if record.stock.size() > HomesteadCatalog.GOODS.size(): return false
	var stock_total := 0
	for item in record.stock:
		if not item is String or not HomesteadCatalog.GOODS.has(item) or not FrontierSave.integer(record.stock[item], 1, 1000000000000): return false
		stock_total += int(record.stock[item])
	if stock_total > 400 + 600 * int(levels.get("store", 0)): return false
	var beds := mini(SettlementCatalog.PEOPLE.size(), 2 * (int(levels.get("home", 0)) + int(levels.get("cottage", 0))))
	if record.villagers.size() > beds: return false
	var jobs: Dictionary = {}
	for id in record.villagers:
		if not id is String or not SettlementCatalog.PEOPLE.has(id): return false
		var resident: Variant = record.villagers[id]
		if not resident is Dictionary or resident.size() != 2 or not resident.get("job") is String or not HomesteadCatalog.JOBS.has(resident.job): return false
		if not SquadSave.finite_range(resident.get("progress"), 0, HomesteadCatalog.WORK_SECONDS) or float(resident.progress) >= HomesteadCatalog.WORK_SECONDS: return false
		if resident.job == "idle" and float(resident.progress) != 0: return false
		jobs[resident.job] = int(jobs.get(resident.job, 0)) + 1
	for job in jobs:
		if job != "idle" and int(jobs[job]) > 2 * int(levels.get(HomesteadCatalog.JOBS[job].building, 0)): return false
	return true

static func valid(data: Variant) -> bool:
	if not data is Dictionary or data.get("version") != FRONTIER_HOME_VERSION or not data.get("state") is Dictionary: return false
	var state: Dictionary = data.state
	if not FrontierSave.integer(state.get("active_homestead"), 0, FrontierHomesteadCatalog.HOMESTEADS - 1): return false
	if not state.get("homesteads") is Dictionary or state.homesteads.is_empty() or state.homesteads.size() > FrontierHomesteadCatalog.HOMESTEADS: return false
	var seen: Array[int] = []
	for key in state.homesteads:
		if not key is String or not key.is_valid_int(): return false
		var map_id: int = key.to_int()
		if map_id < 0 or map_id >= FrontierHomesteadCatalog.HOMESTEADS or seen.has(map_id): return false
		seen.append(map_id)
		if not _record_valid(state.homesteads[key]): return false
	var active_key := str(int(state.active_homestead))
	if not state.homesteads.has(active_key): return false
	var active: Dictionary = state.homesteads[active_key]
	if active.buildings != state.get("buildings") or active.removed_plots != state.get("removed_plots") or active.villagers != state.get("villagers") or active.stock != state.get("village_stock"): return false
	# Reuse all M11 validation for combat, gear, loot, maps and the active settlement.
	var base: Dictionary = data.duplicate(true)
	base.version = SettlementSave.SETTLEMENT_VERSION
	base.state.erase("homesteads")
	base.state.erase("active_homestead")
	return SettlementSave.valid(base)

static func migrate_m11(data: Dictionary) -> Dictionary:
	if not SettlementSave.valid(data): return {}
	var result := data.duplicate(true)
	result.version = FRONTIER_HOME_VERSION
	var old_record := {
		"buildings":result.state.buildings.duplicate(true),
		"removed_plots":result.state.removed_plots.duplicate(true),
		"villagers":result.state.villagers.duplicate(true),
		"stock":result.state.village_stock.duplicate(true)
	}
	var current_id := ExpeditionCatalog.map_id(int(result.tier), int(result.region))
	if current_id < 0: return {}
	result.state.homesteads = {"0":old_record}
	result.state.active_homestead = current_id
	if current_id != 0:
		var empty := {"buildings":[], "removed_plots":[], "villagers":{}, "stock":{}}
		result.state.homesteads[str(current_id)] = empty
		result.state.buildings = []
		result.state.removed_plots = []
		result.state.villagers = {}
		result.state.village_stock = {}
	return result if valid(result) else {}

func _read(path: String) -> Dictionary:
	var file := FileAccess.open(path, FileAccess.READ)
	if file == null: return {}
	if file.get_length() > MAX_SAVE_BYTES:
		file.close(); return {}
	var json := JSON.new()
	var error := json.parse(file.get_as_text())
	file.close()
	if error != OK or not FrontierHomesteadSave.valid(json.data): return {}
	var normalized: Dictionary = json.data
	for key in ["active_homestead", "loot_seed", "loot_rolls", "loot_coins", "loose_saddles", "coins", "pack_level", "weapon_level", "armour_level", "frontier", "bond_xp", "quest"]:
		normalized.state[key] = int(normalized.state[key])
	for key in ["village_stock", "loot_materials", "loot_equipment", "inventory", "bank", "xp", "companion_xp", "gear", "gear_mail"]:
		for item in normalized.state[key]: normalized.state[key][item] = int(normalized.state[key][item])
	for key in ["visited", "landmarks", "dungeon_claims", "map_visits", "map_landmarks", "map_dungeons", "tier_claims"]:
		for i in range(normalized.state[key].size()): normalized.state[key][i] = int(normalized.state[key][i])
	for building in normalized.state.buildings:
		building.plot = int(building.plot); building.level = int(building.level)
	for i in range(normalized.state.removed_plots.size()): normalized.state.removed_plots[i] = int(normalized.state.removed_plots[i])
	for resident in normalized.state.villagers.values(): resident.progress = float(resident.progress)
	for homestead_key in normalized.state.homesteads:
		var record: Dictionary = normalized.state.homesteads[homestead_key]
		for building in record.buildings:
			building.plot = int(building.plot); building.level = int(building.level)
		for i in range(record.removed_plots.size()): record.removed_plots[i] = int(record.removed_plots[i])
		for item in record.stock: record.stock[item] = int(record.stock[item])
		for resident in record.villagers.values(): resident.progress = float(resident.progress)
	normalized.version = int(normalized.version)
	normalized.region = int(normalized.region)
	normalized.tier = int(normalized.tier)
	return normalized

func load_save(path: String = FRONTIER_HOME_PATH) -> Dictionary:
	recovered_backup = false
	last_error = ""
	var data := _read(path)
	if data.is_empty():
		data = _read(path + ".bak")
		recovered_backup = not data.is_empty()
	if data.is_empty(): last_error = "No valid M12 save found; no progress was overwritten."
	return data

func write_save(data: Dictionary, path: String = FRONTIER_HOME_PATH) -> bool:
	last_error = ""
	if not FrontierHomesteadSave.valid(data):
		last_error = "Invalid M12 save rejected."
		return false
	var temporary_path := path + ".tmp"
	var file := FileAccess.open(temporary_path, FileAccess.WRITE)
	if file == null:
		last_error = "Cannot write save. Check disk space and permissions."
		return false
	file.store_string(JSON.stringify(data, "", true, true)); file.flush()
	var error := file.get_error(); file.close()
	if error != OK or _read(temporary_path).is_empty():
		last_error = "Save verification failed; previous save retained."
		return false
	if not _read(path).is_empty():
		if DirAccess.copy_absolute(ProjectSettings.globalize_path(path), ProjectSettings.globalize_path(path + ".bak")) != OK:
			last_error = "Cannot preserve save backup."
			return false
	if DirAccess.rename_absolute(ProjectSettings.globalize_path(temporary_path), ProjectSettings.globalize_path(path)) != OK:
		last_error = "Cannot replace save; previous save retained."
		return false
	return true

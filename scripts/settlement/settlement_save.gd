class_name SettlementSave
extends HomesteadSave
const SETTLEMENT_PATH := "user://m11_progress.json"
const SETTLEMENT_VERSION := 11

static func valid(data: Variant) -> bool:
	if not data is Dictionary or data.get("version") != SETTLEMENT_VERSION or not data.get("state") is Dictionary: return false
	var s: Dictionary = data.state
	if not s.get("buildings") is Array or s.buildings.size() > HomesteadCatalog.PLOTS: return false
	var plots: Array[int] = []
	var levels: Dictionary = {}
	var legacy_buildings: Array = []
	for b in s.buildings:
		if not b is Dictionary or b.size() != 3 or not b.get("kind") is String or not HomesteadCatalog.BUILDINGS.has(b.kind): return false
		if not FrontierSave.integer(b.get("plot"), 0, 9) or plots.has(int(b.plot)) or not FrontierSave.integer(b.get("level"), 1, 3): return false
		plots.append(int(b.plot))
		levels[b.kind] = int(levels.get(b.kind, 0)) + int(b.level)
		legacy_buildings.append({"plot":b.plot, "kind":b.kind})
	# Retain legacy loot, equipment and map validation; expanded settlement data is checked below.
	var base: Dictionary = data.duplicate(true)
	base.version = HOMESTEAD_VERSION
	base.state.buildings = legacy_buildings
	base.state.villagers = {}
	base.state.village_stock = {}
	if not HomesteadSave.valid(base): return false
	if not s.get("removed_plots") is Array or s.removed_plots.size() > 10: return false
	var removed: Array[int] = []
	for plot in s.removed_plots:
		if not FrontierSave.integer(plot, 0, 9) or removed.has(int(plot)) or plots.has(int(plot)): return false
		removed.append(int(plot))
	if not s.get("village_stock") is Dictionary or s.village_stock.size() > HomesteadCatalog.GOODS.size(): return false
	var total := 0
	for item in s.village_stock:
		if not item is String or not HomesteadCatalog.GOODS.has(item) or not FrontierSave.integer(s.village_stock[item], 1, 4000): return false
		total += int(s.village_stock[item])
	if total > 400 + 600 * int(levels.get("store", 0)): return false
	var beds := mini(18, 2 * (int(levels.get("home", 0)) + int(levels.get("cottage", 0))))
	if not s.get("villagers") is Dictionary or s.villagers.size() > beds: return false
	var jobs: Dictionary = {}
	for id in s.villagers:
		if not id is String or not SettlementCatalog.PEOPLE.has(id): return false
		var v: Variant = s.villagers[id]
		if not v is Dictionary or v.size() != 2 or not v.get("job") is String or not HomesteadCatalog.JOBS.has(v.job): return false
		if not SquadSave.finite_range(v.get("progress"), 0, 30) or float(v.progress) >= 30: return false
		if v.job == "idle" and float(v.progress) != 0: return false
		jobs[v.job] = int(jobs.get(v.job, 0)) + 1
	for job in jobs:
		if job != "idle" and int(jobs[job]) > 2 * int(levels.get(HomesteadCatalog.JOBS[job].building, 0)): return false
	return true

static func migrate_m10(data: Dictionary) -> Dictionary:
	if not HomesteadSave.valid(data): return {}
	var result := data.duplicate(true)
	result.version = SETTLEMENT_VERSION
	result.state.removed_plots = []
	for b in result.state.buildings: b.level = 1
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
	if error != OK or not SettlementSave.valid(json.data):
		return {}
	var normalized: Dictionary = json.data
	for key in ["loot_seed", "loot_rolls", "loot_coins", "loose_saddles", "coins", "pack_level", "weapon_level", "armour_level", "frontier", "bond_xp", "quest"]:
		normalized.state[key] = int(normalized.state[key])
	for key in ["village_stock", "loot_materials", "loot_equipment", "inventory", "bank", "xp", "companion_xp", "gear", "gear_mail"]:
		for item in normalized.state[key]:
			normalized.state[key][item] = int(normalized.state[key][item])
	for key in ["visited", "landmarks", "dungeon_claims", "map_visits", "map_landmarks", "map_dungeons", "tier_claims"]:
		for i in range(normalized.state[key].size()): normalized.state[key][i] = int(normalized.state[key][i])
	for building in normalized.state.buildings:
		building.plot=int(building.plot); building.level=int(building.level)
	for i in range(normalized.state.removed_plots.size()): normalized.state.removed_plots[i]=int(normalized.state.removed_plots[i])
	for resident in normalized.state.villagers.values(): resident.progress=float(resident.progress)
	normalized.version = int(normalized.version)
	normalized.region = int(normalized.region)
	normalized.tier = int(normalized.tier)
	return normalized

func load_save(path: String = SETTLEMENT_PATH) -> Dictionary:
	recovered_backup = false
	last_error = ""
	var data := _read(path)
	if data.is_empty():
		data = _read(path + ".bak")
		recovered_backup = not data.is_empty()
	if data.is_empty():
		last_error = "No valid M11 save found; no progress was overwritten."
	return data

func write_save(data: Dictionary, path: String = SETTLEMENT_PATH) -> bool:
	last_error = ""
	if not SettlementSave.valid(data):
		last_error = "Invalid M11 save rejected."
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

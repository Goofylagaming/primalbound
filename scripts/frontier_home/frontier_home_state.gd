class_name FrontierHomesteadState
extends SettlementState
## M12: settlement state is sparse and local to each of the 200 expedition maps.
## The inherited M11 fields always reference the active map's record.

var homesteads: Dictionary = {}
var active_homestead := 0

func _init() -> void:
	super()
	active_homestead = 0
	homesteads["0"] = {
		"buildings": buildings,
		"removed_plots": removed_plots,
		"villagers": villagers,
		"stock": village_stock
	}

func _fresh_record() -> Dictionary:
	var cleared: Array[int] = []
	return {"buildings":[], "removed_plots":cleared, "villagers":{}, "stock":{}}

func _bind_record(map_id: int) -> bool:
	if map_id < 0 or map_id >= FrontierHomesteadCatalog.HOMESTEADS: return false
	var key := str(map_id)
	if not homesteads.has(key): homesteads[key] = _fresh_record()
	var record: Dictionary = homesteads[key]
	var cleared: Array[int] = []
	for plot in record.removed_plots: cleared.append(int(plot))
	record.removed_plots = cleared
	buildings = record.buildings
	removed_plots = cleared
	villagers = record.villagers
	village_stock = record.stock
	active_homestead = map_id
	return true

func activate_map(tier: int, region: int) -> bool:
	var map_id := ExpeditionCatalog.map_id(tier, region)
	if map_id < 0: return false
	if active_homestead == map_id and homesteads.has(str(map_id)): return true
	var ok := _bind_record(map_id)
	if ok: changed.emit()
	return ok

func active_map_id() -> int:
	return active_homestead

func active_tier() -> int:
	return FrontierHomesteadCatalog.tier_for_id(active_homestead)

func active_region() -> int:
	return FrontierHomesteadCatalog.region_for_id(active_homestead)

func homestead_ids() -> Array[int]:
	var result: Array[int] = []
	for key in homesteads:
		if str(key).is_valid_int(): result.append(str(key).to_int())
	result.sort()
	return result

func homestead_record(map_id: int) -> Dictionary:
	return homesteads.get(str(map_id), {}).duplicate(true)

func developed_homesteads() -> int:
	var total := 0
	for key in homesteads:
		var record: Dictionary = homesteads[key]
		if not record.buildings.is_empty() or not record.villagers.is_empty(): total += 1
	return total

func total_residents() -> int:
	var total := 0
	for record in homesteads.values(): total += (record as Dictionary).villagers.size()
	return total

func total_local_stock() -> int:
	var total := 0
	for record in homesteads.values():
		for amount in (record as Dictionary).stock.values(): total += int(amount)
	return total

func stock_summary_name()->String:return "Local stock"
func stock_network_description()->String:return "Workers continue producing during active play even while you adventure on another map. Each homestead keeps separate plots, housing, residents and storage."
func storage_access_note()->String:return "Construction, recruitment and local stock transfers require this map's Homestead Board. Each map has its own house, plots, residents and stored materials."
func regional_bonus_storage_note()->String:return "The regional bonus is stored only in this map's stockpile."

func _record_levels(record: Dictionary, kind: String) -> int:
	var total := 0
	for building in record.buildings:
		if building.kind == kind: total += int(building.get("level", 1))
	return total

func _record_stock_used(record: Dictionary) -> int:
	var total := 0
	for amount in record.stock.values(): total += int(amount)
	return total

func _record_stock_capacity(record: Dictionary) -> int:
	return 400 + 600 * _record_levels(record, "store")

func _tick_record(map_id: int, record: Dictionary, delta: float) -> bool:
	var produced := false
	var stock: Dictionary = record.stock
	var residents: Dictionary = record.villagers
	var capacity := _record_stock_capacity(record)
	var used := _record_stock_used(record)
	if used >= capacity: return false
	var multiplier := FrontierHomesteadCatalog.production_multiplier(map_id)
	var bonus_item := FrontierHomesteadCatalog.regional_bonus_item(FrontierHomesteadCatalog.region_for_id(map_id))
	var bonus_amount := FrontierHomesteadCatalog.regional_bonus_amount(map_id)
	for id in SettlementCatalog.PEOPLE:
		if not residents.has(id): continue
		var resident: Dictionary = residents[id]
		var job := str(resident.get("job", "idle"))
		if job == "idle" or not HomesteadCatalog.JOBS.has(job) or used >= capacity: continue
		resident.progress = float(resident.progress) + delta
		var spec: Dictionary = HomesteadCatalog.JOBS[job]
		while float(resident.progress) >= HomesteadCatalog.WORK_SECONDS:
			resident.progress -= HomesteadCatalog.WORK_SECONDS
			var base_amount := int(spec.amount) * multiplier
			var room := capacity - used
			var take := mini(base_amount, room)
			if take > 0:
				stock[spec.item] = int(stock.get(spec.item, 0)) + take
				used += take
				produced = true
			if used < capacity and not bonus_item.is_empty():
				var bonus_take := mini(bonus_amount, capacity - used)
				if bonus_take > 0:
					stock[bonus_item] = int(stock.get(bonus_item, 0)) + bonus_take
					used += bonus_take
					produced = true
			if used >= capacity:
				resident.progress = 0.0
				break
		residents[id] = resident
	return produced

func tick_village(delta: float) -> void:
	if not is_finite(delta) or delta <= 0 or delta > 300: return
	var produced := false
	for key in homesteads.keys():
		var map_id := str(key).to_int()
		var record: Dictionary = homesteads[key]
		if _tick_record(map_id, record, delta): produced = true
	if produced: changed.emit()

func map_summary(map_id: int) -> Dictionary:
	if not homesteads.has(str(map_id)): return {}
	var record: Dictionary = homesteads[str(map_id)]
	var homes := _record_levels(record, "home") + _record_levels(record, "cottage")
	var workers := 0
	for resident in record.villagers.values():
		if str((resident as Dictionary).job) != "idle": workers += 1
	return {
		"map_id":map_id,
		"name":FrontierHomesteadCatalog.map_name(map_id),
		"buildings":record.buildings.size(),
		"homes":homes,
		"residents":record.villagers.size(),
		"workers":workers,
		"stock":_record_stock_used(record),
		"capacity":_record_stock_capacity(record),
		"yield":FrontierHomesteadCatalog.production_note(map_id)
	}

func snapshot() -> Dictionary:
	var data := super.snapshot()
	data.homesteads = homesteads.duplicate(true)
	data.active_homestead = active_homestead
	return data

func restore(data: Dictionary) -> void:
	super.restore(data)
	homesteads = data.get("homesteads", {}).duplicate(true)
	active_homestead = int(data.get("active_homestead", 0))
	if homesteads.is_empty():
		homesteads["0"] = {
			"buildings":buildings,
			"removed_plots":removed_plots,
			"villagers":villagers,
			"stock":village_stock
		}
	if not _bind_record(active_homestead): _bind_record(0)
	changed.emit()

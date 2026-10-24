class_name FrontierSiegeState
extends FrontierTradeState
## M14: paid local storage, stockpile crafting, guards, and raid persistence.

var siege_meta: Dictionary = {}

func _init() -> void:
	super()
	for key in homesteads.keys(): _prepare_record(homesteads[key]); _ensure_siege(str(key).to_int())

func _fresh_record() -> Dictionary:
	var record := super._fresh_record()
	record.storage_bonus = 0
	return record

func _prepare_record(record: Dictionary) -> void:
	if not record.has("storage_bonus"): record.storage_bonus = 0

func _fresh_siege() -> Dictionary:
	return {"raid_clock":0.0, "raid_wins":0, "raid_losses":0, "guards":[]}

func _ensure_siege(map_id: int) -> Dictionary:
	var key := str(map_id)
	if not siege_meta.has(key): siege_meta[key] = _fresh_siege()
	return siege_meta[key]

func _bind_record(map_id: int) -> bool:
	var ok := super._bind_record(map_id)
	if ok:
		_prepare_record(homesteads[str(map_id)])
		_ensure_siege(map_id)
	return ok

func storage_upgrade_level(map_id: int = active_homestead) -> int:
	var record := homesteads.get(str(map_id), {}) as Dictionary
	return int(record.get("storage_bonus", 0)) / FrontierSiegeCatalog.STORAGE_STEP if not record.is_empty() else 0

func storage_upgrade_price(map_id: int = active_homestead) -> int:
	return FrontierSiegeCatalog.storage_price(storage_upgrade_level(map_id) + 1)

func storage_upgrade_scope_text()->String:
	return "Purchased capacity is local to this map. It does not consume a building plot."

func crafting_storage_note()->String:
	return "Local stockpile was used before your pack."

func stock_capacity() -> int:
	var record := homesteads.get(str(active_homestead), {}) as Dictionary
	return 400 + 600 * total_levels("store") + int(record.get("storage_bonus", 0))

func _record_stock_capacity(record: Dictionary) -> int:
	return 400 + 600 * _record_levels(record, "store") + int(record.get("storage_bonus", 0))

func buy_storage_upgrade() -> bool:
	var level := storage_upgrade_level()
	if level >= FrontierSiegeCatalog.MAX_STORAGE_UPGRADES: return _fail("This homestead already has maximum purchased storage.")
	var price := FrontierSiegeCatalog.storage_price(level + 1)
	if coins < price: return _fail("Need %d coins for the next +%d village storage expansion." % [price, FrontierSiegeCatalog.STORAGE_STEP])
	coins -= price
	var record := homesteads[str(active_homestead)] as Dictionary
	record.storage_bonus = int(record.get("storage_bonus", 0)) + FrontierSiegeCatalog.STORAGE_STEP
	add_reputation(active_homestead, 5)
	last_result = "Purchased +%d local stockpile capacity. Village storage is now %d." % [FrontierSiegeCatalog.STORAGE_STEP, stock_capacity()]
	changed.emit(); return true

func crafting_available(item: String) -> int:
	return int(village_stock.get(item, 0)) + count(item)

func _crafting_pack_spend(cost: Dictionary) -> int:
	var total := 0
	for item in cost:
		var remaining := maxi(0, int(cost[item]) - int(village_stock.get(item, 0)))
		total += mini(remaining, count(item))
	return total

func _spend_crafting(cost: Dictionary) -> void:
	for item in cost:
		var remaining := int(cost[item])
		var from_stock := mini(remaining, int(village_stock.get(item, 0)))
		if from_stock > 0:
			village_stock[item] = int(village_stock[item]) - from_stock
			if int(village_stock[item]) <= 0: village_stock.erase(item)
			remaining -= from_stock
		if remaining > 0:
			inventory[item] = count(item) - remaining
			if int(inventory[item]) <= 0: inventory.erase(item)

func craft(recipe: String) -> String:
	if not RECIPES.has(recipe): return "Unknown recipe."
	if recipe == "spear" and spear: return "Your Flint Spear is already equipped."
	var cost := RECIPES[recipe] as Dictionary
	for item in cost:
		if crafting_available(item) < int(cost[item]): return "Need %d %s across local stock + pack." % [int(cost[item]), item]
	var output_slots := 0 if recipe == "spear" else 1
	if used() - _crafting_pack_spend(cost) + output_slots > capacity(): return "Pack needs room for the crafted item. Materials were not spent."
	_spend_crafting(cost)
	if recipe == "spear":
		spear = true
		if quest == 1: quest = 2
	else: inventory["Field Dressing"] = count("Field Dressing") + 1
	award_xp("Crafting", 20); changed.emit()
	return ("Flint Spear crafted and equipped." if recipe == "spear" else "Field Dressing crafted.") + " " + crafting_storage_note()

func forge(id: String, buy: bool = false) -> String:
	var data := GearCatalog.item(id)
	if data.is_empty(): return "Unknown equipment."
	if frontier <= int(data.required): return "Clear campaign stage %d first." % int(data.required)
	if gear_used() >= GearCatalog.BAG_CAPACITY: return "Gear bag full. Sell or salvage unworn equipment first."
	if buy:
		if coins < int(data.price): return "Not enough expedition coins."
	else:
		for material in data.cost:
			if crafting_available(material) < int(data.cost[material]): return "Need " + GearCatalog.cost_text(id) + " across local stock + pack."
	if buy: coins -= int(data.price)
	else: _spend_crafting(data.cost)
	award_xp("Crafting", 10 * (int(data.rank) + 1)); obtain(id)
	return ("Bought " if buy else "Crafted ") + str(data.name) + (". " + crafting_storage_note() if not buy else ".")

func guard_count(map_id: int = active_homestead) -> int:
	return (_ensure_siege(map_id).guards as Array).size()

func guard_capacity(map_id: int = active_homestead) -> int:
	return FrontierSiegeCatalog.guard_capacity(int(meta(map_id).defense))

func assign_guard(id: String, enabled: bool) -> bool:
	if not villagers.has(id): return _fail("Recruit this resident locally first.")
	var siege := _ensure_siege(active_homestead)
	var guards := siege.guards as Array
	if enabled:
		if guards.has(id): return _fail("This resident is already a guard.")
		if guards.size() >= guard_capacity(): return _fail("Upgrade settlement defence to support more guards.")
		var specialists := meta().specialists as Dictionary
		if specialists.has(id): specialists.erase(id)
		villagers[id] = {"job":"idle", "progress":0.0}
		guards.append(id)
		last_result = "%s assigned as a settlement guard." % id
	else:
		if not guards.has(id): return _fail("This resident is not a guard.")
		guards.erase(id); last_result = "%s released from guard duty." % id
	changed.emit(); return true

func assign_job(id: String, job: String) -> bool:
	var guards := _ensure_siege(active_homestead).guards as Array
	if guards.has(id): guards.erase(id)
	return super.assign_job(id, job)

func assign_specialist(id: String, role: String) -> bool:
	var guards := _ensure_siege(active_homestead).guards as Array
	if guards.has(id): guards.erase(id)
	return super.assign_specialist(id, role)

func defense_score(map_id: int = active_homestead) -> int:
	return super.defense_score(map_id) + guard_count(map_id) * 12

func raid_clock(map_id: int = active_homestead) -> float:
	return float(_ensure_siege(map_id).raid_clock)

func raid_interval(map_id: int = active_homestead) -> float:
	return FrontierSiegeCatalog.raid_interval(map_id, reputation_level(map_id))

func advance_raid_clock(delta: float, map_id: int = active_homestead) -> bool:
	if delta <= 0 or not is_finite(delta): return false
	var siege := _ensure_siege(map_id)
	siege.raid_clock = minf(raid_interval(map_id), float(siege.raid_clock) + delta)
	return float(siege.raid_clock) >= raid_interval(map_id)

func raid_wave_size(map_id: int = active_homestead) -> int:
	return FrontierSiegeCatalog.raid_wave_size(map_id, threat_score(map_id))

func defense_volley_damage(map_id: int = active_homestead) -> float:
	return float(int(meta(map_id).defense) * 3 + guard_count(map_id) * 2)

func raid_breach_damage(map_id: int = active_homestead) -> int:
	return maxi(10, 40 - int(meta(map_id).defense) * 6 - guard_count(map_id) * 3)

func record_raid_result(success: bool, breaches: int, map_id: int = active_homestead) -> void:
	var siege := _ensure_siege(map_id)
	siege.raid_clock = 0.0
	if success:
		siege.raid_wins = int(siege.raid_wins) + 1
		var reward_coins := 20 + FrontierHomesteadCatalog.tier_for_id(map_id) * 15
		coins = mini(MONEY_LIMIT, coins + reward_coins)
		var m := meta(map_id); var crate_room := maxi(0, crate_capacity(map_id) - int(m.crates))
		m.crates = int(m.crates) + mini(crate_room, 1 + int(FrontierHomesteadCatalog.tier_for_id(map_id) / 4))
		add_reputation(map_id, 20 + FrontierHomesteadCatalog.tier_for_id(map_id) * 2)
		last_result = "Raid repelled. +%d coins, reputation increased, and recovered Trade Crates were stored." % reward_coins
	else:
		siege.raid_losses = int(siege.raid_losses) + 1
		var record := homesteads[str(map_id)] as Dictionary
		var stolen := 0
		for item in record.stock.keys():
			if stolen >= 30: break
			var take := mini(int(record.stock[item]) / 10, 30 - stolen)
			if take > 0:
				record.stock[item] = int(record.stock[item]) - take; stolen += take
				if int(record.stock[item]) <= 0: record.stock.erase(item)
		last_result = "Raid breached the settlement. %d local material units were stolen; buildings and residents survived." % stolen
	changed.emit()

func raid_wins(map_id: int = active_homestead) -> int: return int(_ensure_siege(map_id).raid_wins)
func raid_losses(map_id: int = active_homestead) -> int: return int(_ensure_siege(map_id).raid_losses)

func _sync_active_record() -> void:
	var key := str(active_homestead)
	if not homesteads.has(key): return
	var record := homesteads[key] as Dictionary
	record.buildings = buildings
	record.removed_plots = removed_plots
	record.villagers = villagers
	record.stock = village_stock

func snapshot() -> Dictionary:
	_sync_active_record()
	var data := super.snapshot(); data.siege_meta = siege_meta.duplicate(true); return data

func restore(data: Dictionary) -> void:
	super.restore(data); siege_meta = data.get("siege_meta", {}).duplicate(true)
	for key in homesteads.keys(): _prepare_record(homesteads[key]); _ensure_siege(str(key).to_int())
	changed.emit()

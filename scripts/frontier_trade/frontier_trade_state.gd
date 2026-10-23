class_name FrontierTradeState
extends FrontierHomesteadState
## M13: global route network over independent M12 homesteads.

var settlement_meta: Dictionary = {}
var trade_routes: Array = []

func _init() -> void:
	super()
	_ensure_meta(0)

func _record_level_sum(record: Dictionary) -> int:
	var total := 0
	for building in record.buildings: total += int(building.get("level", 1))
	return total

func _bootstrap_reputation(map_id: int) -> int:
	var record := homesteads.get(str(map_id), {}) as Dictionary
	if record.is_empty(): return 0
	return _record_level_sum(record) * 8 + record.villagers.size() * 3

func _fresh_meta(map_id: int) -> Dictionary:
	return {"reputation":_bootstrap_reputation(map_id), "crates":0, "specialists":{}, "defense":0}

func _ensure_meta(map_id: int) -> Dictionary:
	var key := str(map_id)
	if not settlement_meta.has(key): settlement_meta[key] = _fresh_meta(map_id)
	return settlement_meta[key]

func _bind_record(map_id: int) -> bool:
	var ok := super._bind_record(map_id)
	if ok: _ensure_meta(map_id)
	return ok

func meta(map_id: int = active_homestead) -> Dictionary:
	return _ensure_meta(map_id)

func reputation(map_id: int = active_homestead) -> int:
	return int(meta(map_id).reputation)

func reputation_level(map_id: int = active_homestead) -> int:
	return FrontierTradeCatalog.reputation_level(reputation(map_id))

func add_reputation(map_id: int, amount: int) -> void:
	if amount <= 0 or not homesteads.has(str(map_id)): return
	var m := _ensure_meta(map_id)
	m.reputation = mini(1000000000, int(m.reputation) + amount)

func crate_capacity(map_id: int = active_homestead) -> int:
	var record := homesteads.get(str(map_id), {}) as Dictionary
	if record.is_empty(): return 0
	return mini(FrontierTradeCatalog.MAX_CRATES, 20 + 20 * _record_levels(record, "store"))

func trade_crates(map_id: int = active_homestead) -> int:
	return int(meta(map_id).crates)

func specialist_slots(map_id: int = active_homestead) -> int:
	return FrontierTradeCatalog.specialist_slots(reputation(map_id))

func specialist_count(map_id: int = active_homestead) -> int:
	return (meta(map_id).specialists as Dictionary).size()

func build(plot: Variant, kind: String) -> bool:
	var ok := super.build(plot, kind)
	if ok:
		add_reputation(active_homestead, 10)
		last_result += " Reputation +10."
	return ok

func upgrade_building(plot: int) -> bool:
	var ok := super.upgrade_building(plot)
	if ok:
		add_reputation(active_homestead, 15)
		last_result += " Reputation +15."
	return ok

func recruit(id: String) -> bool:
	var ok := super.recruit(id)
	if ok:
		add_reputation(active_homestead, 5)
		last_result += " Reputation +5."
	return ok

func assign_job(id: String, job: String) -> bool:
	var specialists := meta().specialists as Dictionary
	if specialists.has(id): specialists.erase(id)
	return super.assign_job(id, job)

func assign_specialist(id: String, role: String) -> bool:
	if not villagers.has(id): return _fail("Recruit this resident locally first.")
	if role not in FrontierTradeCatalog.SPECIALIST_ROLES: return _fail("Unknown specialist role.")
	var m := meta()
	var specialists := m.specialists as Dictionary
	if role == "none":
		if not specialists.has(id): return _fail("This resident is not a specialist.")
		specialists.erase(id)
		villagers[id] = {"job":"idle", "progress":0.0}
		last_result = "%s returned to general village duty." % id
		changed.emit(); return true
	if not specialists.has(id) and specialists.size() >= specialist_slots():
		return _fail("Raise local reputation to unlock another specialist slot.")
	villagers[id] = {"job":"idle", "progress":0.0}
	specialists[id] = {"role":role, "progress":0.0}
	last_result = "%s is now the local %s." % [id, FrontierTradeCatalog.SPECIALISTS[role].name]
	changed.emit(); return true

func _specialist_can_craft(record: Dictionary, role: String) -> bool:
	var recipe := FrontierTradeCatalog.SPECIALISTS[role].recipe as Dictionary
	for item in recipe:
		if int(record.stock.get(item, 0)) < int(recipe[item]): return false
	return true

func _specialist_consume(record: Dictionary, role: String) -> void:
	var recipe := FrontierTradeCatalog.SPECIALISTS[role].recipe as Dictionary
	for item in recipe:
		record.stock[item] = int(record.stock.get(item, 0)) - int(recipe[item])
		if int(record.stock[item]) <= 0: record.stock.erase(item)

func _tick_specialists(map_id: int, delta: float) -> bool:
	var key := str(map_id)
	if not homesteads.has(key): return false
	var record := homesteads[key] as Dictionary
	var m := _ensure_meta(map_id)
	var specialists := m.specialists as Dictionary
	var produced := false
	for id in specialists.keys():
		if not record.villagers.has(id): continue
		var entry := specialists[id] as Dictionary
		var role := str(entry.role)
		if not FrontierTradeCatalog.SPECIALISTS.has(role): continue
		entry.progress = minf(FrontierTradeCatalog.SPECIALIST_SECONDS, float(entry.progress) + delta)
		if float(entry.progress) >= FrontierTradeCatalog.SPECIALIST_SECONDS:
			if int(m.crates) < crate_capacity(map_id) and _specialist_can_craft(record, role):
				_specialist_consume(record, role)
				m.crates = int(m.crates) + 1
				m.reputation = mini(1000000000, int(m.reputation) + 1)
				entry.progress = 0.0
				produced = true
		specialists[id] = entry
	return produced

func _route_source_available(route: Dictionary) -> int:
	if str(route.item) == "Trade Crate": return trade_crates(int(route.source))
	var record := homesteads.get(str(int(route.source)), {}) as Dictionary
	return int(record.get("stock", {}).get(route.item, 0)) if not record.is_empty() else 0

func _route_take_source(route: Dictionary) -> bool:
	var amount := int(route.amount)
	if _route_source_available(route) < amount: return false
	if str(route.item) == "Trade Crate":
		var m := _ensure_meta(int(route.source)); m.crates = int(m.crates) - amount
	else:
		var record := homesteads[str(int(route.source))] as Dictionary
		record.stock[route.item] = int(record.stock.get(route.item, 0)) - amount
		if int(record.stock[route.item]) <= 0: record.stock.erase(route.item)
	return true

func _route_arrive(route: Dictionary) -> bool:
	var dest := int(route.dest)
	var amount := int(route.cargo)
	if amount <= 0: return true
	if str(route.item) == "Trade Crate":
		add_reputation(int(route.source), amount * 2)
		add_reputation(dest, amount * 3)
		coins = mini(MONEY_LIMIT, coins + amount * 5)
		return true
	var record := homesteads.get(str(dest), {}) as Dictionary
	if record.is_empty(): return false
	if _record_stock_used(record) + amount > _record_stock_capacity(record): return false
	record.stock[route.item] = int(record.stock.get(route.item, 0)) + amount
	add_reputation(int(route.source), 2)
	add_reputation(dest, 2)
	return true

func _tick_routes(delta: float) -> bool:
	var changed_any := false
	for i in range(trade_routes.size()):
		var route := trade_routes[i] as Dictionary
		if not bool(route.enabled): continue
		route.progress = float(route.progress) + delta
		if str(route.phase) == "loading":
			if float(route.progress) >= FrontierTradeCatalog.ROUTE_LOAD_SECONDS:
				if _route_take_source(route):
					route.phase = "transit"; route.cargo = int(route.amount); route.progress = 0.0; changed_any = true
				else: route.progress = 0.0
		else:
			var travel := FrontierTradeCatalog.route_seconds(int(route.source), int(route.dest))
			if float(route.progress) >= travel:
				if _route_arrive(route):
					route.phase = "loading"; route.cargo = 0; route.progress = 0.0; changed_any = true
				else: route.progress = travel
		trade_routes[i] = route
	return changed_any

func tick_village(delta: float) -> void:
	if not is_finite(delta) or delta <= 0 or delta > 300: return
	super.tick_village(delta)
	var changed_any := false
	for key in homesteads.keys():
		if _tick_specialists(str(key).to_int(), delta): changed_any = true
	if _tick_routes(delta): changed_any = true
	if changed_any: changed.emit()

func _has_home_and_store(map_id: int) -> bool:
	var record := homesteads.get(str(map_id), {}) as Dictionary
	return not record.is_empty() and _record_levels(record, "home") > 0 and _record_levels(record, "store") > 0

func routes_from(map_id: int = active_homestead) -> int:
	var total := 0
	for route in trade_routes:
		if int(route.source) == map_id: total += 1
	return total

func create_route(destination: int, item: String, amount: int) -> bool:
	var source := active_homestead
	if destination == source or not homesteads.has(str(destination)): return _fail("Choose another recorded homestead.")
	if item not in FrontierTradeCatalog.ROUTE_GOODS or amount < 1 or amount > 100: return _fail("Choose a valid cargo and amount from 1 to 100.")
	if not _has_home_and_store(source) or not _has_home_and_store(destination): return _fail("Both endpoints need a Hearth House and Storehouse.")
	if routes_from(source) >= FrontierTradeCatalog.route_limit(reputation(source)): return _fail("Raise source reputation to unlock another caravan route.")
	if trade_routes.size() >= FrontierTradeCatalog.MAX_ROUTES: return _fail("Network route limit reached.")
	trade_routes.append({"source":source,"dest":destination,"item":item,"amount":amount,"phase":"loading","progress":0.0,"cargo":0,"enabled":true})
	last_result = "Caravan route created to %s: %d %s per shipment." % [FrontierHomesteadCatalog.map_name(destination), amount, item]
	changed.emit(); return true

func toggle_route(index: int) -> bool:
	if index < 0 or index >= trade_routes.size(): return _fail("Unknown caravan route.")
	trade_routes[index].enabled = not bool(trade_routes[index].enabled)
	last_result = "Caravan route %s." % ("resumed" if trade_routes[index].enabled else "paused")
	changed.emit(); return true

func remove_route(index: int) -> bool:
	if index < 0 or index >= trade_routes.size(): return _fail("Unknown caravan route.")
	if int(trade_routes[index].cargo) > 0: return _fail("This caravan is already in transit. Wait for delivery before removing the route.")
	trade_routes.remove_at(index)
	last_result = "Caravan route removed. No cargo was lost."
	changed.emit(); return true

func route_status(index: int) -> String:
	if index < 0 or index >= trade_routes.size(): return "Unknown route"
	var route := trade_routes[index] as Dictionary
	if not bool(route.enabled): return "Paused"
	if str(route.phase) == "loading":
		return "Loading / source has %d / dispatch in %ds" % [_route_source_available(route), ceili(maxf(0, FrontierTradeCatalog.ROUTE_LOAD_SECONDS - float(route.progress)))]
	return "In transit / %d %s / %ds remaining" % [int(route.cargo), str(route.item), ceili(maxf(0, FrontierTradeCatalog.route_seconds(int(route.source), int(route.dest)) - float(route.progress)))]

func defense_score(map_id: int = active_homestead) -> int:
	var record := homesteads.get(str(map_id), {}) as Dictionary
	if record.is_empty(): return 0
	return int(meta(map_id).defense) * 25 + record.villagers.size() * 2 + _record_level_sum(record) * 3

func threat_score(map_id: int = active_homestead) -> int:
	return maxi(0, FrontierHomesteadCatalog.tier_for_id(map_id) * 12 + reputation_level(map_id) * 5 - defense_score(map_id))

func upgrade_defense() -> bool:
	var m := meta()
	var next := int(m.defense) + 1
	if next > 3: return _fail("Settlement defence is already level 3.")
	var cost := FrontierTradeCatalog.defense_cost(next)
	for item in cost.materials:
		if int(village_stock.get(item, 0)) < int(cost.materials[item]): return _fail("Defence upgrades use LOCAL stock. Need " + SettlementCatalog.cost_text(cost.materials) + ".")
	if int(m.crates) < int(cost.crates): return _fail("Need %d Trade Crates from specialists." % int(cost.crates))
	for item in cost.materials:
		village_stock[item] = int(village_stock.get(item, 0)) - int(cost.materials[item])
		if int(village_stock[item]) <= 0: village_stock.erase(item)
	m.crates = int(m.crates) - int(cost.crates)
	m.defense = next
	add_reputation(active_homestead, 10 * next)
	last_result = "Settlement defence upgraded to level %d. Defence score: %d." % [next, defense_score()]
	changed.emit(); return true

func storage_goods(destination: String) -> Array:
	return FrontierTradeCatalog.LOCAL_GOODS if destination == "village" else super.storage_goods(destination)

func map_summary(map_id: int) -> Dictionary:
	var result := super.map_summary(map_id)
	if result.is_empty(): return result
	result.reputation = reputation(map_id)
	result.reputation_level = reputation_level(map_id)
	result.crates = trade_crates(map_id)
	result.defense = defense_score(map_id)
	result.style = FrontierTradeCatalog.style_for_map(map_id).name
	return result

func snapshot() -> Dictionary:
	var data := super.snapshot()
	data.settlement_meta = settlement_meta.duplicate(true)
	data.trade_routes = trade_routes.duplicate(true)
	return data

func restore(data: Dictionary) -> void:
	super.restore(data)
	settlement_meta = data.get("settlement_meta", {}).duplicate(true)
	trade_routes = data.get("trade_routes", []).duplicate(true)
	for key in homesteads.keys(): _ensure_meta(str(key).to_int())
	changed.emit()

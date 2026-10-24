class_name SettlementState
extends HomesteadState
## M11: levelled buildings, removable plots and capacity-safe material transfers.
var removed_plots: Array[int] = []

func total_levels(kind: String) -> int:
	var total := 0
	for b in buildings:
		if b.kind == kind: total += int(b.get("level", 1))
	return total

func beds() -> int:
	return mini(SettlementCatalog.PEOPLE.size(), 2 * (total_levels("home") + total_levels("cottage")))

func stock_capacity() -> int:
	return 400 + 600 * total_levels("store")

func job_capacity(job: String) -> int:
	if job == "idle": return SettlementCatalog.PEOPLE.size()
	if not HomesteadCatalog.JOBS.has(job): return 0
	return 2 * total_levels(str(HomesteadCatalog.JOBS[job].building))

func afford_cost(cost: Dictionary) -> bool:
	for item in cost:
		if available_material(item) < int(cost[item]): return false
	return true

func build(plot: Variant, kind: String) -> bool:
	if not plot is int or plot < 0 or plot >= HomesteadCatalog.PLOTS or not HomesteadCatalog.BUILDINGS.has(kind): return _fail("Invalid plot or building.")
	if removed_plots.has(plot): return _fail("Restore this cleared plot before building here.")
	if not building_at(plot).is_empty(): return _fail("This plot already has a building.")
	if kind != "home" and building_count("home") == 0: return _fail("Build your Hearth House first.")
	var spec: Dictionary = HomesteadCatalog.BUILDINGS[kind]
	if building_count(kind) >= int(spec.limit): return _fail("Building limit reached. Upgrade your existing buildings for more capacity.")
	if not afford_cost(spec.cost): return _fail("Need " + SettlementCatalog.cost_text(spec.cost) + ". Nothing spent.")
	for item in spec.cost: _spend_material(item, int(spec.cost[item]))
	buildings.append({"plot":plot, "kind":kind, "level":1})
	last_result = "Built %s on plot %d." % [spec.name, plot + 1]
	changed.emit()
	return true

func upgrade_building(plot: int) -> bool:
	var b := building_at(plot)
	if b.is_empty(): return _fail("Build on this plot before upgrading.")
	var level := int(b.level)
	if level >= SettlementCatalog.MAX_LEVEL: return _fail("This building is already level 3.")
	var cost := SettlementCatalog.upgrade_cost(b.kind, level)
	if not afford_cost(cost): return _fail("Need " + SettlementCatalog.cost_text(cost) + ". Nothing spent.")
	for item in cost: _spend_material(item, int(cost[item]))
	b.level = level + 1
	last_result = "%s upgraded to level %d: %s." % [HomesteadCatalog.BUILDINGS[b.kind].name, b.level, SettlementCatalog.benefit(b.kind, b.level)]
	changed.emit()
	return true

func demolition_refund(plot: int) -> Dictionary:
	var b := building_at(plot)
	if b.is_empty(): return {}
	var cost := SettlementCatalog.investment(b.kind, int(b.level))
	for item in cost: cost[item] = int(cost[item]) / 2
	return cost

func demolition_blocker(plot: int) -> String:
	var b := building_at(plot)
	if b.is_empty(): return "There is no building on this plot."
	var level := int(b.level)
	if b.kind == "home" and (buildings.size() > 1 or not villagers.is_empty()): return "Other buildings or residents still need the Hearth House."
	if b.kind in ["home", "cottage"] and beds() - level * 2 < villagers.size(): return "Residents still need these beds. Upgrade replacement housing first."
	for job in HomesteadCatalog.JOB_ORDER:
		if HomesteadCatalog.JOBS[job].building == b.kind and workers_in(job) > job_capacity(job) - level * 2: return "Reassign workers before removing these gathering jobs."
	var total := 0
	for n in demolition_refund(plot).values(): total += int(n)
	var remaining := stock_capacity() - (600 * level if b.kind == "store" else 0)
	if stock_used() + total > remaining: return "Withdraw stock first: remaining storage must fit your stock and the refund."
	return ""

func demolish(plot: int) -> bool:
	var blocked := demolition_blocker(plot)
	if not blocked.is_empty(): return _fail(blocked)
	var refund := demolition_refund(plot)
	buildings.erase(building_at(plot))
	for item in refund: village_stock[item] = int(village_stock.get(item, 0)) + int(refund[item])
	last_result = "Building demolished. Half of construction AND upgrade materials returned. Plot is available again."
	changed.emit()
	return true

func remove_plot(plot: Variant) -> bool:
	if not plot is int or plot < 0 or plot >= HomesteadCatalog.PLOTS or removed_plots.has(plot): return _fail("Invalid or already cleared plot.")
	if not building_at(plot).is_empty():
		var blocked := demolition_blocker(plot)
		if not blocked.is_empty(): return _fail(blocked)
		var refund := demolition_refund(plot)
		buildings.erase(building_at(plot))
		for item in refund: village_stock[item] = int(village_stock.get(item, 0)) + int(refund[item])
	removed_plots.append(plot)
	last_result = "Plot %d cleared, including its marker. Restore it for free from Build plots." % (plot + 1)
	changed.emit()
	return true

func restore_plot(plot: int) -> bool:
	if not removed_plots.has(plot): return _fail("This plot is already available.")
	removed_plots.erase(plot)
	last_result = "Plot %d restored. No materials spent." % (plot + 1)
	changed.emit()
	return true

func recruit(id: String) -> bool:
	if not SettlementCatalog.PEOPLE.has(id) or villagers.has(id): return _fail("Unknown or already recruited resident.")
	if villagers.size() >= beds(): return _fail("Upgrade your house or cottages for more beds.")
	var price := recruit_price()
	if coins < price: return _fail("Need %d coins to recruit this resident." % price)
	coins -= price
	villagers[id] = {"job":"idle", "progress":0.0}
	last_result = "%s joined. Assign a job at a gathering site." % id
	changed.emit()
	return true

func tick_village(delta: float) -> void:
	if not is_finite(delta) or delta <= 0 or delta > 300: return
	var produced := false
	for id in SettlementCatalog.PEOPLE:
		if not villagers.has(id): continue
		var resident: Dictionary = villagers[id]
		if resident.job == "idle" or stock_used() >= stock_capacity(): continue
		resident.progress = float(resident.progress) + delta
		var spec: Dictionary = HomesteadCatalog.JOBS[resident.job]
		while float(resident.progress) >= HomesteadCatalog.WORK_SECONDS:
			resident.progress -= HomesteadCatalog.WORK_SECONDS
			var amount := mini(int(spec.amount), stock_capacity() - stock_used())
			village_stock[spec.item] = int(village_stock.get(spec.item, 0)) + amount
			produced = true
			if stock_used() >= stock_capacity():
				resident.progress = 0.0
				break
	if produced: changed.emit()

func storage_goods(destination: String) -> Array:
	return HomesteadCatalog.GOODS if destination == "village" else FrontierState.GOODS
func storage_used(destination: String) -> int:
	return stock_used() if destination == "village" else bank_used()
func storage_capacity(destination: String) -> int:
	return stock_capacity() if destination == "village" else FrontierState.BANK_CAPACITY
func storage_display_name(destination:String)->String:
	return "Village stockpile" if destination=="village" else "Town storage"

func transfer_materials(destination: String, item: String, amount: Variant, deposit: bool, all_items: bool = false) -> bool:
	if destination not in ["bank", "village"]: return _fail("Unknown storage destination.")
	var all_quantity: bool = amount is String and amount == "all"
	if not all_quantity and (not amount is int or amount < 1 or amount > 1000000): return _fail("Enter a positive whole-number quantity.")
	if all_items and not all_quantity: return _fail("Whole-inventory transfers require All.")
	var allowed := storage_goods(destination)
	if not all_items and not allowed.has(item): return _fail("This item cannot be stored here.")
	var store: Dictionary = village_stock if destination == "village" else bank
	var source: Dictionary = inventory if deposit else store
	var target: Dictionary = store if deposit else inventory
	var room := storage_capacity(destination) - storage_used(destination) if deposit else capacity() - used()
	var plan: Dictionary = {}
	for key in allowed if all_items else [item]:
		var available := int(source.get(key, 0))
		var take := mini(available, room) if all_quantity else int(amount)
		if not all_quantity and (available < take or room < take): return _fail("Not enough items or destination space. Nothing moved.")
		if take <= 0: continue
		plan[key] = take
		room -= take
	if plan.is_empty(): return _fail("Nothing moved: no eligible items or destination is full.")
	var moved := 0
	for key in plan:
		var take := int(plan[key])
		source[key] = int(source[key]) - take
		if int(source[key]) == 0: source.erase(key)
		target[key] = int(target.get(key, 0)) + take
		moved += take
	last_result = "%s %d material units %s %s. Any excess stays where it was." % ["Stored" if deposit else "Withdrew", moved, "in" if deposit else "from", "village stock" if destination == "village" else "town storage"]
	changed.emit()
	return true

func transfer_stock(item: String, quantity: int, deposit: bool) -> bool:
	return transfer_materials("village", item, quantity, deposit)
func snapshot() -> Dictionary:
	var data := super.snapshot()
	data.removed_plots = removed_plots.duplicate()
	return data
func restore(data: Dictionary) -> void:
	removed_plots.clear()
	for plot in data.get("removed_plots", []): removed_plots.append(int(plot))
	super.restore(data)

class_name M30State
extends ContractState
## M30 adds shared Sanctuary facilities without changing the inherited M29 systems.

const FACILITY_META_KEYS := ["edition", "levels", "archive_research", "archive_remainder", "tonics"]
const TONIC_CAP := 100
const TONIC_HEAL := 35
const PARTY_TONIC_HEAL_PERCENT := 25

var facility_meta:Dictionary = empty_facility_meta()

func _init() -> void:
	super()
	facility_meta = empty_facility_meta(int(nursery.get("level", 0)))

static func empty_facility_meta(nursery_level:int=0) -> Dictionary:
	return {
		"edition": SpecialistFacilityCatalog.EDITION,
		"levels": {"lodge":1, "nursery":clampi(nursery_level, 0, 3), "training":1, "archive":0, "herbalist":0, "genetics":1},
		"archive_research":0,
		"archive_remainder":0.0,
		"tonics":0
	}

static func _normalized_levels(raw:Variant, nursery_level:int) -> Dictionary:
	var levels:Dictionary = empty_facility_meta(nursery_level).levels
	if not raw is Dictionary:
		return levels
	for id in SpecialistFacilityCatalog.IDS:
		var level:Variant = raw.get(id, levels[id])
		if MissionLodgeState.integer(level, 0, 3):
			levels[id] = int(level)
	levels.nursery = clampi(nursery_level, 0, 3)
	return levels

static func normalize_facility_meta(raw:Variant, nursery_level:int=0) -> Dictionary:
	var out := empty_facility_meta(nursery_level)
	if not raw is Dictionary or raw.get("edition") != SpecialistFacilityCatalog.EDITION:
		return out
	out.levels = _normalized_levels(raw.get("levels", {}), nursery_level)
	if MissionLodgeState.integer(raw.get("archive_research", 0), 0, 3):
		out.archive_research = int(raw.archive_research)
	var remainder:Variant = raw.get("archive_remainder", 0.0)
	if (remainder is int or remainder is float) and is_finite(float(remainder)) and float(remainder) >= 0.0 and float(remainder) < 1.0:
		out.archive_remainder = float(remainder)
	if MissionLodgeState.integer(raw.get("tonics", 0), 0, TONIC_CAP):
		out.tonics = int(raw.tonics)
	return out

static func valid_facility_meta(raw:Variant, nursery_level:int) -> bool:
	if not raw is Dictionary or raw.size() != FACILITY_META_KEYS.size() or raw.get("edition") != SpecialistFacilityCatalog.EDITION:
		return false
	var levels:Variant = raw.get("levels")
	if not levels is Dictionary or levels.size() != SpecialistFacilityCatalog.IDS.size():
		return false
	for id in SpecialistFacilityCatalog.IDS:
		if not MissionLodgeState.integer(levels.get(id, null), 0, 3):
			return false
	if int(levels.nursery) != nursery_level:
		return false
	if not MissionLodgeState.integer(raw.get("archive_research", null), 0, 3):
		return false
	if int(raw.archive_research) > int(levels.archive):
		return false
	var remainder:Variant = raw.get("archive_remainder")
	if not (remainder is int or remainder is float) or not is_finite(float(remainder)) or float(remainder) < 0.0 or float(remainder) >= 1.0:
		return false
	return MissionLodgeState.integer(raw.get("tonics", null), 0, TONIC_CAP)

func facility_level(id:String) -> int:
	return int(facility_meta.get("levels", {}).get(id, 0)) if id in SpecialistFacilityCatalog.IDS else 0

func egg_capacity() -> int:
	return SpecialistFacilityCatalog.egg_capacity(facility_level("nursery"))

func nursery_upgrade_quote() -> Dictionary:
	var quote := quote_facility_upgrade("nursery")
	quote.speed_percent = NurseryCatalog.facility_speed_percent(int(quote.get("next_level", facility_level("nursery"))))
	return quote

func nursery_quote() -> Dictionary:
	return nursery_upgrade_quote()

func upgrade_nursery(expected_token:String) -> Dictionary:
	return upgrade_facility("nursery", expected_token)

func dna_display_slots() -> int:
	return 2 + 2 * facility_level("genetics")

func snapshot() -> Dictionary:
	var data := super.snapshot()
	data.facility_meta = normalize_facility_meta(facility_meta, int(nursery.get("level", 0)))
	return data

func restore(data:Dictionary) -> void:
	var raw_nursery:Variant = data.get("nursery", {})
	var saved_nursery_level := int(raw_nursery.get("level", 0)) if raw_nursery is Dictionary else 0
	# NurseryState restores its egg list before the rest of the M30 extension.
	# Seed the facility level first so a valid Level II/III save keeps all eggs.
	facility_meta = normalize_facility_meta(data.get("facility_meta", {}), saved_nursery_level)
	super.restore(data)
	facility_meta = normalize_facility_meta(data.get("facility_meta", {}), int(nursery.get("level", 0)))

func _facility_token(id:String, current:int, cost:Dictionary) -> String:
	return JSON.stringify([id, current, int(cost.get("coins", -1)), cost.get("materials", {}), coins, frontier, inventory, shared_stockpile, facility_meta.levels]).sha256_text()

func _cost_issues(cost:Dictionary) -> Array[String]:
	var issues:Array[String] = []
	var coin_cost := int(cost.get("coins", -1))
	if coin_cost < 0:
		issues.append("This facility has no valid upgrade cost.")
	elif coins < coin_cost:
		issues.append("Need %d Expedition Coins." % coin_cost)
	var materials:Variant = cost.get("materials", {})
	if not materials is Dictionary:
		issues.append("Facility material costs are invalid.")
	else:
		for item in materials:
			if item not in FrontierState.GOODS or not MissionLodgeState.integer(materials[item], 0, MissionLodgeState.MAX_COUNT):
				issues.append("Facility material costs are invalid.")
				break
			if material_count(str(item)) < int(materials[item]):
				issues.append("Need %d %s." % [int(materials[item]), str(item)])
	return issues

func quote_facility_upgrade(id:String) -> Dictionary:
	if id not in SpecialistFacilityCatalog.IDS:
		return {"ok":false, "reason":"Unknown Sanctuary facility."}
	var current := facility_level(id)
	if current >= 3:
		return {"ok":false, "reason":"%s is already Level 3." % SpecialistFacilityCatalog.definition(id).name}
	var next := current + 1
	var cost := SpecialistFacilityCatalog.upgrade_cost(id, next)
	var issues := _cost_issues(cost)
	var token := _facility_token(id, current, cost)
	return {"ok":issues.is_empty(), "reason":issues[0] if not issues.is_empty() else "", "facility":id, "level":current, "next_level":next, "cost":cost, "token":token}

func _pay_cost(cost:Dictionary) -> bool:
	if coins < int(cost.get("coins", -1)):
		return false
	var materials:Dictionary = cost.get("materials", {})
	for item in materials:
		if material_count(str(item)) < int(materials[item]):
			return false
	var before := snapshot()
	for item in materials:
		if not _consume_material(str(item), int(materials[item])):
			restore(before)
			return false
	coins -= int(cost.coins)
	return true

func upgrade_facility(id:String, expected_token:String) -> Dictionary:
	var quote := quote_facility_upgrade(id)
	if not bool(quote.get("ok", false)):
		return {"ok":false, "reason":str(quote.get("reason", "Facility upgrade is unavailable."))}
	if expected_token.is_empty() or expected_token != str(quote.token):
		return {"ok":false, "reason":"Facility review changed. Review the current costs again."}
	var before := snapshot()
	if not _pay_cost(quote.cost):
		restore(before)
		return {"ok":false, "reason":"Materials changed. No facility upgrade was made."}
	facility_meta.levels[id] = int(quote.next_level)
	if id == "nursery":
		nursery.level = int(quote.next_level)
	changed.emit()
	return {"ok":true, "reason":"%s upgraded to Level %d. Work already in progress keeps its original finish time." % [SpecialistFacilityCatalog.definition(id).name, int(quote.next_level)], "facility":id, "level":int(quote.next_level)}

func archive_research_quote() -> Dictionary:
	var current := int(facility_meta.archive_research)
	var next := current + 1
	if facility_level("archive") < 1:
		return {"ok":false, "reason":"Build the Fossil Archive first."}
	if current >= 3:
		return {"ok":false, "reason":"Fossil Archive research is complete."}
	if facility_level("archive") < next:
		return {"ok":false, "reason":"Upgrade the Fossil Archive to Level %d first." % next}
	var cost := SpecialistFacilityCatalog.research_cost(next)
	var issues := _cost_issues(cost)
	var token := JSON.stringify([current, facility_level("archive"), cost, coins, inventory, shared_stockpile, facility_meta.archive_remainder]).sha256_text()
	return {"ok":issues.is_empty(), "reason":issues[0] if not issues.is_empty() else "", "next_level":next, "cost":cost, "yield_bonus":SpecialistFacilityCatalog.archive_yield_percent(next), "token":token}

func research_archive(expected_token:String) -> Dictionary:
	var quote := archive_research_quote()
	if not bool(quote.get("ok", false)):
		return {"ok":false, "reason":str(quote.get("reason", "Archive research is unavailable."))}
	if expected_token.is_empty() or expected_token != str(quote.token):
		return {"ok":false, "reason":"Archive research review changed. Review the costs again."}
	var before := snapshot()
	if not _pay_cost(quote.cost):
		restore(before)
		return {"ok":false, "reason":"Materials changed. No research was completed."}
	facility_meta.archive_research = int(quote.next_level)
	changed.emit()
	return {"ok":true, "reason":"Fossil research complete. Fossil Excavation now gains +%d%% yield." % int(quote.yield_bonus)}

func complete_gather(skill:String, base_amount:int) -> int:
	var amount := maxi(0, base_amount)
	if skill == "Fossil Excavation" and int(facility_meta.archive_research) > 0:
		var fractional := float(amount) * float(SpecialistFacilityCatalog.archive_yield_percent(int(facility_meta.archive_research))) / 100.0 + float(facility_meta.archive_remainder)
		var extra := int(floor(fractional + 0.0000001))
		facility_meta.archive_remainder = clampf(fractional - float(extra), 0.0, 0.9999999)
		amount += extra
	return super.complete_gather(skill, amount)

func tonic_batch_quote(batch:int) -> Dictionary:
	if facility_level("herbalist") < 1:
		return {"ok":false, "reason":"Build the Herbalist Hut first."}
	if batch not in [1, 5, 10]:
		return {"ok":false, "reason":"Choose a batch of 1, 5 or 10 tonics."}
	var current := int(facility_meta.tonics)
	if current + batch > TONIC_CAP:
		return {"ok":false, "reason":"Herbalist storage holds at most %d tonics." % TONIC_CAP}
	var recipe := SpecialistFacilityCatalog.tonic_recipe()
	var cost := {"coins":int(recipe.coins) * batch, "materials":{}}
	for item in recipe.materials:
		cost.materials[item] = int(recipe.materials[item]) * batch
	var issues := _cost_issues(cost)
	var token := JSON.stringify([batch, current, cost, coins, inventory, shared_stockpile]).sha256_text()
	return {"ok":issues.is_empty(), "reason":issues[0] if not issues.is_empty() else "", "batch":batch, "count":current, "cost":cost, "token":token}

func craft_tonics(batch:int, expected_token:String) -> Dictionary:
	var quote := tonic_batch_quote(batch)
	if not bool(quote.get("ok", false)):
		return {"ok":false, "reason":str(quote.get("reason", "Tonic order is unavailable."))}
	if expected_token.is_empty() or expected_token != str(quote.token):
		return {"ok":false, "reason":"Tonic order changed. Review the batch and cost again."}
	var before := snapshot()
	if not _pay_cost(quote.cost):
		restore(before)
		return {"ok":false, "reason":"Materials changed. No tonics were crafted."}
	facility_meta.tonics = int(facility_meta.tonics) + batch
	changed.emit()
	return {"ok":true, "reason":"Crafted %d Herbal Tonic%s." % [batch, "" if batch == 1 else "s"], "tonics":int(facility_meta.tonics)}

func consume_tonic() -> Dictionary:
	if int(facility_meta.tonics) < 1:
		return {"ok":false, "reason":"No Herbal Tonics are in storage."}
	var healed:Array[String] = []
	for id_value in active_party:
		var id := str(id_value)
		if not creatures.has(id):
			continue
		var record:Dictionary = creatures[id]
		if int(record.get("health", 0)) <= 0 or int(record.get("health", 0)) >= int(record.get("max_health", 0)):
			continue
		var amount := maxi(1, ceili(float(record.max_health) * float(PARTY_TONIC_HEAL_PERCENT) / 100.0))
		set_creature_health(id, mini(int(record.max_health), int(record.health) + amount))
		healed.append(id)
	facility_meta.tonics = int(facility_meta.tonics) - 1
	changed.emit()
	return {"ok":true, "reason":"Used one Herbal Tonic. It restores %d explorer HP and heals living active companions by %d%% max HP; it cannot revive a downed companion." % [TONIC_HEAL, PARTY_TONIC_HEAL_PERCENT], "healed":healed}

func training_drill_quote() -> Dictionary:
	var level := facility_level("training")
	if level < 1:
		return {"ok":false, "reason":"Build the Training Yard first."}
	if active_party.is_empty():
		return {"ok":false, "reason":"Choose an active companion party before starting a growth drill."}
	var cost := SpecialistFacilityCatalog.training_drill_cost(level)
	var issues := _cost_issues(cost)
	var records:Array=[]
	for id in active_party:
		var record:Dictionary = creature(str(id))
		records.append([str(id), int(record.get("growth", 0)), growth_xp(str(id))])
	var token := JSON.stringify([level, records, cost, coins, inventory, shared_stockpile]).sha256_text()
	return {"ok":issues.is_empty(), "reason":issues[0] if not issues.is_empty() else "", "level":level, "xp":SpecialistFacilityCatalog.training_drill_xp(level), "cost":cost, "token":token}

func run_training_drill(expected_token:String) -> Dictionary:
	var quote := training_drill_quote()
	if not bool(quote.get("ok", false)):
		return {"ok":false, "reason":str(quote.get("reason", "Growth drill is unavailable."))}
	if expected_token.is_empty() or expected_token != str(quote.token):
		return {"ok":false, "reason":"Growth drill review changed. Review the current team and cost again."}
	var before := snapshot()
	if not _pay_cost(quote.cost):
		restore(before)
		return {"ok":false, "reason":"Materials changed. No drill was completed."}
	var xp_total := 0
	for _step in range(1 + 2 * int(quote.level)):
		var award := award_growth_xp("training", active_party)
		if not bool(award.get("ok", false)):
			restore(before)
			return {"ok":false, "reason":"Growth drill failed safely; no cost or progress changed."}
		xp_total += int(award.xp) * active_party.size()
	changed.emit()
	return {"ok":true, "reason":"Training Yard drill complete. Your active companions earned %d Growth XP each." % int(quote.xp), "xp_each":int(quote.xp), "total_xp":xp_total}

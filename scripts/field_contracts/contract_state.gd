class_name ContractState
extends ProfessionState
## M29 adds timestamped weekly contracts and sticky, save-derived Journey milestones.

const CONTRACT_VERSION := 1
const MAX_EVENT_ID := 100000000
const MAX_CONTRACT_SAVE_EVENTS := ContractCatalog.MAX_WEEK_EVENTS
const META_KEYS := ["edition", "week_id", "next_event_id", "events", "claimed", "journey"]
const JOURNEY_KEYS := ["edition", "earned", "claimed", "pinned_id", "titles", "decorations"]

var contract_meta: Dictionary = empty_contract_meta()

static func empty_journey() -> Dictionary:
	return {"edition":CONTRACT_VERSION, "earned":[], "claimed":[], "pinned_id":"", "titles":[], "decorations":[]}

static func empty_contract_meta() -> Dictionary:
	return {"edition":CONTRACT_VERSION, "week_id":0, "next_event_id":1, "events":[], "claimed":[], "journey":empty_journey()}

static func normalize_string_ids(raw: Variant, allowed: Array, limit: int) -> Array:
	var out: Array = []
	if not raw is Array:
		return out
	for value in raw:
		if value is String and value in allowed and value not in out:
			out.append(value)
			if out.size() >= limit:
				break
	out.sort()
	return out

static func normalize_journey(raw: Variant) -> Dictionary:
	var out := empty_journey()
	if not raw is Dictionary or raw.get("edition") != CONTRACT_VERSION:
		return out
	var earned := normalize_string_ids(raw.get("earned", []), ContractCatalog.JOURNEY_IDS, ContractCatalog.JOURNEY_IDS.size())
	var claimed := normalize_string_ids(raw.get("claimed", []), earned, ContractCatalog.JOURNEY_IDS.size())
	var pin: Variant = raw.get("pinned_id", "")
	if pin is String and (pin.is_empty() or pin in ContractCatalog.JOURNEY_IDS):
		out.pinned_id = pin
	out.earned = earned
	out.claimed = claimed
	out.titles = normalize_string_ids(raw.get("titles", []), ContractCatalog.title_ids(), ContractCatalog.title_ids().size())
	out.decorations = normalize_string_ids(raw.get("decorations", []), ContractCatalog.decoration_ids(), ContractCatalog.decoration_ids().size())
	return out

static func _valid_event(event: Variant, week_id: int) -> bool:
	if not event is Dictionary or event.size() != 6:
		return false
	if not event.get("id") is String or not event.id.begins_with("event-"):
		return false
	var suffix: String = str(event.id).trim_prefix("event-")
	if not suffix.is_valid_int() or str(int(suffix)) != suffix or not MissionLodgeState.integer(int(suffix), 1, MAX_EVENT_ID):
		return false
	if event.get("week_id") != week_id or not event.get("kind") is String or event.kind not in ["campaign_win", "gather", "craft", "hatch", "region_visit", "mutant_defeat"]:
		return false
	if not MissionLodgeState.timestamp(event.get("completed_at_ms")) or ContractCatalog.week_id_for_ms(float(event.completed_at_ms)) != week_id:
		return false
	if not MissionLodgeState.integer(event.get("region_id"), -1, ExpeditionCatalog.REGIONS - 1):
		return false
	if not MissionLodgeState.integer(event.get("map_id"), -1, ExpeditionCatalog.TIERS * ExpeditionCatalog.REGIONS - 1):
		return false
	return true

static func normalize_contract_meta(raw: Variant) -> Dictionary:
	var out := empty_contract_meta()
	if not raw is Dictionary or raw.get("edition") != CONTRACT_VERSION:
		return out
	if not MissionLodgeState.integer(raw.get("week_id"), 0, ContractState.MAX_EVENT_ID):
		return out
	var week_id := int(raw.week_id)
	var events: Variant = raw.get("events", [])
	if not events is Array or events.size() > MAX_CONTRACT_SAVE_EVENTS:
		return out
	var normalized_events: Array = []
	var event_ids: Array[String] = []
	var max_event_id := 0
	for value in events:
		if not _valid_event(value, week_id):
			continue
		var event_id := str(value.id)
		if event_id in event_ids:
			continue
		event_ids.append(event_id)
		max_event_id = maxi(max_event_id, int(event_id.trim_prefix("event-")))
		normalized_events.append(value.duplicate(true))
	var next: Variant = raw.get("next_event_id", max_event_id + 1)
	if not MissionLodgeState.integer(next, 1, MAX_EVENT_ID + 1):
		next = max_event_id + 1
	out.week_id = week_id
	out.next_event_id = maxi(int(next), max_event_id + 1)
	out.events = normalized_events
	out.claimed = normalize_string_ids(raw.get("claimed", []), ContractCatalog.WEEKLY_IDS, ContractCatalog.WEEKLY_IDS.size())
	out.journey = normalize_journey(raw.get("journey", {}))
	return out

static func valid_contract_meta(raw: Variant) -> bool:
	if not raw is Dictionary or raw.size() != META_KEYS.size() or raw.get("edition") != CONTRACT_VERSION:
		return false
	if not MissionLodgeState.integer(raw.get("week_id"), 0, MAX_EVENT_ID):
		return false
	if not MissionLodgeState.integer(raw.get("next_event_id"), 1, MAX_EVENT_ID + 1):
		return false
	if not raw.get("events") is Array or raw.events.size() > MAX_CONTRACT_SAVE_EVENTS:
		return false
	var seen: Array[String] = []
	var max_event_id := 0
	for event in raw.events:
		if not _valid_event(event, int(raw.week_id)):
			return false
		if str(event.id) in seen:
			return false
		seen.append(str(event.id))
		max_event_id = maxi(max_event_id, int(str(event.id).trim_prefix("event-")))
	if int(raw.next_event_id) <= max_event_id:
		return false
	if not raw.get("claimed") is Array:
		return false
	var claimed := normalize_string_ids(raw.claimed, ContractCatalog.WEEKLY_IDS, ContractCatalog.WEEKLY_IDS.size())
	if not MissionLodgeState.same(raw.claimed, claimed):
		return false
	var journey: Variant = raw.get("journey")
	if not journey is Dictionary or journey.size() != JOURNEY_KEYS.size() or journey.get("edition") != CONTRACT_VERSION:
		return false
	var normalized_journey := normalize_journey(journey)
	return MissionLodgeState.same(journey, normalized_journey) and MissionLodgeState.same(raw, normalize_contract_meta(raw))

func sync_contract_week(now: float = -1.0) -> bool:
	var clock := effective_now(now)
	var current := ContractCatalog.week_id_for_ms(clock)
	var previous := int(contract_meta.get("week_id", 0))
	if current <= previous:
		return false
	contract_meta.week_id = current
	contract_meta.next_event_id = 1
	contract_meta.events = []
	contract_meta.claimed = []
	changed.emit()
	return true

func record_contract_event(kind: String, region_id: int = -1, map_id: int = -1, now: float = -1.0) -> bool:
	if kind not in ["campaign_win", "gather", "craft", "hatch", "region_visit", "mutant_defeat"]:
		return false
	if not MissionLodgeState.integer(region_id, -1, ExpeditionCatalog.REGIONS - 1) or not MissionLodgeState.integer(map_id, -1, ExpeditionCatalog.TIERS * ExpeditionCatalog.REGIONS - 1):
		return false
	sync_contract_week(now)
	if contract_meta.events.size() >= MAX_CONTRACT_SAVE_EVENTS or int(contract_meta.next_event_id) > MAX_EVENT_ID:
		return false
	var completed := effective_now(now)
	var event_id := "event-%d" % int(contract_meta.next_event_id)
	contract_meta.next_event_id = int(contract_meta.next_event_id) + 1
	contract_meta.events.append({"id":event_id, "week_id":int(contract_meta.week_id), "kind":kind, "completed_at_ms":completed, "region_id":region_id, "map_id":map_id})
	changed.emit()
	return true

func _active_region() -> int:
	return posmod(int(active_homestead), ExpeditionCatalog.REGIONS)

func _active_map_id() -> int:
	return clampi(int(active_homestead), 0, ExpeditionCatalog.TIERS * ExpeditionCatalog.REGIONS - 1)

func complete_gather(skill: String, base_amount: int) -> int:
	var amount := super.complete_gather(skill, base_amount)
	if base_amount > 0 and skill in ProfessionCatalog.PROFESSION_SKILLS and skill != "Crafting":
		record_contract_event("gather", _active_region(), _active_map_id())
	return amount

func _finish_job(meta: Dictionary, job: Dictionary) -> void:
	super._finish_job(meta, job)
	sync_contract_week()
	var ready_at := float(job.get("ready_at", -1.0))
	if MissionLodgeState.timestamp(ready_at) and ContractCatalog.week_id_for_ms(ready_at) == int(contract_meta.week_id):
		record_contract_event("craft", _active_region(), _active_map_id())

func hatch_egg(egg_id: String, now: float = -1.0) -> Dictionary:
	var result: Dictionary = super.hatch_egg(egg_id, now)
	if bool(result.get("ok", false)):
		record_contract_event("hatch", _active_region(), _active_map_id(), now)
	return result

func complete_stage(stage: int) -> bool:
	var completed := super.complete_stage(stage)
	if completed:
		var info := ExpeditionCatalog.encounter(stage)
		var region := int(info.get("biome", _active_region()))
		record_contract_event("campaign_win", region, ExpeditionCatalog.map_id(1, region))
	return completed

func mark_mutant_encounter_defeated(boss_id: String, tier: int, token: String) -> bool:
	var accepted := super.mark_mutant_encounter_defeated(boss_id, tier, token)
	if accepted:
		record_contract_event("mutant_defeat", _active_region(), _active_map_id())
	return accepted

func _journey_raw_progress(id: String) -> int:
	match id:
		"first_victory": return maxi(0, int(frontier) - 1)
		"chart_five_maps", "visit_twenty_maps": return map_visits.size()
		"three_companions": return active_party.size()
		"first_hatch": return int(nursery.get("total_hatched", 0))
		"three_homesteads":
			var built := 0
			for record in homesteads.values():
				if record is Dictionary and record.get("buildings", []) is Array and not record.buildings.is_empty():
					built += 1
			return built
		"craft_ten": return int(profession_meta.get("actions", {}).get("Crafting", 0))
		"field_practised":
			var actions: Dictionary = profession_meta.get("actions", {})
			var total := int(actions.get("Crafting", 0))
			for skill in ProfessionCatalog.PROFESSION_SKILLS:
				if skill != "Crafting": total += int(actions.get(skill, 0))
			return total
		"first_dungeon": return map_dungeons.size()
		"five_expeditions": return int(mission_lodge.get("completed_total", 0))
		"first_prime":
			var count := 0
			for record in creatures.values():
				if record is Dictionary and bool(record.get("prime", false)): count += 1
			return count
		"first_mutant":
			var victories: Dictionary = mutant_rewards.get("mutant_victories", {})
			return victories.size()
	return 0

func reconcile_journey() -> bool:
	var journey: Dictionary = contract_meta.journey
	var changed_any := false
	for goal in ContractCatalog.journey_goals():
		var id := str(goal.id)
		if _journey_raw_progress(id) >= int(goal.target) and id not in journey.earned:
			journey.earned.append(id)
			changed_any = true
	if not str(journey.pinned_id).is_empty() and (journey.pinned_id in journey.claimed or ContractCatalog.journey_goal(str(journey.pinned_id)).is_empty()):
		journey.pinned_id = ""
		changed_any = true
	if changed_any:
		journey.earned.sort()
		changed.emit()
	return changed_any

func journey_goals() -> Array[Dictionary]:
	reconcile_journey()
	var out: Array[Dictionary] = []
	var journey: Dictionary = contract_meta.journey
	for definition in ContractCatalog.journey_goals():
		var id := str(definition.id)
		var progress := mini(int(definition.target), _journey_raw_progress(id))
		var earned: bool = id in journey.earned
		if earned: progress = int(definition.target)
		var row := definition.duplicate(true)
		row.progress = progress
		row.earned = earned
		row.claimed = id in journey.claimed
		row.pinned = id == str(journey.pinned_id)
		out.append(row)
	return out

func pin_journey_goal(id: String) -> bool:
	reconcile_journey()
	var definition := ContractCatalog.journey_goal(id)
	if definition.is_empty() or id in contract_meta.journey.claimed:
		return false
	contract_meta.journey.pinned_id = "" if str(contract_meta.journey.pinned_id) == id else id
	changed.emit()
	return true

func pinned_journey_goal() -> Dictionary:
	var id := str(contract_meta.journey.get("pinned_id", ""))
	for goal in journey_goals():
		if str(goal.id) == id:
			return goal
	return {}

func weekly_contract_rows(now: float = -1.0) -> Array[Dictionary]:
	sync_contract_week(now)
	var out: Array[Dictionary] = []
	var week := int(contract_meta.week_id)
	for definition in ContractCatalog.weekly_contracts(week):
		var count := 0
		for event in contract_meta.events:
			if str(event.kind) == str(definition.event) and (str(definition.id) != "featured_region" or int(event.region_id) == int(definition.region_id)):
				count += 1
		var row := definition.duplicate(true)
		row.week_id = week
		row.progress = mini(int(definition.target), count)
		row.ready = count >= int(definition.target)
		row.claimed = str(definition.id) in contract_meta.claimed
		out.append(row)
	return out

func _reward_batch(ids: Array[String], weekly: bool) -> Dictionary:
	var combined: Dictionary = {"coins":0, "wallet":{}, "materials":{}, "titles":[], "decorations":[]}
	for id in ids:
		var definition := ContractCatalog.weekly_contract(id, int(contract_meta.week_id)) if weekly else ContractCatalog.journey_goal(id)
		if definition.is_empty():
			return {}
		var reward: Dictionary = definition.get("reward", {})
		combined.coins = int(combined.coins) + int(reward.get("coins", 0))
		for key in reward.get("wallet", {}):
			combined.wallet[key] = int(combined.wallet.get(key, 0)) + int(reward.wallet[key])
		for key in reward.get("materials", {}):
			combined.materials[key] = int(combined.materials.get(key, 0)) + int(reward.materials[key])
		if not str(reward.get("title", "")).is_empty() and str(reward.title) not in combined.titles:
			combined.titles.append(str(reward.title))
		if not str(reward.get("decoration", "")).is_empty() and str(reward.decoration) not in combined.decorations:
			combined.decorations.append(str(reward.decoration))
	return combined

func _claimable_weekly_ids(ids: Array) -> Array[String]:
	var rows := weekly_contract_rows()
	var requested: Array[String] = []
	if ids.is_empty():
		for row in rows:
			if bool(row.ready) and not bool(row.claimed): requested.append(str(row.id))
		return requested
	for id in ids:
		if not id is String or id not in ContractCatalog.WEEKLY_IDS or id in requested:
			return []
		requested.append(id)
	for id in requested:
		var match_row: Dictionary = {}
		for row in rows:
			if str(row.id) == id: match_row = row; break
		if match_row.is_empty() or not bool(match_row.ready) or bool(match_row.claimed): return []
	requested.sort()
	return requested

func _claim_token(ids: Array[String], weekly: bool) -> String:
	var payload: Array = [ids, int(contract_meta.week_id), contract_meta.events, creature_wallet, coins, shared_stockpile, inventory, shared_storage_capacity(), capacity(), contract_meta.journey]
	if not weekly: payload.append(contract_meta.journey.claimed)
	return JSON.stringify(payload).sha256_text()

func quote_weekly_claim(ids: Array = []) -> Dictionary:
	sync_contract_week()
	var selected := _claimable_weekly_ids(ids)
	if selected.is_empty(): return {"ok":false, "reason":"No completed, unclaimed contracts are selected."}
	var reward := _reward_batch(selected, true)
	if reward.is_empty(): return {"ok":false, "reason":"Contract reward definitions are invalid."}
	var capacity_check := _can_grant_reward(reward)
	if not bool(capacity_check.ok): return capacity_check
	return {"ok":true, "ids":selected, "reward":reward, "token":_claim_token(selected, true), "week_id":int(contract_meta.week_id)}

func quote_journey_claim(id: String) -> Dictionary:
	reconcile_journey()
	if id not in contract_meta.journey.earned: return {"ok":false, "reason":"This Journey goal is not earned yet."}
	if id in contract_meta.journey.claimed: return {"ok":false, "reason":"This Journey reward was already claimed."}
	var reward := _reward_batch([id], false)
	var capacity_check := _can_grant_reward(reward)
	if not bool(capacity_check.ok): return capacity_check
	return {"ok":true, "id":id, "reward":reward, "token":_claim_token([id], false)}

func _can_grant_reward(reward: Dictionary) -> Dictionary:
	if reward.is_empty() or not MissionLodgeState.integer(reward.get("coins", 0), 0, FrontierState.MONEY_LIMIT): return {"ok":false, "reason":"Reward values are invalid."}
	if coins + int(reward.coins) > FrontierState.MONEY_LIMIT: return {"ok":false, "reason":"Expedition Coin wallet is full; nothing was claimed."}
	var wallet: Dictionary = reward.get("wallet", {})
	for key in wallet:
		if not MissionLodgeCatalog.WALLET_CAPS.has(key) or not MissionLodgeState.integer(wallet[key], 0, MissionLodgeCatalog.WALLET_CAPS.get(key, 0)) or wallet_count(str(key)) + int(wallet[key]) > int(MissionLodgeCatalog.WALLET_CAPS[key]):
			return {"ok":false, "reason":"%s wallet is full; nothing was claimed." % str(key).capitalize()}
	var material_total := 0
	for item in reward.get("materials", {}):
		var amount: Variant = reward.materials[item]
		if item not in FrontierState.GOODS or not MissionLodgeState.integer(amount, 0, MissionLodgeState.MAX_COUNT): return {"ok":false, "reason":"Material reward is invalid."}
		material_total += int(amount)
	if material_total > maxi(0, shared_storage_capacity() - shared_storage_used()) + maxi(0, capacity() - used()):
		return {"ok":false, "reason":"Make room in the shared stockpile or pack first; nothing was claimed."}
	for title in reward.get("titles", []):
		if title not in ContractCatalog.title_ids(): return {"ok":false, "reason":"Title reward is invalid."}
	for decor in reward.get("decorations", []):
		if decor not in ContractCatalog.decoration_ids(): return {"ok":false, "reason":"Decoration reward is invalid."}
	return {"ok":true, "reason":""}

func _grant_reward_batch(reward: Dictionary) -> void:
	coins += int(reward.get("coins", 0))
	for key in reward.get("wallet", {}):
		creature_wallet[key] = int(creature_wallet.get(key, 0)) + int(reward.wallet[key])
	var stock_room := maxi(0, shared_storage_capacity() - shared_storage_used())
	for item in reward.get("materials", {}):
		var amount := int(reward.materials[item])
		var to_stock := mini(stock_room, amount)
		if to_stock > 0:
			shared_stockpile[item] = int(shared_stockpile.get(item, 0)) + to_stock
			stock_room -= to_stock
		var to_pack := amount - to_stock
		if to_pack > 0: inventory[item] = count(item) + to_pack
	for title in reward.get("titles", []):
		if title not in contract_meta.journey.titles: contract_meta.journey.titles.append(title)
	for decor in reward.get("decorations", []):
		if decor not in contract_meta.journey.decorations: contract_meta.journey.decorations.append(decor)
	contract_meta.journey.titles.sort()
	contract_meta.journey.decorations.sort()

func claim_weekly(ids: Array, expected_token: String) -> Dictionary:
	var quote := quote_weekly_claim(ids)
	if not bool(quote.get("ok", false)): return quote
	if expected_token != str(quote.token): return {"ok":false, "reason":"Contract review changed. Reopen the Mosswatch Board."}
	var check := _can_grant_reward(quote.reward)
	if not bool(check.ok): return check
	_grant_reward_batch(quote.reward)
	for id in quote.ids:
		if id not in contract_meta.claimed: contract_meta.claimed.append(id)
	contract_meta.claimed.sort()
	changed.emit()
	return {"ok":true, "reason":"Weekly contract reward collected.", "reward":quote.reward, "ids":quote.ids}

func claim_journey(id: String, expected_token: String) -> Dictionary:
	var quote := quote_journey_claim(id)
	if not bool(quote.get("ok", false)): return quote
	if expected_token != str(quote.token): return {"ok":false, "reason":"Journey review changed. Reopen the Journal."}
	var check := _can_grant_reward(quote.reward)
	if not bool(check.ok): return check
	_grant_reward_batch(quote.reward)
	contract_meta.journey.claimed.append(id)
	contract_meta.journey.claimed.sort()
	if str(contract_meta.journey.pinned_id) == id: contract_meta.journey.pinned_id = ""
	changed.emit()
	return {"ok":true, "reason":"Journey reward collected.", "reward":quote.reward}

func snapshot() -> Dictionary:
	reconcile_journey()
	sync_contract_week()
	var data := super.snapshot()
	data.contract_meta = contract_meta.duplicate(true)
	return data

func restore(data: Dictionary) -> void:
	super.restore(data)
	contract_meta = normalize_contract_meta(data.get("contract_meta", {}))

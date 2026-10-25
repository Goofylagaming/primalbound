class_name M32State
extends M31State
## M32 stores persistent regional-event claims, active operation snapshots and route records.

const M32_META_KEYS := ["edition", "event_completions", "next_operation_id", "active_operation", "operation_history", "challenge_records"]
const MAX_ID := 100000000
const MAX_HISTORY := 200

var m32_meta: Dictionary = empty_m32_meta()

func _init() -> void:
	super()
	m32_meta = empty_m32_meta()

static func empty_m32_meta() -> Dictionary:
	return {"edition": 1, "event_completions": [], "next_operation_id": 1, "active_operation": {}, "operation_history": [], "challenge_records": {}}

static func normalize_map_ids(raw: Variant) -> Array:
	var result: Array = []
	if not raw is Array:
		return result
	for value in raw:
		# JSON numbers reload as floats in Godot. Keep integral map IDs so event
		# completion ledgers remain authoritative after a separate-process load.
		if MissionLodgeState.integer(value, 0, M32Catalog.MAX_MAP_ID) and int(value) not in result:
			result.append(int(value))
	result.sort()
	return result

static func _valid_reward(raw: Variant, allow_empty: bool = false) -> bool:
	if not raw is Dictionary or raw.size() != 2:
		return false
	if not MissionLodgeState.integer(raw.get("bones"), 0, MissionLodgeCatalog.WALLET_CAPS.bones):
		return false
	var cargo: Variant = raw.get("cargo")
	if not cargo is Dictionary or cargo.size() > FrontierState.GOODS.size():
		return false
	if not allow_empty and int(raw.bones) == 0 and cargo.is_empty():
		return false
	for item in cargo:
		if item not in FrontierState.GOODS or not MissionLodgeState.integer(cargo[item], 1, MissionLodgeState.MAX_COUNT):
			return false
	return true

static func _valid_operation(raw: Variant) -> bool:
	if not raw is Dictionary or raw.size() != 15:
		return false
	for key in ["id", "type", "pack_ids", "supply_id", "supplies", "nodes", "base_reward", "deep_reward", "challenge", "continued", "step", "started_at_ms"]:
		if not raw.has(key):
			return false
	if not raw.get("id") is String or not str(raw.id).begins_with("operation-"):
		return false
	var suffix := str(raw.id).trim_prefix("operation-")
	if not suffix.is_valid_int() or str(int(suffix)) != suffix or not MissionLodgeState.integer(int(suffix), 1, MAX_ID):
		return false
	if not MissionLodgeState.integer(raw.get("map_id"), 0, M32Catalog.MAX_MAP_ID) or str(raw.get("type")) not in M32Catalog.OPERATION_IDS:
		return false
	if not MissionLodgeState.integer(raw.get("seed"), 1, 2147483647):
		return false
	if not raw.get("pack_ids") is Array or raw.pack_ids.is_empty() or raw.pack_ids.size() > CompanionPartyState.MAX_PARTY:
		return false
	var unique: Array = []
	for id in raw.pack_ids:
		if not id is String or id.is_empty() or id in unique:
			return false
		unique.append(id)
	if not MissionLodgeState.integer(raw.get("pack_slot"), -1, CompanionPartyState.MAX_PRESETS - 1):
		return false
	if str(raw.get("supply_id")) not in M32Catalog.SUPPLY_IDS:
		return false
	if not raw.get("supplies") is Dictionary or raw.supplies.size() > FrontierState.GOODS.size():
		return false
	for item in raw.supplies:
		if item not in FrontierState.GOODS or not MissionLodgeState.integer(raw.supplies[item], 1, 100):
			return false
	if not raw.get("nodes") is Array or raw.nodes.size() != 5:
		return false
	for node in raw.nodes:
		if not node is Dictionary or node.size() != 4 or not node.get("id") is String or not node.get("kind") is String or node.kind not in ["survey", "encounter", "recover"] or not node.get("name") is String or not node.get("description") is String:
			return false
	if not MissionLodgeState.integer(raw.get("step"), 0, 5) or not raw.get("continued") is bool or not raw.get("challenge") is bool:
		return false
	if not MissionLodgeState.timestamp(raw.get("started_at_ms")):
		return false
	return _valid_reward(raw.get("base_reward"), true) and _valid_reward(raw.get("deep_reward"), true)

static func normalize_m32_meta(raw: Variant) -> Dictionary:
	var out := empty_m32_meta()
	if not raw is Dictionary or int(raw.get("edition", -1)) != 1:
		return out
	out.event_completions = normalize_map_ids(raw.get("event_completions", []))
	var history: Variant = raw.get("operation_history", [])
	if history is Array:
		for entry in history.slice(maxi(0, history.size() - MAX_HISTORY)):
			if not entry is Dictionary or entry.size() != 7:
				continue
			if not entry.get("id") is String or not str(entry.id).begins_with("operation-") or not MissionLodgeState.integer(entry.get("map_id"), 0, M32Catalog.MAX_MAP_ID):
				continue
			if str(entry.get("type")) not in M32Catalog.OPERATION_IDS or not MissionLodgeState.timestamp(entry.get("completed_at_ms")) or not entry.get("challenge") is bool or not MissionLodgeState.integer(entry.get("score"), 0, 5) or not _valid_reward(entry.get("reward"), true):
				continue
			out.operation_history.append(entry.duplicate(true))
	var next: Variant = raw.get("next_operation_id", 1)
	if MissionLodgeState.integer(next, 1, MAX_ID):
		out.next_operation_id = next
	var active: Variant = raw.get("active_operation", {})
	if active is Dictionary and not active.is_empty() and _valid_operation(active):
		out.active_operation = active.duplicate(true)
	var records: Variant = raw.get("challenge_records", {})
	if records is Dictionary:
		for id in records:
			var record: Variant = records[id]
			if id is String and id.length() <= 96 and record is Dictionary and record.size() == 2 and MissionLodgeState.integer(record.get("clears"), 1, MAX_ID) and MissionLodgeState.integer(record.get("best_score"), 0, 5):
				out.challenge_records[id] = record.duplicate(true)
	return out

static func valid_m32_meta(raw: Variant) -> bool:
	if not raw is Dictionary or raw.size() != M32_META_KEYS.size() or raw.get("edition") != 1:
		return false
	if not raw.get("event_completions") is Array or raw.event_completions.size() > M32Catalog.MAX_MAP_ID + 1:
		return false
	var seen: Array = []
	for id in raw.event_completions:
		if not MissionLodgeState.integer(id, 0, M32Catalog.MAX_MAP_ID) or id in seen:
			return false
		seen.append(id)
	if not MissionLodgeState.integer(raw.get("next_operation_id"), 1, MAX_ID):
		return false
	var active: Variant = raw.get("active_operation")
	if not active is Dictionary or (not active.is_empty() and not _valid_operation(active)):
		return false
	if not raw.get("operation_history") is Array or raw.operation_history.size() > MAX_HISTORY:
		return false
	var ids: Array = []
	var highest_operation_id := 0
	for entry in raw.operation_history:
		if not entry is Dictionary or entry.size() != 7 or not entry.get("id") is String or not str(entry.id).begins_with("operation-"):
			return false
		var suffix := str(entry.id).trim_prefix("operation-")
		if not suffix.is_valid_int() or str(int(suffix)) != suffix or not MissionLodgeState.integer(int(suffix), 1, MAX_ID) or entry.id in ids:
			return false
		highest_operation_id = maxi(highest_operation_id, int(suffix))
		if not MissionLodgeState.integer(entry.get("map_id"), 0, M32Catalog.MAX_MAP_ID) or str(entry.get("type")) not in M32Catalog.OPERATION_IDS:
			return false
		if not MissionLodgeState.timestamp(entry.get("completed_at_ms")) or not entry.get("challenge") is bool or not MissionLodgeState.integer(entry.get("score"), 0, 5) or not _valid_reward(entry.get("reward"), true):
			return false
		ids.append(entry.id)
	if not active.is_empty():
		var active_id := str(active.id).trim_prefix("operation-")
		var active_number := int(active_id)
		if active.id in ids or active_number + 1 != int(raw.next_operation_id):
			return false
		highest_operation_id = maxi(highest_operation_id, active_number)
	if int(raw.next_operation_id) <= highest_operation_id:
		return false
	if not raw.get("challenge_records") is Dictionary or raw.challenge_records.size() > 256:
		return false
	for route_id in raw.challenge_records:
		var record: Variant = raw.challenge_records[route_id]
		if not route_id is String or route_id.length() > 96 or not record is Dictionary or record.size() != 2 or not MissionLodgeState.integer(record.get("clears"), 1, MAX_ID) or not MissionLodgeState.integer(record.get("best_score"), 0, 5):
			return false
	return true

func party_quote(ids: Array, now: float = -1) -> Dictionary:
	var active: Dictionary = m32_meta.get("active_operation", {})
	if not active.is_empty() and ids != active.get("pack_ids", []):
		return {"ok": false, "reason": "Finish or retreat from the active operation before changing its saved pack."}
	return super.party_quote(ids, now)

func event_completed(map_id: int) -> bool:
	return map_id in m32_meta.event_completions

func pending_event_map_ids() -> Array:
	var result: Array = []
	for value in map_visits:
		var map_id := int(value)
		if not event_completed(map_id):
			result.append(map_id)
	result.sort()
	return result

func event_token(map_id: int) -> String:
	var definition := M32Catalog.event_for_map(map_id)
	if definition.is_empty():
		return ""
	var review := {
		"event": ["m32-event", map_id, definition.seed, event_completed(map_id), M32Catalog.event_reward(str(definition.id), int(definition.tier))],
		"visited": map_id in map_visits,
		"wallet": creature_wallet.duplicate(true),
		"inventory": inventory.duplicate(true),
		"shared_stockpile": shared_stockpile.duplicate(true),
		"shared_capacity": shared_storage_capacity(),
		"pack_capacity": capacity()
	}
	return JSON.stringify(review, "", true, true).sha256_text()

func _reward_capacity_reason(reward: Dictionary) -> String:
	if not _valid_reward(reward, true):
		return "The reviewed reward is invalid."
	if wallet_count("bones") + int(reward.get("bones", 0)) > int(MissionLodgeCatalog.WALLET_CAPS.bones):
		return "Bones wallet is full; no reward was claimed."
	var material_total := 0
	for item in reward.get("cargo", {}):
		material_total += int(reward.cargo[item])
	var room := maxi(0, shared_storage_capacity() - shared_storage_used()) + maxi(0, capacity() - used())
	return "Make room in the shared stockpile or pack first; nothing was claimed." if material_total > room else ""

func _grant_reward(reward: Dictionary) -> void:
	var storage_room := maxi(0, shared_storage_capacity() - shared_storage_used())
	for item in reward.get("cargo", {}):
		var amount := int(reward.cargo[item])
		var stored := mini(storage_room, amount)
		if stored > 0:
			shared_stockpile[item] = int(shared_stockpile.get(item, 0)) + stored
			storage_room -= stored
		if amount > stored:
			inventory[item] = count(item) + amount - stored
	creature_wallet.bones += int(reward.get("bones", 0))

func claim_regional_event(map_id: int, expected_token: String) -> Dictionary:
	var definition := M32Catalog.event_for_map(map_id)
	if definition.is_empty() or not map_visits.has(map_id):
		return {"ok": false, "reason": "Visit the map before resolving its regional event."}
	if event_completed(map_id):
		return {"ok": false, "reason": "This event has already been resolved."}
	if expected_token.is_empty() or expected_token != event_token(map_id):
		return {"ok": false, "reason": "Event review changed. Reopen the Journal or event marker."}
	var reward := M32Catalog.event_reward(str(definition.id), int(definition.tier))
	var capacity_reason := _reward_capacity_reason(reward)
	if not capacity_reason.is_empty():
		return {"ok": false, "reason": capacity_reason}
	_grant_reward(reward)
	m32_meta.event_completions.append(map_id)
	m32_meta.event_completions.sort()
	var species_id := str(definition.get("species_id", ""))
	for evidence in definition.get("research_events", []):
		if FieldGuideCatalog.valid_id(species_id):
			record_codex_event(species_id, str(evidence))
	changed.emit()
	return {"ok": true, "reason": "%s resolved. Rewards were added atomically." % str(definition.name), "reward": reward.duplicate(true)}

func operation_quote(map_id: int, operation_type: String, pack_slot: int, supply_id: String, challenge: bool, now: float = -1) -> Dictionary:
	if not m32_meta.active_operation.is_empty():
		return {"ok": false, "reason": "Finish or retreat from the active operation first."}
	if map_id < 0 or map_id > M32Catalog.MAX_MAP_ID or not map_visits.has(map_id):
		return {"ok": false, "reason": "Operations can target only maps you have already visited."}
	if operation_type not in M32Catalog.OPERATION_IDS:
		return {"ok": false, "reason": "Choose an operation type."}
	if pack_slot < -1 or pack_slot >= CompanionPartyState.MAX_PRESETS:
		return {"ok": false, "reason": "Choose a saved pack or your active party."}
	var pack_ids: Array = active_party.duplicate()
	if pack_slot >= 0:
		if pack_slot >= party_presets.size() or not party_presets[pack_slot] is Dictionary or not party_presets[pack_slot].has("members"):
			return {"ok": false, "reason": "That saved pack is empty."}
		pack_ids = (party_presets[pack_slot].members as Array).duplicate()
	var party_review := super.party_quote(pack_ids, now)
	if not bool(party_review.get("ok", false)):
		return party_review
	if supply_id not in M32Catalog.SUPPLY_IDS:
		return {"ok": false, "reason": "Choose a reviewed supply loadout."}
	if challenge:
		supply_id = "none"
	var supplies: Dictionary = M32Catalog.SUPPLY_COSTS[supply_id].duplicate(true)
	for item in supplies:
		if count(str(item)) < int(supplies[item]):
			return {"ok": false, "reason": "The %s requires %d %s in your pack." % [supply_id.replace("_", " "), int(supplies[item]), str(item)]}
	if m32_meta.next_operation_id >= MAX_ID:
		return {"ok": false, "reason": "Operation record limit reached."}
	var seed := M32Catalog.operation_seed(int(m32_meta.next_operation_id), map_id, operation_type, challenge)
	var tier := 1 + int(map_id / ExpeditionCatalog.REGIONS)
	var base_reward := M32Catalog.operation_reward(operation_type, tier)
	var deep := M32Catalog.deep_reward(base_reward)
	if challenge:
		base_reward = {"bones": 0, "cargo": {}}
		deep = {"bones": 0, "cargo": {}}
	var terms := {"map_id": map_id, "type": operation_type, "pack_slot": pack_slot, "pack_ids": pack_ids, "party_token": party_review.token, "supply_id": supply_id, "supplies": supplies, "challenge": challenge, "seed": seed, "nodes": M32Catalog.operation_nodes(seed, operation_type), "base_reward": base_reward, "deep_reward": deep, "next_id": m32_meta.next_operation_id, "map_visits": map_visits, "frontier": frontier, "wallet": creature_wallet, "inventory": inventory, "shared_stockpile": shared_stockpile}
	terms["token"] = JSON.stringify(terms).sha256_text()
	return {"ok": true, "reason": "", "token": terms.token, "terms": terms, "party_ids": pack_ids, "base_reward": base_reward, "deep_reward": deep, "supplies": supplies, "nodes": terms.nodes, "seed": seed}

func start_operation(quote: Dictionary, expected_token: String, now: float = -1) -> Dictionary:
	if not bool(quote.get("ok", false)) or expected_token.is_empty() or expected_token != str(quote.get("token", "")):
		return {"ok": false, "reason": "Operation review changed. Check the pack, supplies and rewards again."}
	var terms: Dictionary = quote.get("terms", {})
	if terms.is_empty():
		return {"ok": false, "reason": "Operation review is incomplete."}
	var party_review := super.party_quote(terms.pack_ids, now)
	if not bool(party_review.get("ok", false)) or party_review.token != str(terms.party_token):
		return {"ok": false, "reason": "Saved pack changed. Review the operation again."}
	var fresh := operation_quote(int(terms.map_id), str(terms.type), int(terms.pack_slot), str(terms.supply_id), bool(terms.challenge), now)
	if not bool(fresh.get("ok", false)) or fresh.token != expected_token:
		return {"ok": false, "reason": "Operation terms changed. Review the destination and supplies again."}
	if not apply_party(terms.pack_ids, party_review.token, now):
		return {"ok": false, "reason": str(last_result)}
	for item in terms.supplies:
		inventory[item] = count(str(item)) - int(terms.supplies[item])
		if count(str(item)) == 0:
			inventory.erase(item)
	var operation := {
		"id": "operation-%d" % int(m32_meta.next_operation_id),
		"map_id": int(terms.map_id), "type": str(terms.type), "seed": int(terms.seed),
		"pack_slot": int(terms.pack_slot), "pack_ids": (terms.pack_ids as Array).duplicate(),
		"supply_id": str(terms.supply_id), "supplies": (terms.supplies as Dictionary).duplicate(true),
		"nodes": (terms.nodes as Array).duplicate(true), "step": 0, "continued": false,
		"challenge": bool(terms.challenge), "started_at_ms": effective_now(now),
		"base_reward": (terms.base_reward as Dictionary).duplicate(true), "deep_reward": (terms.deep_reward as Dictionary).duplicate(true)
	}
	m32_meta.next_operation_id += 1
	m32_meta.active_operation = operation
	changed.emit()
	return {"ok": true, "reason": "Operation %s dispatched. Travel to %s to begin." % [operation.id, ExpeditionCatalog.map_title(1 + int(operation.map_id / ExpeditionCatalog.REGIONS), int(operation.map_id % ExpeditionCatalog.REGIONS))], "operation": operation.duplicate(true)}

func operation_step_token() -> String:
	var operation: Dictionary = m32_meta.active_operation
	if operation.is_empty():
		return ""
	return JSON.stringify([operation.id, operation.map_id, operation.step, operation.continued, operation.nodes]).sha256_text()

func advance_operation_step(expected_id: String, expected_step: int) -> Dictionary:
	var operation: Dictionary = m32_meta.active_operation
	if operation.is_empty() or str(operation.id) != expected_id or int(operation.step) != expected_step:
		return {"ok": false, "reason": "Operation marker changed. Reopen the Field Journal."}
	var limit := 5 if bool(operation.continued) else 3
	if int(operation.step) >= limit:
		return {"ok": false, "reason": "Choose whether to extract or continue deeper."}
	if str(operation.nodes[int(operation.step)].kind) == "encounter":
		return {"ok": false, "reason": "Defeat the marked threat before advancing this objective."}
	operation.step = int(operation.step) + 1
	changed.emit()
	return {"ok": true, "reason": "Operation objective complete.", "step": int(operation.step)}

func complete_operation_encounter(expected_id: String, expected_step: int) -> Dictionary:
	var operation: Dictionary = m32_meta.active_operation
	if operation.is_empty() or str(operation.id) != expected_id or int(operation.step) != expected_step:
		return {"ok": false, "reason": "Operation encounter no longer matches the saved objective."}
	var limit := 5 if bool(operation.continued) else 3
	if expected_step >= limit or str(operation.nodes[expected_step].kind) != "encounter":
		return {"ok": false, "reason": "This objective is not awaiting an encounter."}
	operation.step = expected_step + 1
	changed.emit()
	return {"ok": true, "reason": "Operation encounter complete.", "step": int(operation.step)}

func continue_operation(expected_id: String, expected_step: int) -> Dictionary:
	var operation: Dictionary = m32_meta.active_operation
	if operation.is_empty() or str(operation.id) != expected_id or int(operation.step) != 3 or expected_step != 3 or bool(operation.continued):
		return {"ok": false, "reason": "The operation is not ready to continue."}
	operation.continued = true
	changed.emit()
	return {"ok": true, "reason": "Deep route accepted. Two extra objectives remain; the reviewed deep reward is shown in the Journal."}

func abandon_operation(expected_id: String) -> Dictionary:
	var operation: Dictionary = m32_meta.active_operation
	if operation.is_empty() or str(operation.id) != expected_id:
		return {"ok": false, "reason": "The operation is no longer active."}
	m32_meta.active_operation = {}
	changed.emit()
	return {"ok": true, "reason": "Operation ended. Loaded supplies are not refunded and no rewards were granted."}

func extract_operation(expected_id: String, expected_step: int) -> Dictionary:
	var operation: Dictionary = m32_meta.active_operation
	if operation.is_empty() or str(operation.id) != expected_id or int(operation.step) != expected_step:
		return {"ok": false, "reason": "Operation review changed. Reopen the marker."}
	if (bool(operation.challenge) and int(operation.step) < 5) or (not bool(operation.challenge) and bool(operation.continued) and int(operation.step) < 5) or (not bool(operation.challenge) and not bool(operation.continued) and int(operation.step) < 3):
		return {"ok": false, "reason": "Complete the reviewed route or choose to continue deeper before extracting."}
	var reward: Dictionary = operation.deep_reward if bool(operation.continued) else operation.base_reward
	if bool(operation.challenge):
		reward = {"bones": 0, "cargo": {}}
	var capacity_reason := _reward_capacity_reason(reward)
	if not capacity_reason.is_empty():
		return {"ok": false, "reason": capacity_reason}
	var score := int(operation.step)
	_grant_reward(reward)
	var completed_at := effective_now()
	var record := {"id": str(operation.id), "map_id": int(operation.map_id), "type": str(operation.type), "challenge": bool(operation.challenge), "completed_at_ms": completed_at, "score": score, "reward": reward.duplicate(true)}
	m32_meta.operation_history.append(record)
	if m32_meta.operation_history.size() > MAX_HISTORY:
		m32_meta.operation_history.pop_front()
	if bool(operation.challenge):
		var route_id := M32Catalog.challenge_route_id(int(operation.map_id), str(operation.type))
		var previous: Dictionary = m32_meta.challenge_records.get(route_id, {"clears": 0, "best_score": 0})
		m32_meta.challenge_records[route_id] = {"clears": mini(MAX_ID, int(previous.clears) + 1), "best_score": maxi(int(previous.best_score), score)}
	m32_meta.active_operation = {}
	changed.emit()
	return {"ok": true, "reason": "Challenge record saved." if bool(operation.challenge) else "Operation extracted. Reviewed rewards were delivered atomically.", "reward": reward.duplicate(true), "record": record.duplicate(true)}

func readiness_index(now: float = -1) -> Dictionary:
	var time := effective_now(now)
	var missions_ready := 0
	for job in mission_lodge.get("jobs", []):
		if time >= float(job.get("ready_at", 0)):
			missions_ready += 1
	var eggs_ready := 0
	for egg in nursery.get("eggs", []):
		if egg is Dictionary and time >= float(egg.get("ready_at", 0)):
			eggs_ready += 1
	var crafts_ready := 0
	for record in workshop_meta.values():
		if not record is Dictionary:
			continue
		crafts_ready += (record.get("completed", []) as Array).size()
	var contract_ready := 0
	if int(contract_meta.get("week_id", 0)) > 0:
		for definition in ContractCatalog.weekly_contracts(int(contract_meta.week_id)):
			var count := 0
			for event in contract_meta.events:
				if str(event.get("kind", "")) == str(definition.event) and (str(definition.id) != "featured_region" or int(event.get("region_id", -1)) == int(definition.region_id)):
					count += 1
			if count >= int(definition.target) and str(definition.id) not in contract_meta.claimed:
				contract_ready += 1
	var journey_ready := 0
	for definition in ContractCatalog.journey_goals():
		var id := str(definition.id)
		if _journey_raw_progress(id) >= int(definition.target) and id not in contract_meta.journey.claimed:
			journey_ready += 1
	return {"events": pending_event_map_ids().size(), "missions": missions_ready, "eggs": eggs_ready, "crafts": crafts_ready, "contracts": contract_ready, "journey": journey_ready}

func snapshot() -> Dictionary:
	var data := super.snapshot()
	data.m32_meta = normalize_m32_meta(m32_meta)
	return data

func restore(data: Dictionary) -> void:
	super.restore(data)
	m32_meta = normalize_m32_meta(data.get("m32_meta", empty_m32_meta()))

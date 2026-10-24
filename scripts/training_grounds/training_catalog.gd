class_name TrainingCatalog
extends RefCounted
## M27 exposes only combat encounters already reached in the saved campaign.

static func available_targets(state: GrowthState, current_tier: int) -> Array[Dictionary]:
	var targets: Array[Dictionary] = []
	if state == null:
		return targets
	var last_reached := mini(ExpeditionCatalog.TOTAL_STAGES, maxi(0, state.frontier))
	var encountered_names: Dictionary = {}
	for stage in range(1, last_reached + 1):
		var encounter := ExpeditionCatalog.encounter(stage)
		if encounter.is_empty():
			continue
		var kind := "guardian" if bool(encounter.get("boss", false)) else "enemy"
		var name := str(encounter.get("name", ""))
		var key := "%s:%s" % [kind, name]
		var existing: Dictionary = encountered_names.get(key, {})
		# Keep the most recent reached version of each known encounter for useful scaling.
		if existing.is_empty() or stage > int(existing.stage):
			encountered_names[key] = {"id": "stage:%d" % stage, "kind": kind, "name": name, "stage": stage, "encounter": encounter.duplicate(true)}
	for entry in encountered_names.values():
		targets.append(entry)

	var earned_tier := (state as CompanionPartyState).earned_tier()
	for tier in range(1, mini(ExpeditionCatalog.TIERS, earned_tier) + 1):
		var stage := tier * ExpeditionCatalog.STAGES_PER_TIER
		if stage > last_reached:
			continue
		var encounter := ExpeditionCatalog.encounter(stage)
		if not encounter.is_empty():
			targets.append({"id": "final:%d" % tier, "kind": "final_guardian", "name": str(encounter.name), "stage": stage, "tier": tier, "encounter": encounter.duplicate(true)})

	var research: Dictionary = state.get("mutant_research")
	for profile in MutantCatalog.all_profiles():
		var id := str(profile.id)
		var entry: Dictionary = research.get(id, {})
		if not bool(entry.get("seen", false)) and not bool(entry.get("fought", false)):
			continue
		var profile_tier := maxi(2, int(current_tier))
		var boss_ref := ExpeditionCatalog.encounter(profile_tier * ExpeditionCatalog.STAGES_PER_TIER)
		if boss_ref.is_empty():
			continue
		targets.append({"id": "mutant:%s" % id, "kind": "mutant", "name": str(profile.name), "mutant_id": id, "tier": profile_tier, "encounter": boss_ref.duplicate(true)})

	targets.sort_custom(func(a: Dictionary, b: Dictionary) -> bool:
		var a_order := _kind_order(str(a.kind))
		var b_order := _kind_order(str(b.kind))
		if a_order != b_order:
			return a_order < b_order
		return str(a.name).naturalcasecmp_to(str(b.name)) < 0
	)
	return targets

static func _kind_order(kind: String) -> int:
	match kind:
		"enemy": return 0
		"guardian": return 1
		"final_guardian": return 2
		"mutant": return 3
	return 4

static func kind_label(kind: String) -> String:
	match kind:
		"enemy": return "Encountered Enemy"
		"guardian": return "Reached Guardian"
		"final_guardian": return "Reached Final Guardian"
		"mutant": return "Discovered Mutant"
	return "Unknown Target"

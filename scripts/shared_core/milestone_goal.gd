extends RefCounted
## SC05 session-only presentation state. Never writes campaign data or awards XP.
const Growth = preload("res://scripts/growth/growth_catalog.gd")
const Plan = preload("res://scripts/shared_core/growth_plan.gd")
var creature_id: String = ""
var species_id: String = ""
var scope: String = ""
var target: Dictionary = {}
var starting_growth: int = 0
var starting_xp: int = 0
var starting_remaining: int = 0

func clear() -> void:
	creature_id = ""
	species_id = ""
	scope = ""
	target.clear()
	starting_growth = 0
	starting_xp = 0
	starting_remaining = 0

func pin(record: Dictionary, earned_xp: int, profile_scope: String) -> Dictionary:
	var plan: Dictionary = Plan.describe(record, earned_xp)
	if profile_scope.is_empty() or str(record.get("id", "")).is_empty() or str(record.get("species_id", "")).is_empty() or not bool(plan.get("ok", false)) or bool(plan.get("complete", true)):
		return {"ok": false, "reason": "Choose an owned companion with a remaining milestone."}
	creature_id = str(record.id)
	species_id = str(record.species_id)
	scope = profile_scope
	target = plan.next.duplicate(true)
	starting_growth = int(plan.growth)
	starting_xp = earned_xp
	starting_remaining = int(plan.xp_remaining)
	return {"ok": true, "reason": "Milestone pinned for this World session. No progress or resources changed."}

func view(record: Dictionary, earned_xp: int, profile_scope: String, active_party: bool, practice: bool = false) -> Dictionary:
	if creature_id.is_empty():
		return {"visible": false}
	if profile_scope != scope or str(record.get("id", "")) != creature_id or str(record.get("species_id", "")) != species_id:
		clear()
		return {"visible": false}
	# Practice temporarily changes runtime records; never count its XP or clear
	# a legitimate session goal just because a sandbox uses a different growth.
	if practice:
		return {"visible": false, "practice": true}
	var plan: Dictionary = Plan.describe(record, earned_xp)
	if not bool(plan.get("ok", false)):
		clear()
		return {"visible": false}
	var growth: int = int(plan.growth)
	if growth < starting_growth or (growth == starting_growth and earned_xp < starting_xp):
		clear()
		return {"visible": false}
	var completed: bool = growth >= int(target.growth)
	var remaining: int = 0
	if not completed:
		for step in range(growth, int(target.growth)):
			remaining += Growth.next_growth_xp(step)
		remaining = maxi(0, remaining - earned_xp)
	var percentage: float = 100.0 if completed else clampf(100.0 * float(starting_remaining - remaining) / float(maxi(1, starting_remaining)), 0.0, 100.0)
	return {"visible": true, "id": creature_id, "name": str(record.get("display_name", creature_id)),
		"growth": growth, "target_growth": int(target.growth), "target_name": str(target.name),
		"remaining_xp": remaining, "progress_percent": percentage, "complete": completed,
		"active_party": active_party, "attack_gain_pct": int(target.attack), "health_gain_pct": int(target.health)}

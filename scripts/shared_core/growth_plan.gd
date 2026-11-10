extends RefCounted
## SC03: projections from existing World earning rules. Reading a plan awards nothing.
const Growth = preload("res://scripts/growth/growth_catalog.gd")
# Only events with live World award hooks. The Training Grounds sandbox grants no retained XP.
const LIVE_EVENTS: Array[String] = ["combat", "guardian", "mutant", "lodge"]

static func describe(record: Dictionary, earned_xp: int) -> Dictionary:
	var raw: Variant = record.get("growth", null)
	if not (raw is int or raw is float) or float(raw) != floorf(float(raw)) or float(raw) < 1.0 or float(raw) > 100.0 or earned_xp < 0:
		return {"ok": false, "reason": "This companion has invalid growth data; no training order can be offered."}
	var growth: int = int(raw)
	var next: Dictionary = Growth.next_milestone(growth)
	var current_bonus: Dictionary = Growth.milestone_bonuses(growth)
	var plan: Dictionary = {"ok": true, "growth": growth, "earned_xp": earned_xp, "complete": next.is_empty(), "next": next, "current_bonus": current_bonus, "prime_awakened": bool(record.get("prime", false)), "prime_eligible": growth >= 75, "prime_cost": Growth.PRIME_ESSENCE_COST, "event_counts": {}, "event_rates": {}, "xp_remaining": 0, "steps": 0, "attack_gain_pct": 0, "health_gain_pct": 0}
	if next.is_empty():
		return plan
	var target: int = int(next.growth)
	var total: int = 0
	for step in range(growth, target):
		total += Growth.next_growth_xp(step)
	var remaining: int = maxi(0, total - earned_xp)
	var target_bonus: Dictionary = Growth.milestone_bonuses(target)
	plan.steps = target - growth
	plan.target_growth = target
	plan.xp_remaining = remaining
	plan.step_xp_required = Growth.next_growth_xp(growth)
	plan.attack_gain_pct = int(target_bonus.attack_pct) - int(current_bonus.attack_pct)
	plan.health_gain_pct = int(target_bonus.health_pct) - int(current_bonus.health_pct)
	for kind in LIVE_EVENTS:
		var rate: int = Growth.xp_for_event(kind)
		if rate <= 0:
			return {"ok": false, "reason": "A World training event changed; review the planner before using it."}
		plan.event_rates[kind] = rate
		plan.event_counts[kind] = ceili(float(remaining) / float(rate))
	return plan

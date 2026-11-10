extends RefCounted
## SC06 data-only order policy. No targets are acquired and no rewards are awarded here.
const ORDERS: Array[String] = ["assist", "guard", "follow"]
const GUARD_RADIUS: float = 6.0

static func valid(order: String) -> bool:
	return order in ORDERS

static func label(order: String) -> String:
	match order:
		"assist": return "Assist"
		"guard": return "Guard"
		"follow": return "Follow only"
	return "Unknown order"

static func description(order: String) -> String:
	match order:
		"assist": return "Use existing Assist behaviour against your selected target."
		"guard": return "Engage your selected, already-engaged enemy only within 6 metres of you. No independent target acquisition."
		"follow": return "Follow without starting attacks or companion skills. Already deployed ground effects finish normally."
	return "Unknown order; no action allowed."

static func allows(order: String, global_mode: String, engaged: bool, player_distance: float) -> bool:
	if not valid(order) or global_mode != "assist":
		return false
	if order == "follow":
		return false
	if order == "assist":
		return true
	return engaged and is_finite(player_distance) and player_distance >= 0.0 and player_distance <= GUARD_RADIUS

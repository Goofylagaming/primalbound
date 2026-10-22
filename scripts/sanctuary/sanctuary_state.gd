class_name SanctuaryState
extends FrontierState
## M5 adds a persistent companion roster while preserving every M4 frontier rule.

var unlocked_companions: Array[String] = ["ember"]
var active_companion := "ember"
var companion_xp: Dictionary = {"ember": 0}

func _init() -> void:
	super()
	unlocked_companions = ["ember"]
	active_companion = "ember"
	companion_xp = {"ember": 0}

func companion_level(id: String = active_companion) -> int:
	return CompanionCatalog.level_from_xp(int(companion_xp.get(id, 0)))

func companion_damage(id: String = active_companion) -> float:
	return CompanionCatalog.attack_damage(id, int(companion_xp.get(id, 0)))

func active_profile() -> Dictionary:
	var data := CompanionCatalog.profile(active_companion)
	if data.is_empty():
		data = CompanionCatalog.profile("ember")
	data["id"] = active_companion
	data["level"] = companion_level(active_companion)
	data["xp"] = int(companion_xp.get(active_companion, 0))
	data["damage"] = companion_damage(active_companion)
	return data

func unlock_ready(id: String) -> bool:
	match id:
		"ember":
			return true
		"cinder":
			return frontier > 10
		"tide":
			return landmarks.size() >= 3 and dungeon_claims.size() >= 1
	return false

func requirement_progress(id: String) -> String:
	match id:
		"ember":
			return "Always available."
		"cinder":
			return "Campaign guardian: stage %d/10 cleared." % mini(10, frontier - 1)
		"tide":
			return "Landmarks %d/3  /  Dungeon seals %d/1." % [mini(3, landmarks.size()), mini(1, dungeon_claims.size())]
	return "Unknown companion."

func claim_companion(id: String) -> String:
	if not CompanionCatalog.valid_id(id):
		return "Unknown companion."
	if unlocked_companions.has(id):
		return "%s already lives at the Sanctuary." % CompanionCatalog.profile(id).name
	if not unlock_ready(id):
		return "%s is not ready to join. %s" % [CompanionCatalog.profile(id).name, requirement_progress(id)]
	unlocked_companions.append(id)
	companion_xp[id] = 0
	active_companion = id
	changed.emit()
	return "%s joined the Sanctuary and is now your active companion." % CompanionCatalog.profile(id).name

func select_companion(id: String) -> String:
	if not CompanionCatalog.valid_id(id) or not unlocked_companions.has(id):
		return "Recruit that companion at the Sanctuary first."
	if active_companion == id:
		return "%s is already travelling with you." % CompanionCatalog.profile(id).name
	active_companion = id
	changed.emit()
	return "%s is now your active companion." % CompanionCatalog.profile(id).name

func award_active_companion_xp(amount: int) -> void:
	if amount <= 0 or not unlocked_companions.has(active_companion):
		return
	companion_xp[active_companion] = mini(
		CompanionCatalog.MAX_XP,
		int(companion_xp.get(active_companion, 0)) + amount
	)
	changed.emit()

func complete_stage(stage: int) -> bool:
	var first := stage == frontier
	var info := CampaignCatalog.encounter(stage)
	var completed := super.complete_stage(stage)
	if completed and first:
		award_active_companion_xp(20 if bool(info.get("boss", false)) else 8)
	return completed

func discover(index: int) -> bool:
	var fresh := not landmarks.has(index)
	var discovered := super.discover(index)
	if discovered and fresh:
		award_active_companion_xp(15)
	return discovered

func clear_dungeon(index: int) -> bool:
	var fresh := not dungeon_claims.has(index)
	var first := super.clear_dungeon(index)
	if first and fresh:
		award_active_companion_xp(50)
	return first

func next_sanctuary_hint() -> String:
	for id in CompanionCatalog.ORDER:
		if not unlocked_companions.has(id) and unlock_ready(id):
			return "%s is ready to recruit at the Mosswatch Sanctuary." % CompanionCatalog.profile(id).name
	return ""

func objective() -> String:
	var text := super.objective()
	var hint := next_sanctuary_hint()
	if not hint.is_empty():
		text += "\n\nSANCTUARY UPDATE\n" + hint
	return text

func snapshot() -> Dictionary:
	var data := super.snapshot()
	data["unlocked_companions"] = unlocked_companions.duplicate()
	data["active_companion"] = active_companion
	data["companion_xp"] = companion_xp.duplicate(true)
	return data

func restore(data: Dictionary) -> void:
	super.restore(data)
	unlocked_companions.clear()
	for id in data.get("unlocked_companions", ["ember"]):
		unlocked_companions.append(str(id))
	if not unlocked_companions.has("ember"):
		unlocked_companions.push_front("ember")
	active_companion = str(data.get("active_companion", "ember"))
	if not unlocked_companions.has(active_companion):
		active_companion = "ember"
	companion_xp = {}
	var values: Dictionary = data.get("companion_xp", {"ember": 0})
	for id in unlocked_companions:
		companion_xp[id] = int(values.get(id, 0))
	changed.emit()

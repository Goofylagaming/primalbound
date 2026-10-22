class_name AdventureState
extends RefCounted

signal changed
const ITEMS := ["Mosswood Fibre", "Mosswood", "Flint", "Field Dressing", "Amber Seal"]
const SKILLS := ["Foraging", "Woodcraft", "Quarrying", "Crafting", "Combat"]
const CAPACITY := 40
const RECIPES := {
	"spear": {"Mosswood Fibre": 3, "Mosswood": 2, "Flint": 2},
	"dressing": {"Mosswood Fibre": 2, "Mosswood": 1}
}
var inventory: Dictionary = {}
var xp: Dictionary = {}
var spear := false
var quest := 0
var defeated: Array[String] = []
var bond_xp := 0

func count(item: String) -> int:
	return int(inventory.get(item, 0))

func used() -> int:
	var total := 0
	for amount in inventory.values():
		total += int(amount)
	return total

func add(item: String, amount: int) -> bool:
	if not ITEMS.has(item) or amount <= 0 or used() + amount > CAPACITY:
		return false
	inventory[item] = count(item) + amount
	changed.emit()
	return true

func consume(item: String, amount: int) -> bool:
	if amount <= 0 or count(item) < amount:
		return false
	inventory[item] = count(item) - amount
	changed.emit()
	return true

func award_xp(skill: String, amount: int) -> void:
	if SKILLS.has(skill) and amount > 0:
		xp[skill] = mini(100000, int(xp.get(skill, 0)) + amount)
		changed.emit()

func level(skill: String) -> int:
	return mini(20, 1 + int(xp.get(skill, 0)) / 50)

func bond_level() -> int:
	return mini(5, 1 + bond_xp / 40)

func craft(recipe: String) -> String:
	if not RECIPES.has(recipe):
		return "Unknown recipe."
	if recipe == "spear" and spear:
		return "Your Flint Spear is already equipped."
	var cost: Dictionary = RECIPES[recipe]
	for item in cost:
		if count(item) < int(cost[item]):
			return "Need %d %s." % [int(cost[item]), item]
	# Validate every ingredient before mutating any inventory entry.
	for item in cost:
		inventory[item] = count(item) - int(cost[item])
	if recipe == "spear":
		spear = true
		if quest == 1:
			quest = 2
	else:
		inventory["Field Dressing"] = count("Field Dressing") + 1
	award_xp("Crafting", 20)
	changed.emit()
	return "Flint Spear crafted and equipped." if recipe == "spear" else "Field Dressing crafted. Press H to heal."

func record_defeat(enemy_id: String, boss: bool) -> bool:
	if not ["stalker_a", "stalker_b", "alpha"].has(enemy_id) or defeated.has(enemy_id):
		return false
	defeated.append(enemy_id)
	bond_xp += 30 if boss else 16
	award_xp("Combat", 40 if boss else 20)
	if boss and quest == 3:
		quest = 4
	changed.emit()
	return true

func stalkers_defeated() -> int:
	return int(defeated.has("stalker_a")) + int(defeated.has("stalker_b"))

func talk() -> String:
	match quest:
		0:
			quest = 2 if spear else 1
			changed.emit()
			return "Keeper Mara: Welcome to Mosswatch. Gather 3 fibre, 2 wood and 2 flint. Use the workbench to make a spear. Ember will watch your back."
		1:
			return "Keeper Mara: The fern, fallen logs and flint deposits are along the amber trail. Craft a Flint Spear at our workbench."
		2:
			if stalkers_defeated() < 2:
				return "Keeper Mara: Clear the two Scrub Stalkers beyond the trail. Ember assists your attacks. Return when both are defeated."
			quest = 3
			changed.emit()
			return "Keeper Mara: The trail is clear. Challenge the Ridgeback Alpha at the far amber stones. When its ring turns orange, move away!"
		3:
			return "Keeper Mara: The Alpha waits at the far end of the trail. Bring dressings, and leave its orange stomp circle before it strikes."
		4:
			if used() >= CAPACITY:
				return "Keeper Mara: Make room for your Amber Seal by crafting or using a dressing, then speak to me again."
			quest = 5
			inventory["Amber Seal"] = count("Amber Seal") + 1
			bond_xp += 50
			changed.emit()
			return "Keeper Mara: Mosswatch is safe. This Amber Seal marks your first expedition. Your bond with Ember has grown. Prototype adventure complete!"
	return "Keeper Mara: You and Ember have earned your place here. Explore, practise gathering or begin a fresh expedition from the menu."

func objective() -> String:
	match quest:
		0: return "FIRST FOOTSTEPS\nSpeak to Keeper Mara in the outpost."
		1: return "PREPARE FOR THE WILDS\nGather fibre %d/3, wood %d/2, flint %d/2.\nCraft a Flint Spear at the workbench." % [mini(3,count("Mosswood Fibre")), mini(2,count("Mosswood")), mini(2,count("Flint"))]
		2: return "CLEAR THE AMBER TRAIL\nDefeat Scrub Stalkers: %d/2.\nThen return to Keeper Mara." % stalkers_defeated()
		3: return "RIDGEBACK'S CHALLENGE\nDefeat the Ridgeback Alpha.\nDodge the orange stomp circle."
		4: return "RETURN TO MOSSWATCH\nSpeak to Keeper Mara for your reward."
	return "EXPEDITION COMPLETE\nAmber Seal earned.\nYour bond with Ember endures."

func snapshot() -> Dictionary:
	return {"inventory": inventory.duplicate(true), "xp": xp.duplicate(true), "spear": spear, "quest": quest, "defeated": defeated.duplicate(), "bond_xp": bond_xp}

func restore(data: Dictionary) -> void:
	inventory = data["inventory"].duplicate(true)
	xp = data["xp"].duplicate(true)
	spear = data["spear"]
	quest = int(data["quest"])
	defeated.assign(data["defeated"])
	bond_xp = int(data["bond_xp"])
	changed.emit()

func capacity() -> int:
	return CAPACITY

func attack_damage() -> float:
	return 13.0 if spear else 4.0

func incoming_damage(amount: float) -> float:
	return amount

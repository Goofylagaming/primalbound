class_name MedievalWorld
extends "res://scripts/frontier_siege/frontier_siege_world.gd"

func _create_actors() -> void:
	player = MedievalPlayer.new()
	player.state = state
	player.adventure = self
	player.position = CampaignCatalog.TOWN_SPAWN
	add_child(player)

	companion = MedievalHorse.new()
	companion.position = CampaignCatalog.TOWN_SPAWN + Vector3(2, 0.1, 1)
	add_child(companion)
	companion.setup(player)

func _make_enemy() -> FrontierEnemy:
	return MedievalEnemy.new()

func _make_raid_enemy(_index: int) -> FrontierRaidEnemy:
	return MedievalRaider.new()

func _build_town() -> void:
	super._build_town()
	MedievalArt.dress(self)

func _ready() -> void:
	await super._ready()
	name = "HollowValleyMedievalWorld"
	_medievalise_hud()
	if is_instance_valid(player):
		player.emit_status("Your manor is ready. Build the settlement, equip your retinue, ride out and defend the valley.")

func _medievalise_hud() -> void:
	if not is_instance_valid(hud) or not is_instance_valid(hud.root_control):
		return
	for label in hud.root_control.find_children("*", "Label", true, false):
		var value := str(label.text)
		value = value.replace("PRIMALBOUND", "HOLLOW VALLEY MEDIEVAL")
		value = value.replace("Primalbound", "Hollow Valley Medieval")
		value = value.replace("Mosswatch", "Hollow Vale")
		value = value.replace("companion", "horse")
		value = value.replace("Companion", "Horse")
		label.text = value
	for button in hud.root_control.find_children("*", "Button", true, false):
		var value := str(button.text)
		value = value.replace("VILLAGE", "TOWN")
		value = value.replace("Village", "Town")
		value = value.replace("Companion", "Horse")
		button.text = value
	if hud.has_method("set_status"):
		hud.call("set_status", "Hollow Vale: build your town, recruit residents, equip your lord and prepare for raids.")

func raid_start(manual: bool = false) -> bool:
	var started := super.raid_start(manual)
	if started and is_instance_valid(player):
		player.emit_status("RAID! An enemy lord's warband is attacking your settlement. Defend the manor.")
	return started

func direction_hint() -> String:
	return super.direction_hint() + "\nMedieval fork v0.1 / settlement, riding, equipment and raid systems inherited from World M36.7."

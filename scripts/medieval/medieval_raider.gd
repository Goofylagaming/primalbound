class_name MedievalRaider
extends FrontierRaidEnemy

func _visual_role() -> String:
	return "human"

func _ready() -> void:
	super._ready()
	display_name = "Raider Captain" if boss else "Raider"
	if is_instance_valid(label):
		label.modulate = Color("ef9a89")

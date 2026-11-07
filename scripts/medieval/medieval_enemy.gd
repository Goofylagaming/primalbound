class_name MedievalEnemy
extends FrontierEnemy

func _visual_role() -> String:
	return "human"

func _ready() -> void:
	super._ready()
	display_name = "Enemy Knight" if boss else "Bandit"
	if is_instance_valid(label):
		label.modulate = Color("efb0a2")

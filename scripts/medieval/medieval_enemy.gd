class_name MedievalEnemy
extends FrontierEnemy

func _visual_role() -> String:
	return "human"

func _replace_visual() -> void:
	if is_instance_valid(visual):
		visual.free()
	var replacement := MedievalKnightVisual.new()
	replacement.name = "MedievalEnemyVisual"
	add_child(replacement)
	replacement.configure("human")
	replacement.configure_medieval("ashcombe", "infantry", boss, false)
	visual = replacement

func _ready() -> void:
	super._ready()
	_replace_visual()
	display_name = "Enemy Knight" if boss else "Bandit"
	if is_instance_valid(label):
		label.modulate = Color("efb0a2")

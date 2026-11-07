class_name MedievalRaider
extends FrontierRaidEnemy

func _visual_role() -> String:
	return "human"

func _replace_visual() -> void:
	if is_instance_valid(visual):
		visual.free()
	var replacement := MedievalKnightVisual.new()
	replacement.name = "MedievalRaiderVisual"
	add_child(replacement)
	replacement.configure("human")
	replacement.configure_medieval("ashcombe", "infantry", boss, false)
	visual = replacement

func _ready() -> void:
	super._ready()
	_replace_visual()
	display_name = "Raider Captain" if boss else "Raider"
	if is_instance_valid(label):
		label.modulate = Color("ef9a89")

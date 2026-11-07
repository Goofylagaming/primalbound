class_name MedievalPlayer
extends RidingPlayer

func _create_visual() -> void:
	_visual_root = MedievalKnightVisual.new()
	_visual_root.name = "HollowValleyLordVisual"
	add_child(_visual_root)
	(_visual_root as MedievalKnightVisual).configure("human")
	(_visual_root as MedievalKnightVisual).configure_medieval("player", "lord", true, true)
	sync_equipment()

func _ready() -> void:
	super._ready()
	name = "Lord"
	move_speed = 8.0
	acceleration = 24.0
	chase_distance = 85.0

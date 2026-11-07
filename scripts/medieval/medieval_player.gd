class_name MedievalPlayer
extends RidingPlayer

func _ready() -> void:
	super._ready()
	name = "Lord"
	move_speed = 8.0
	acceleration = 24.0
	chase_distance = 85.0

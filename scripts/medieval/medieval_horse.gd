class_name MedievalHorse
extends RidingCompanion

var horse_root: Node3D

func configure_profile(profile: Dictionary) -> void:
	super.configure_profile(profile)
	display_name = "Warhorse"
	ride_speed = 12.0
	if is_instance_valid(_visual_root):
		_visual_root.hide()
	if not is_instance_valid(horse_root):
		_build_horse()
	horse_root.show()
	if is_instance_valid(interaction_label):
		interaction_label.position.y = 2.4
	_update_saddle()
	update_collision()

func _build_horse() -> void:
	horse_root = MedievalHorseVisual.new()
	horse_root.name = "HollowValleyWarhorse"
	add_child(horse_root)
	(horse_root as MedievalHorseVisual).setup("player", false)

func _update_saddle() -> void:
	if not is_instance_valid(saddle_root):
		return
	saddle_root.position = Vector3(0, 1.63, 0.05)
	saddle_root.scale = Vector3.ONE
	saddle_root.visible = false

func ride_shape() -> CapsuleShape3D:
	var shape := CapsuleShape3D.new()
	shape.radius = 0.62
	shape.height = 2.45
	return shape

func update_collision() -> void:
	var collision := get_node_or_null("RaptorCollision") as CollisionShape3D
	if not is_instance_valid(collision):
		return
	var shape := ride_shape()
	if not ridden:
		shape.height = 2.05
	collision.shape = shape
	collision.position = Vector3(0, shape.height / 2.0, 0)

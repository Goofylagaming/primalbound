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
	horse_root = Node3D.new()
	horse_root.name = "LowPolyWarhorse"
	add_child(horse_root)
	var art: WorldArt = WorldArt.new()
	horse_root.add_child(art)
	var coat := Color("6e4a2e")
	var dark := Color("35251a")
	var leather := Color("523523")
	art.box(horse_root, Vector3(0, 1.15, 0), Vector3(0.82, 0.82, 1.65), coat)
	art.box(horse_root, Vector3(0, 1.58, -0.62), Vector3(0.48, 0.78, 0.48), coat)
	art.box(horse_root, Vector3(0, 1.92, -0.88), Vector3(0.46, 0.42, 0.62), coat.lightened(0.06))
	art.box(horse_root, Vector3(0, 2.18, -0.90), Vector3(0.10, 0.34, 0.38), dark)
	art.box(horse_root, Vector3(-0.25, 2.17, -0.94), Vector3(0.10, 0.32, 0.12), dark)
	art.box(horse_root, Vector3(0.25, 2.17, -0.94), Vector3(0.10, 0.32, 0.12), dark)
	for x_value in [-0.29, 0.29]:
		for z_value in [-0.48, 0.48]:
			art.box(horse_root, Vector3(float(x_value), 0.50, float(z_value)), Vector3(0.19, 1.02, 0.19), coat.darkened(0.08))
			art.box(horse_root, Vector3(float(x_value), 0.06, float(z_value) - 0.05), Vector3(0.24, 0.16, 0.34), dark)
	art.box(horse_root, Vector3(0, 1.58, 0.08), Vector3(0.64, 0.16, 0.82), leather)
	art.box(horse_root, Vector3(0, 1.69, 0.08), Vector3(0.46, 0.10, 0.62), Color("8d6746"))
	art.box(horse_root, Vector3(0, 1.32, 0.78), Vector3(0.18, 0.18, 0.78), dark)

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

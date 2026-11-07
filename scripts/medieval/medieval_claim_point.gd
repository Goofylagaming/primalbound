class_name MedievalClaimPoint
extends Area3D

var adventure: Node
var display_name: String = "Claim Ashcombe Holding"
var label: Label3D

func _ready() -> void:
	add_to_group("interactable")
	collision_layer = 2
	collision_mask = 0
	var shape: CylinderShape3D = CylinderShape3D.new()
	shape.radius = 0.9
	shape.height = 1.8
	var collision: CollisionShape3D = CollisionShape3D.new()
	collision.shape = shape
	collision.position.y = 0.9
	add_child(collision)
	var art: WorldArt = WorldArt.new()
	add_child(art)
	art.post(self, Vector3(0, 1.15, 0), 0.12, 2.3, Color("6a5038"))
	art.box(self, Vector3(0, 1.85, 0), Vector3(1.6, 0.72, 0.18), Color("7b2f2f"))
	label = Label3D.new()
	label.text = display_name
	label.position.y = 2.8
	label.font_size = 26
	label.pixel_size = 0.012
	label.outline_size = 4
	label.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	label.modulate = Color("f0d59d")
	add_child(label)

func interact(player: Node) -> void:
	if not is_instance_valid(adventure) or player.global_position.distance_to(global_position) > 2.8:
		return
	adventure.claim_ashcombe()

func get_display_name() -> String:
	return display_name

func get_interaction_position() -> Vector3:
	return global_position + Vector3(0, 0, 1.6)

class_name WorldSpeciesEnemy
extends "res://scripts/squad/squad_enemy.gd"
## Licensed original/procedural small World wildlife, not a copied PSK mesh.
@export var species_id: String = "allosaurus"
@export_range(0.4, 0.85, 0.05) var relative_size: float = 0.65

func _visual_role() -> String:
	return WorldSpeciesRoster.visual_role(species_id)

func _ready() -> void:
	# Stage, damage, reward and defeat IDs are set by the unchanged expedition
	# encounter factory before the enemy enters the scene.
	super._ready()
	var data := CreatureVisualCatalog.profile_for_species(species_id)
	if data.is_empty():
		push_error("World creature has no licensed original visual profile: " + species_id)
		return
	if is_instance_valid(visual):
		visual.scale = Vector3.ONE * relative_size
	var collision_values: Array = data.get("collision", [0.55, 1.8])
	if collision_values.size() >= 2:
		var radius := maxf(0.25, float(collision_values[0]) * relative_size)
		var height := maxf(0.8, float(collision_values[1]) * relative_size)
		if species_id == "carnotaurus":
			radius = 0.42
			height = 1.40
		for child in get_children():
			if child is CollisionShape3D:
				var hit := child as CollisionShape3D
				var shape := hit.shape as CapsuleShape3D
				if shape != null:
					shape.radius = radius
					shape.height = maxf(height, radius * 2.0)
					hit.position.y = shape.height * 0.5
				break
	if is_instance_valid(status_ring):
		status_ring.scale = Vector3(relative_size, 0.16, relative_size)
	if is_instance_valid(label):
		label.position.y = maxf(1.2, 1.35 + float(collision_values[1]) * relative_size)
	PB_CreatureVisuals.install(visual, species_id)

# Combat state, collision and reward logic remain inherited unchanged.
func defeat() -> void:
	super.defeat()
	if dead:
		PB_CreatureVisuals.set_defeated(visual)

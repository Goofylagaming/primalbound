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
	_attach_candidate_creature_mesh()

# PB-C01: candidate art only; the previous procedural animation/collision
# stays intact as a fallback. Never alter combat stats, species IDs, saves,
# rewards, or player-owned companions when fitting a visual-only mesh.
var pb_c01_model: Node3D = null

func _attach_candidate_creature_mesh() -> void:
	if PB_CreatureAssets.model_path(species_id).is_empty() or not is_instance_valid(visual):
		return
	var path := PB_CreatureAssets.model_path(species_id)
	if path.is_empty() or not ResourceLoader.exists(path):
		return
	var packed := load(path) as PackedScene
	if packed == null:
		push_warning("PB-C02 optional species model could not be imported; procedural fallback active: " + species_id)
		return
	var candidate := packed.instantiate() as Node3D
	if candidate == null:
		return
	var pieces := candidate.find_children("*", "MeshInstance3D", true, false)
	if pieces.is_empty():
		candidate.free()
		return
	var max_dimension := 0.0
	for piece in pieces:
		var mesh_piece := piece as MeshInstance3D
		if mesh_piece != null and mesh_piece.mesh != null:
			var box := mesh_piece.get_aabb()
			max_dimension = maxf(max_dimension, maxf(box.size.x, maxf(box.size.y, box.size.z)))
	if max_dimension <= 0.001:
		candidate.free()
		return
	# Adult, companion and hatchling visual sizing will use the same stable
	# species ID. This initial World encounter is a static visual prototype.
	candidate.name = "PBLicensedCreature_" + species_id
	candidate.scale = Vector3.ONE * clampf(2.8 / max_dimension, 0.01, 1.6)
	candidate.rotation.y = PI
	visual.add_child(candidate)
	for existing_mesh in visual.meshes:
		if is_instance_valid(existing_mesh):
			existing_mesh.hide()
	pb_c01_model = candidate

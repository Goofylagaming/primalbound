class_name MiniRexEnemy
extends "res://scripts/squad/squad_enemy.gd"

## Optional, separately placeable World creature.
## Uses the existing CC0 Quaternius T. rex instead of third-party game assets.
## Keeps the M36 SquadEnemy stun/slow contract and save schema intact.
@export_range(0.2, 0.8, 0.05) var relative_alpha_size: float = 0.4
@export var instance_enemy_id: String = "mini_rex_prototype"

func _ready() -> void:
	boss = false # Current World roaming-enemy combat; never the Alpha guardian.
	# Campaign encounters configure stage/name/id before entering the scene.
	# Only apply defaults when this model is placed as a standalone creature.
	if enemy_id == "stalker_a":
		enemy_id = instance_enemy_id
	if display_name == "Scrub Stalker":
		display_name = "Mini Rex"
	super._ready()
	# Keep scale on ActorVisual so streamed models inherit it as well.
	if is_instance_valid(visual):
		visual.scale = Vector3.ONE * relative_alpha_size
	# Scale collision based on the original Alpha proportions. The parent creates
	# a standard-enemy capsule before this runs; resizing it prevents oversized hits.
	for child in get_children():
		if child is CollisionShape3D:
			var collision := child as CollisionShape3D
			var capsule := collision.shape as CapsuleShape3D
			if capsule != null:
				capsule.radius = 0.75 * relative_alpha_size
				capsule.height = 2.4 * relative_alpha_size
				collision.position.y = capsule.height * 0.5
			break
	if is_instance_valid(status_ring):
		status_ring.scale.x = relative_alpha_size
		status_ring.scale.z = relative_alpha_size
	if is_instance_valid(label):
		label.position.y = maxf(0.95, 3.3 * relative_alpha_size + 0.24)

func _visual_role() -> String:
	# Existing alpha model has a verified rig, clips, and optional streaming path.
	return "alpha"

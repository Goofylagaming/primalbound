class_name MiniRexEnemy
extends "res://scripts/enemy.gd"

## Optional, separately placeable World creature. Reuses the existing
## CC0 Quaternius T. rex instead of importing third-party proprietary meshes.
## Does not alter WildEnemy, campaign saves, or the existing Alpha boss.
@export_range(0.2, 0.8, 0.05) var relative_alpha_size: float = 0.4
@export var instance_enemy_id: String = "mini_rex_prototype"

func _ready() -> void:
    boss = false # Standard wild-enemy AI; no Alpha quest gate or stomp.
    enemy_id = instance_enemy_id
    display_name = "Mini Rex"
    super._ready()
    # Parent ActorVisual scale remains effective even if the optional
    # imported FBX model streams in asynchronously.
    if is_instance_valid(visual):
        visual.scale = Vector3.ONE * relative_alpha_size
    if is_instance_valid(label):
        label.position.y = 1.7

func _visual_role() -> String:
    # Existing alpha path uses the CC0 Trex.fbx with its working animations.
    return "alpha"

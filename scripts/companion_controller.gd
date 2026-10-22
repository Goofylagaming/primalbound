class_name CompanionController
extends CharacterBody3D

@export var move_speed := 6.1
@export var follow_start_distance := 3.1
@export var follow_stop_distance := 2.1
@export var teleport_distance := 20.0

var player: Node3D
var _agent: NavigationAgent3D
var _visual_root: Node3D
var _tail: MeshInstance3D
var attack_cooldown := 0.0
var following := false
var _gravity := 24.0
var _target_refresh := 0.0
var _time := 0.0

func _ready() -> void:
	name = "RaptorCompanion"
	add_to_group("companion")
	collision_layer = 4
	collision_mask = 1
	floor_snap_length = 0.45
	floor_max_angle = deg_to_rad(50.0)
	_create_collision()
	_create_visual()
	_create_navigation_agent()

func setup(follow_player: Node3D) -> void:
	player = follow_player

func _create_collision() -> void:
	var shape := CapsuleShape3D.new()
	shape.radius = 0.42
	shape.height = 1.45
	var collision := CollisionShape3D.new()
	collision.name = "RaptorCollision"
	collision.shape = shape
	collision.position = Vector3(0, 0.72, 0)
	add_child(collision)

func _create_visual() -> void:
	_visual_root = Node3D.new()
	_visual_root.name = "RaptorVisual"
	add_child(_visual_root)
	VisualFactory.add_capsule(_visual_root, "Body", 0.42, 1.45, Vector3(0, 0.88, 0.05), PrimalPalette.MOSS_DARK, Vector3(90, 0, 0))
	VisualFactory.add_capsule(_visual_root, "Neck", 0.24, 0.78, Vector3(0, 1.20, -0.58), PrimalPalette.MOSS, Vector3(-34, 0, 0))
	VisualFactory.add_sphere(_visual_root, "Head", 0.30, Vector3(0, 1.47, -0.94), PrimalPalette.MOSS, Vector3(1.20, 0.72, 1.0))
	VisualFactory.add_box(_visual_root, "Snout", Vector3(0.42, 0.26, 0.52), Vector3(0, 1.43, -1.24), PrimalPalette.MOSS_DARK)
	VisualFactory.add_sphere(_visual_root, "LeftEye", 0.045, Vector3(-0.22, 1.56, -1.17), PrimalPalette.AMBER_PALE, Vector3.ONE, true)
	VisualFactory.add_sphere(_visual_root, "RightEye", 0.045, Vector3(0.22, 1.56, -1.17), PrimalPalette.AMBER_PALE, Vector3.ONE, true)
	_tail = VisualFactory.add_capsule(_visual_root, "Tail", 0.19, 2.05, Vector3(0, 0.93, 1.15), PrimalPalette.MOSS_DARK, Vector3(90, 0, 0))
	VisualFactory.add_cylinder(_visual_root, "LeftLeg", 0.12, 0.92, Vector3(-0.30, 0.42, 0.12), PrimalPalette.DEEP_GREEN, Vector3(0, 0, -8))
	VisualFactory.add_cylinder(_visual_root, "RightLeg", 0.12, 0.92, Vector3(0.30, 0.42, 0.12), PrimalPalette.DEEP_GREEN, Vector3(0, 0, 8))
	VisualFactory.add_box(_visual_root, "AmberBand", Vector3(0.52, 0.12, 0.20), Vector3(0, 1.13, -0.38), PrimalPalette.AMBER)

func _create_navigation_agent() -> void:
	_agent = NavigationAgent3D.new()
	_agent.name = "NavigationAgent"
	_agent.path_desired_distance = 0.25
	_agent.target_desired_distance = follow_stop_distance
	_agent.radius = 0.48
	_agent.height = 1.5
	_agent.avoidance_enabled = false
	add_child(_agent)

func _physics_process(delta: float) -> void:
	_time += delta
	if is_instance_valid(_tail):
		_tail.rotation.y = sin(_time * 3.5) * 0.16
	if not is_instance_valid(player):
		return

	attack_cooldown = maxf(0.0, attack_cooldown - delta)
	var desired_position := player.global_position + player.global_transform.basis * Vector3(1.4, 0, 2.0)
	var enemy: Node3D = player.combat_target
	var fighting: bool = is_instance_valid(enemy) and not enemy.dead and global_position.distance_to(player.global_position) < 16.0
	if fighting:
		desired_position = enemy.global_position
		if global_position.distance_to(desired_position) <= 2.5 and attack_cooldown <= 0:
			attack_cooldown = 1.0
			var damage: int = 5 + player.state.bond_level()
			enemy.take_damage(damage, true)
	var distance_to_player := global_position.distance_to(player.global_position)
	if distance_to_player > teleport_distance:
		global_position = player.global_position + Vector3(1.5,0.2,1.5)
		velocity = Vector3.ZERO
	var offset := desired_position - global_position
	offset.y = 0.0
	var distance := offset.length()
	var stopping := 2.15 if fighting else 1.4
	if distance > (2.5 if fighting else 2.6):
		following = true
	if distance <= stopping:
		following = false
	var desired := Vector3.ZERO
	if following and distance > 0.001:
		desired = offset.normalized() * move_speed
		rotation.y = lerp_angle(rotation.y, atan2(-desired.x,-desired.z),minf(1.0,delta*9))
	velocity.x = move_toward(velocity.x,desired.x,20.0*delta)
	velocity.z = move_toward(velocity.z,desired.z,20.0*delta)
	velocity.y = -0.1 if is_on_floor() else velocity.y - _gravity*delta
	move_and_slide()

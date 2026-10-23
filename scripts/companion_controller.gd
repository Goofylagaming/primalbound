class_name CompanionController
extends CharacterBody3D

@export var move_speed := 6.1
@export var follow_start_distance := 3.1
@export var follow_stop_distance := 2.1
@export var teleport_distance := 20.0
@export var follow_offset := Vector3(1.4, 0, 2.0)
@export var teleport_offset := Vector3(1.5, 0.2, 1.5)

var player: Node3D
var _agent: NavigationAgent3D
var _visual_root: ActorVisual
var _tail: MeshInstance3D
var attack_cooldown := 0.0
var pending_hit: Node3D
var hit_clock := 0.0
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
	_visual_root = ActorVisual.new()
	_visual_root.name = "EmberModel"
	add_child(_visual_root)
	_visual_root.configure("raptor")

func _create_navigation_agent() -> void:
	_agent = NavigationAgent3D.new()
	_agent.name = "NavigationAgent"
	_agent.path_desired_distance = 0.55
	_agent.target_desired_distance = 0.5
	_agent.radius = 0.48
	_agent.height = 1.5
	_agent.avoidance_enabled = false
	add_child(_agent)

func _physics_process(delta: float) -> void:
	_time += delta
	_visual_root.locomotion(Vector2(velocity.x,velocity.z).length())
	if not is_instance_valid(player):
		return

	if is_instance_valid(pending_hit):
		hit_clock -= delta
		if hit_clock <= 0:
			var target := pending_hit
			pending_hit = null
			if not target.dead and player.combat_target == target and global_position.distance_to(target.global_position) <= 2.7:
				target.take_damage(5+player.state.bond_level(),true)
	attack_cooldown = maxf(0.0, attack_cooldown - delta)
	var desired_position := player.global_position + player.global_transform.basis * follow_offset
	var enemy: Node3D = player.combat_target
	var fighting: bool = is_instance_valid(enemy) and not enemy.dead and global_position.distance_to(player.global_position) < 16.0
	if fighting:
		desired_position = enemy.global_position
		if global_position.distance_to(desired_position) <= 2.5 and attack_cooldown <= 0:
			attack_cooldown = 1.0
			var direction := desired_position-global_position
			rotation.y = atan2(-direction.x,-direction.z)
			_visual_root.action("attack",0.7)
			pending_hit = enemy
			hit_clock = 0.28
	var distance_to_player := global_position.distance_to(player.global_position)
	if distance_to_player > teleport_distance:
		global_position = WorldNavigation.nearest(self,player.global_position + player.global_transform.basis * teleport_offset) + Vector3(0,0.1,0)
		velocity = Vector3.ZERO
	_target_refresh -= delta
	if _target_refresh <= 0:
		_agent.target_position = WorldNavigation.nearest(self,desired_position)
		_target_refresh = 0.25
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
		desired = WorldNavigation.direction(self,_agent) * move_speed
		rotation.y = lerp_angle(rotation.y, atan2(-desired.x,-desired.z),minf(1.0,delta*9))
	velocity.x = move_toward(velocity.x,desired.x,20.0*delta)
	velocity.z = move_toward(velocity.z,desired.z,20.0*delta)
	velocity.y = -0.1 if is_on_floor() else velocity.y - _gravity*delta
	move_and_slide()
